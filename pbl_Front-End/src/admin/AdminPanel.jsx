import { useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, BookOpen, ChevronLeft, ChevronRight, LayoutDashboard, LoaderCircle, Plus, Settings, Users, Pencil, Trash2, Search, TrendingUp, MessageSquareText, Star } from "lucide-react";
import { getFeedbackAnalytics, getSchemes, getTrendingSchemes, getUsers, replyToFeedback, saveSchemes, saveSiteSettings, updateUser } from "../services/api.js";
import { defaultSchemeImage, schemeCategories } from "../data/schemes.js";
import { useAuth } from "../context/AuthContext.jsx";
import DotGrid from "../components/DotGrid.jsx";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import "./admin.css";

const emptyScheme = { name: "", category: "", description: "", eligibility: "", benefit: "", link: "", documents: "", procedure: "", checklistNote: "", updateMessage: "", need: [], audience: [] };
const supportOptions = ["Education", "Healthcare", "Housing", "Income support", "Start or grow a business", "Banking"];
const audienceOptions = ["Student", "Farmer", "Worker", "Family", "Business owner"];
const nav = [ ["dashboard", "Dashboard", LayoutDashboard], ["schemes", "Schemes", BookOpen], ["users", "Users", Users], ["analytics", "Analytics", BarChart3], ["feedback", "Feedback", MessageSquareText], ["settings", "Settings", Settings] ];

const chartTooltipStyle = { background: "#0b1730", border: "1px solid #30466e", borderRadius: 9, color: "#eaf1ff", fontSize: 12 };
const toLines = value => Array.isArray(value) ? value.join("\n") : value || "";

function TrendingSchemeChart({ trend, schemes }) {
  const activeSchemeIds = new Set(schemes.map((scheme) => String(scheme.id ?? scheme._id)));
  const topSchemes = trend.topSchemes.filter((scheme) => activeSchemeIds.has(String(scheme.schemeId)));
  const chartData = trend.chartData.map((day) => Object.fromEntries([
    ["day", day.day],
    ...topSchemes.map((scheme) => [scheme.schemeId, day[scheme.schemeId] || 0]),
  ]));
  const lineColors = ["#67a7ff", "#38c9b2", "#b68aff", "#ffbb69", "#ff8495"];
  return <article className="admin-panel">
    <div className="admin-panel-heading"><div><h2>Trending schemes</h2><p>Applications counted from official page opens · last 30 days</p></div><TrendingUp size={19}/></div>
    {topSchemes.length ? <div className="admin-chart admin-chart-tall"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 4 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" tick={{ fill: "#9aaccb", fontSize: 10 }} tickFormatter={day => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric" })} interval="preserveStartEnd" minTickGap={24} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} labelFormatter={day => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric" })} cursor={{ stroke: "#5a80c5", strokeDasharray: "3 3" }}/><Legend wrapperStyle={{ color: "#b5c4e0", fontSize: 11 }}/>{topSchemes.map((scheme, index) => <Line key={scheme.schemeId} type="monotone" dataKey={scheme.schemeId} name={scheme.name} stroke={lineColors[index % lineColors.length]} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }}/>)}</LineChart></ResponsiveContainer></div> : <p className="admin-note">Official page opens will appear here as application interest.</p>}
  </article>;
}

export default function AdminPanel({ heroImage = "", onHeroImageChange = () => {} }) {
  const { user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem("jansahay-admin-sidebar-collapsed") === "true");
  const [page, setPage] = useState(() => location.pathname.split("/")[2] || "dashboard");
  const [schemes, setSchemes] = useState([]);
  const [users, setUsers] = useState([]);
  const [trendingSchemes, setTrendingSchemes] = useState({ topSchemes: [], chartData: [] });
  const [feedbackReport, setFeedbackReport] = useState(null);
  const [feedbackReplyDrafts, setFeedbackReplyDrafts] = useState({});
  const [replyingFeedbackId, setReplyingFeedbackId] = useState(null);
  const [userQuery, setUserQuery] = useState("");
  const [userActionId, setUserActionId] = useState(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [savingScheme, setSavingScheme] = useState(false);
  const savingSchemeRef = useRef(false);
  const [form, setForm] = useState(emptyScheme);
  const [error, setError] = useState("");
  const [heroImageDraft, setHeroImageDraft] = useState(heroImage);
  const [savingSiteSettings, setSavingSiteSettings] = useState(false);

  async function refresh() {
    try { const [items, people, trending] = await Promise.all([getSchemes(), getUsers(), getTrendingSchemes()]); setSchemes(items); setUsers(people); setTrendingSchemes(trending); setError(""); }
    catch (e) { setError(e.message || "Could not load admin data."); }
  }
  useEffect(() => { refresh(); }, []);
  useEffect(() => { setHeroImageDraft(heroImage || ""); }, [heroImage]);
  useEffect(() => {
    if (page !== "feedback") return;
    let active = true;
    getFeedbackAnalytics().then((data) => { if (active) { setFeedbackReport(data); setError(""); } })
      .catch((e) => { if (active) setError(e.response?.data?.message || "Could not load feedback responses."); });
    return () => { active = false; };
  }, [page]);
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [page]);
  useEffect(() => { localStorage.setItem("jansahay-admin-sidebar-collapsed", String(sidebarCollapsed)); }, [sidebarCollapsed]);
  function go(next) { setPage(next); history.pushState({}, "", next === "dashboard" ? "/admin" : `/admin/${next}`); }
  useEffect(() => { const pop = () => setPage(location.pathname.split("/")[2] || "dashboard"); addEventListener("popstate", pop); return () => removeEventListener("popstate", pop); }, []);

  const filtered = useMemo(() => schemes.filter(s => `${s.name} ${s.category}`.toLowerCase().includes(query.toLowerCase())), [schemes, query]);
  const filteredUsers = useMemo(() => users.filter(person => `${person.name || ""} ${person.email || ""}`.toLowerCase().includes(userQuery.toLowerCase())), [users, userQuery]);
  const activeUsers = users.filter(u => u.lastActiveAt && Date.now() - new Date(u.lastActiveAt).getTime() < 30 * 86400000).length;
  const categoryCounts = useMemo(() => Object.entries(schemes.reduce((a, s) => { const k = s.category || "Uncategorized"; a[k] = (a[k] || 0) + 1; return a; }, {})), [schemes]);
  const categoryOptions = useMemo(() => [...new Set([...schemeCategories.filter(c => c !== "All areas"), ...schemes.map(s => s.category).filter(Boolean)])], [schemes]);
  const editingScheme = editing ? schemes.find(s => String(s.id ?? s._id) === String(editing)) : null;
  const categoryData = categoryCounts.map(([category, count]) => ({ category, schemes: count }));
  const userGraph = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - i));
    const nextDate = new Date(date); nextDate.setDate(date.getDate() + 1);
    return { day: date.toLocaleDateString(undefined, { weekday: "short" }), active: users.filter(u => { const active = u.lastActiveAt && new Date(u.lastActiveAt); return active && active >= date && active < nextDate; }).length };
  });

  function openForm(item = null) { setEditing(item?.id ?? item?._id ?? null); setForm(item ? { ...emptyScheme, ...item, image: defaultSchemeImage(item.category), updateMessage: "", need: Array.isArray(item.need) ? item.need : [], audience: Array.isArray(item.audience) ? item.audience : [], documents: toLines(item.documents), procedure: toLines(item.procedure), description: item.description || item.summary || "", link: item.link || item.official || "" } : { ...emptyScheme, need: [], audience: [] }); }
  function toggleTag(field, value) { setForm(current => { const selected = current[field] || []; return { ...current, [field]: selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value] }; }); }
  async function submit(e) {
    e.preventDefault();
    if (savingSchemeRef.current) return;
    if (editing && form.updateMessage.trim().length < 2) { setError("Describe what changed so users know what was updated."); return; }
    const { updateMessage, ...schemeFields } = form;
    const item = { ...schemeFields, image: defaultSchemeImage(form.category), id: editing || crypto.randomUUID(), summary: form.description, official: form.link, documents: toLines(form.documents).split(/\r?\n/).map(line => line.trim()).filter(Boolean), procedure: toLines(form.procedure).split(/\r?\n/).map(line => line.trim()).filter(Boolean) };
    const next = editing ? schemes.map(s => String(s.id ?? s._id) === String(editing) ? item : s) : [item, ...schemes];
    savingSchemeRef.current = true;
    setSavingScheme(true);
    setError("");
    try {
      const saved = await saveSchemes(next, editing ? { schemeId: editing, message: updateMessage.trim() } : undefined);
      setSchemes(saved);
      setEditing(null);
      setForm({ ...emptyScheme, need: [], audience: [] });
      go("schemes");
    } catch (err) { setError(err.message || "Could not save the scheme."); }
    finally { savingSchemeRef.current = false; setSavingScheme(false); }
  }
  async function remove(item) {
    if (!window.confirm(`Delete “${item.name}”?`)) return;
    const next = schemes.filter(s => String(s.id ?? s._id) !== String(item.id ?? item._id));
    try { await saveSchemes(next); setSchemes(next); setTrendingSchemes(await getTrendingSchemes()); if (page === "scheme-form") { setEditing(null); go("schemes"); } } catch (e) { setError(e.message || "Could not delete scheme."); }
  }
  async function saveHeroSettings() {
    setSavingSiteSettings(true);
    setError("");
    try {
      const settings = await saveSiteSettings({ heroImage: heroImageDraft.trim() });
      setHeroImageDraft(settings.heroImage || "");
      onHeroImageChange(settings.heroImage || "");
    } catch (e) {
      setError(e.response?.status === 404
        ? "Hero settings route not found. Restart the backend from pbl_Back-End so it loads the new settings route, then save again."
        : e.response?.data?.message || e.message || "Could not save the hero image setting.");
    }
    finally { setSavingSiteSettings(false); }
  }
  async function changeUser(person, updates) {
    const isSelf = String(person.id) === String(user?.id);
    if (isSelf) return;
    const changingRole = updates.role !== undefined;
    const confirmation = changingRole
      ? updates.role === "admin"
        ? `Make ${person.name || person.email} an administrator? They will be able to manage schemes and user accounts.`
        : `Remove administrator access from ${person.name || person.email}?`
      : updates.isSuspended
        ? `Suspend ${person.name || person.email}? They will no longer be able to sign in.`
        : `Restore access for ${person.name || person.email}?`;
    if (!window.confirm(confirmation)) return;
    setUserActionId(String(person.id));
    setError("");
    try {
      const updated = await updateUser(person.id, updates);
      setUsers(current => current.map(item => String(item.id) === String(updated.id) ? updated : item));
    } catch (err) { setError(err.message || "Could not update this user."); }
    finally { setUserActionId(null); }
  }

  async function sendFeedbackReply(item) {
    const message = (feedbackReplyDrafts[item.id] || "").trim();
    if (message.length < 2 || replyingFeedbackId) return;
    setReplyingFeedbackId(item.id);
    setError("");
    try {
      const reply = await replyToFeedback(item.id, message);
      setFeedbackReport((report) => ({ ...report, feedback: report.feedback.map((entry) => entry.id === item.id ? { ...entry, reply } : entry) }));
      setFeedbackReplyDrafts((drafts) => ({ ...drafts, [item.id]: "" }));
    } catch (e) { setError(e.response?.data?.message || "Could not send the feedback reply."); }
    finally { setReplyingFeedbackId(null); }
  }

  return <div className={`admin-shell${sidebarCollapsed ? " admin-shell-collapsed" : ""}`}><div className="admin-animated-bg" aria-hidden="true"><DotGrid baseColor="#4e7ecb" activeColor="#a2c8ff" shape="circle" dotSize={3} gap={27} proximity={165} strength={0.65} bounce={0.55} tension={0.3} returnDuration={0.8} shockRadius={300} shockStrength={3} swell={0.55} stretch={0.3} glow={0.85} fade={0.08} intro opacity={0.78} mouseInteraction clickShock /></div>
    <aside className="admin-sidebar"><div className="admin-sidebar-header"><a href="/admin" className="admin-brand" onClick={e => { e.preventDefault(); go("dashboard"); }}><span className="admin-brand-icon"><img src="/scheme-civic-logo.png" alt="" /></span><span>JanSahay<small>ADMIN CONSOLE</small></span></a><button className="admin-sidebar-toggle" type="button" onClick={() => setSidebarCollapsed(value => !value)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>{sidebarCollapsed ? <ChevronRight size={19}/> : <ChevronLeft size={19}/>}</button></div><div className="admin-nav-label">WORKSPACE</div>{nav.map(([id, label, Icon]) => <button key={id} className={page === id || (id === "schemes" && page === "scheme-form") ? "selected" : ""} onClick={() => go(id)} title={label} aria-label={label}><Icon size={18}/><span className="admin-nav-text">{label}</span>{id === "users" && <span className="admin-nav-count">{users.length}</span>}</button>)}</aside>
    <main className="admin-main"><header className="admin-top"><div><span>ADMINISTRATION / {page.toUpperCase()}</span><h1>{page === "dashboard" ? "Overview" : page === "scheme-form" ? (editing ? "Edit scheme" : "Add scheme") : page[0].toUpperCase() + page.slice(1)}</h1></div><div className="admin-user"><span>{user?.name?.slice(0, 1)?.toUpperCase() || "A"}</span><div>{user?.name || "Administrator"}<small>Administrator</small></div></div></header>
      {error && <div className="admin-error" role="alert">{error}</div>}
      {page === "dashboard" && <><section className="admin-metrics"><article><span>Total users</span><strong>{users.length}</strong><small>Registered accounts</small></article><article><span>Active users</span><strong>{activeUsers}</strong><small>Active in the last 30 days</small></article><article><span>Published schemes</span><strong>{schemes.length}</strong><small>Available in the catalogue</small></article><article><span>Categories</span><strong>{categoryCounts.length}</strong><small>Scheme categories</small></article></section><section className="admin-chart-grid"><article className="admin-panel"><div className="admin-panel-heading"><div><h2>User activity</h2><p>Account activity overview</p></div><Users size={19}/></div><div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={userGraph} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} cursor={{ stroke: "#5a80c5", strokeDasharray: "3 3" }}/><Line type="monotone" dataKey="active" name="Active users" stroke="#67a7ff" strokeWidth={3} dot={{ fill: "#83b8ff", stroke: "#0b1730", strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }}/></LineChart></ResponsiveContainer></div><small className="admin-note">Daily active user history will appear as activity data is collected.</small></article><article className="admin-panel"><div className="admin-panel-heading"><div><h2>Schemes by category</h2><p>Current catalogue distribution</p></div><BarChart3 size={19}/></div>{categoryCounts.length ? <div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData.slice(0, 6)} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="category" width={112} tick={{ fill: "#b5c4e0", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "#ffffff08" }}/><Bar dataKey="schemes" name="Schemes" radius={[0, 5, 5, 0]}>{categoryData.slice(0, 6).map((entry, index) => <Cell key={entry.category} fill={["#5f8cff", "#48b8f2", "#7b83ff", "#38c9b2", "#9c79ed", "#4b9fe1"][index % 6]}/>)}</Bar></BarChart></ResponsiveContainer></div> : <p className="admin-note">Add schemes to see category trends.</p>}</article><TrendingSchemeChart trend={trendingSchemes} schemes={schemes}/></section><section className="admin-panel admin-recent"><div className="admin-panel-heading"><div><h2>Recently added schemes</h2><p>Keep scheme information current</p></div><button className="admin-primary" onClick={() => { openForm(); go("scheme-form"); }}><Plus size={16}/> Add scheme</button></div>{schemes.slice(0, 4).map(s => <div className="admin-list-row" key={s.id ?? s._id}><div className="admin-scheme-avatar"><BookOpen size={16}/></div><span><b>{s.name}</b><small>{s.category || "Uncategorized"}</small></span><button onClick={() => { openForm(s); go("scheme-form"); }} aria-label={`Edit ${s.name}`}><Pencil size={16}/></button></div>)}</section></>}
      {page === "analytics" && <section className="admin-chart-grid"><article className="admin-panel"><div className="admin-panel-heading"><div><h2>Active users</h2><p>Accounts active in the last 30 days: {activeUsers}</p></div><Users/></div><div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={userGraph} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} cursor={{ stroke: "#5a80c5", strokeDasharray: "3 3" }}/><Line type="monotone" dataKey="active" name="Active users" stroke="#67a7ff" strokeWidth={3} dot={{ fill: "#83b8ff", stroke: "#0b1730", strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }}/></LineChart></ResponsiveContainer></div><small className="admin-note">Users are counted active when the API records a recent activity timestamp.</small></article><article className="admin-panel"><div className="admin-panel-heading"><div><h2>Scheme catalogue</h2><p>{schemes.length} total published</p></div><BookOpen/></div>{categoryCounts.length ? <div className="admin-chart admin-chart-tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="category" width={112} tick={{ fill: "#b5c4e0", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "#ffffff08" }}/><Bar dataKey="schemes" name="Schemes" radius={[0, 5, 5, 0]}>{categoryData.map((entry, index) => <Cell key={entry.category} fill={["#5f8cff", "#48b8f2", "#7b83ff", "#38c9b2", "#9c79ed", "#4b9fe1"][index % 6]}/>)}</Bar></BarChart></ResponsiveContainer></div> : <p className="admin-note">No scheme data yet.</p>}</article><TrendingSchemeChart trend={trendingSchemes} schemes={schemes}/></section>}
      {page === "schemes" && <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Scheme catalogue</h2><p>Add, edit, or remove published schemes</p></div><button className="admin-primary" onClick={() => { openForm(); go("scheme-form"); }}><Plus size={16}/> Add scheme</button></div><label className="admin-search"><Search size={16}/><input placeholder="Search schemes or categories" value={query} onChange={e => setQuery(e.target.value)}/></label><div className="admin-table-head"><span>SCHEME</span><span>CATEGORY</span><span>ACTIONS</span></div>{filtered.map(s => <div className="admin-table-row" key={s.id ?? s._id}><b>{s.name}</b><span>{s.category || "—"}</span><span><button onClick={() => { openForm(s); go("scheme-form"); }} aria-label={`Edit ${s.name}`}><Pencil size={16}/></button><button className="admin-danger-icon" onClick={() => remove(s)} aria-label={`Delete ${s.name}`}><Trash2 size={16}/></button></span></div>)}{!filtered.length && <p className="admin-note">No schemes match your search.</p>}</section>}
      {page === "scheme-form" && <section className="admin-panel admin-form-panel"><form onSubmit={submit}><p>Provide accurate information and an official source for each scheme.</p><div className="admin-tag-field"><span>I’m looking for</span><small>Select the kinds of support this scheme provides.</small><div className="admin-tag-options">{supportOptions.map(option => <label className="admin-tag-option" key={option}><input type="checkbox" checked={form.need.includes(option)} onChange={() => toggleTag("need", option)}/>{option}</label>)}</div></div><div className="admin-tag-field"><span>This is for</span><small>Select who can benefit from this scheme.</small><div className="admin-tag-options">{audienceOptions.map(option => <label className="admin-tag-option" key={option}><input type="checkbox" checked={form.audience.includes(option)} onChange={() => toggleTag("audience", option)}/>{option}</label>)}</div></div>{[["name", "Scheme name"], ["category", "Category"], ["description", "Description"], ["eligibility", "Eligibility"], ["benefit", "Benefit"], ["link", "Official website URL"]].map(([key, label]) => <label key={key}>{label}{key === "category" ? <select required name="category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value, image: defaultSchemeImage(e.target.value) })}><option value="" disabled>Select a category</option>{categoryOptions.map(category => <option key={category} value={category}>{category}</option>)}</select> : key === "description" || key === "eligibility" ? <textarea required={key !== "description"} rows={3} name={key} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}/> : <input required={key !== "benefit" && key !== "link"} name={key} type={key === "link" ? "url" : "text"} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}/>}</label>)}{form.category && <div className="admin-form-wide admin-scheme-image-preview"><img key={form.category} src={defaultSchemeImage(form.category)} alt={`${form.category} category artwork preview`}/><small>This artwork is automatically used for schemes in this category.</small></div>}
          <label className="admin-form-wide">Documents to prepare <small className="admin-field-help">Enter one document per line.</small><textarea rows={4} name="documents" value={form.documents} onChange={e => setForm({ ...form, documents: e.target.value })} placeholder="Identity proof, bank account details, other required documents"/></label>
          <label className="admin-form-wide">How to apply <small className="admin-field-help">Enter one step per line, in order.</small><textarea rows={4} name="procedure" value={form.procedure} onChange={e => setForm({ ...form, procedure: e.target.value })} placeholder="Check eligibility, submit the official application, track its status"/></label>
          <label className="admin-form-wide">Additional note <small className="admin-field-help">Optional note shown beneath the detail sections.</small><textarea rows={3} name="checklistNote" value={form.checklistNote} onChange={e => setForm({ ...form, checklistNote: e.target.value })} placeholder="Requirements can vary by state or applicant type."/></label>
          {editing && <label className="admin-form-wide">What was updated? <small className="admin-field-help">This message will be sent to every user’s inbox with the scheme name and update time.</small><textarea rows={3} name="updateMessage" value={form.updateMessage} onChange={e => setForm({ ...form, updateMessage: e.target.value })} placeholder="For example: Updated eligibility details and added the latest application steps." required minLength={2} maxLength={1000}/></label>}
          <div className="admin-form-actions"><button className={`admin-primary${savingScheme ? " is-loading" : ""}`} type="submit" disabled={savingScheme}>{savingScheme && <LoaderCircle size={15} className="admin-loading-spinner"/>}{savingScheme ? (editing ? "Saving changes…" : "Creating scheme…") : editing ? "Save changes" : "Create scheme"}</button><button type="button" onClick={() => go("schemes")} disabled={savingScheme}>Cancel</button>{editingScheme && <button className="admin-delete-scheme" type="button" onClick={() => remove(editingScheme)} disabled={savingScheme}>Delete scheme</button>}</div></form></section>}
      {page === "users" && <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Registered users</h2><p>{users.length} total accounts</p></div><Users/></div>
        <label className="admin-search"><Search size={16}/><input placeholder="Search users by name or email" value={userQuery} onChange={e => setUserQuery(e.target.value)}/></label>
        <p className="admin-note">Manage administrator access and suspend or restore accounts. Your own access cannot be changed here.</p>
        {filteredUsers.map(person => {
          const isAdminAccount = person.role === "admin" || person.isAdmin === true;
          const isSelf = String(person.id) === String(user?.id);
          const isBusy = userActionId === String(person.id);
          return <div className="admin-list-row admin-user-row" key={person.id || person.email}>
            <div className="admin-scheme-avatar">{(person.name || "U").slice(0, 1).toUpperCase()}</div>
            <span className="admin-user-details"><b>{person.name || "Unnamed user"}{isSelf ? " (you)" : ""}</b><small>{person.email}</small></span>
            <em className={`admin-user-role${person.isSuspended ? " is-suspended" : ""}`}>{person.isSuspended ? "Suspended" : isAdminAccount ? "Administrator" : "User"}</em>
            <div className="admin-user-actions">
              <button className="admin-user-action" disabled={isSelf || isBusy} onClick={() => changeUser(person, { role: isAdminAccount ? "user" : "admin" })}>{isBusy ? "Saving…" : isAdminAccount ? "Remove admin" : "Make admin"}</button>
              <button className="admin-user-action" disabled={isSelf || isBusy} onClick={() => changeUser(person, { isSuspended: !person.isSuspended })}>{isBusy ? "Saving…" : person.isSuspended ? "Restore" : "Suspend"}</button>
            </div>
          </div>;
        })}
        {!filteredUsers.length && <p className="admin-note">{users.length ? "No users match your search." : "User records are available when the admin API is connected."}</p>}
      </section>}
      {page === "feedback" && <>
        <section className="admin-metrics admin-feedback-metrics"><article><span>Responses</span><strong>{feedbackReport?.total ?? "—"}</strong><small>Feedback submissions</small></article><article><span>Average overall rating</span><strong>{feedbackReport?.total ? `${feedbackReport.averageOverall} / 5` : "—"}</strong><small>Across all responses</small></article></section>
        <section className="admin-chart-grid admin-feedback-charts"><article className="admin-panel"><div className="admin-panel-heading"><div><h2>Average score by question</h2><p>MCQ ratings · 1 (Very poor) to 5 (Excellent)</p></div><BarChart3/></div>{feedbackReport?.total ? <div className="admin-chart admin-chart-tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={feedbackReport.questionAverages} layout="vertical" margin={{ top: 4, right: 24, left: 3, bottom: 4 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" horizontal={false}/><XAxis type="number" domain={[0, 5]} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="label" width={205} tick={{ fill: "#b5c4e0", fontSize: 10 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value} / 5`, "Average"]}/><Bar dataKey="average" name="Average rating" fill="#63a3ff" radius={[0, 6, 6, 0]}/></BarChart></ResponsiveContainer></div> : <p className="admin-note">Question averages will appear after the first response.</p>}</article><article className="admin-panel"><div className="admin-panel-heading"><div><h2>Overall rating distribution</h2><p>Number of responses for each star rating</p></div><Star/></div>{feedbackReport?.total ? <div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={feedbackReport.ratings} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#243653" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="rating" tickFormatter={(value) => `${value} ★`} tick={{ fill: "#b5c4e0", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fill: "#9aaccb", fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={chartTooltipStyle} labelFormatter={(value) => `${value} star${value === 1 ? "" : "s"}`}/><Bar dataKey="count" name="Responses" fill="#ffc45c" radius={[6, 6, 0, 0]}/></BarChart></ResponsiveContainer></div> : <p className="admin-note">Overall ratings will appear after the first response.</p>}</article></section>
        <section className="admin-panel admin-feedback-list"><div className="admin-panel-heading"><div><h2>Submitted feedback</h2><p>{feedbackReport?.total || 0} responses · showing the latest 300</p></div><MessageSquareText/></div>{feedbackReport?.feedback?.length ? feedbackReport.feedback.map((item) => <article className="admin-feedback-entry" key={item.id}><header><div><b>{item.userName || "Guest"}</b><small>{item.userEmail || "Anonymous response"} · {new Date(item.createdAt).toLocaleString()}</small></div><span><Star size={14} fill="currentColor"/> {item.overallRating}/5</span></header><p>{item.comment}</p><details><summary>View rating answers</summary><dl>{item.answers.map((answer) => <div key={answer.questionId}><dt>{feedbackReport.questionAverages.find((question) => question.id === answer.questionId)?.label || answer.questionId}</dt><dd>{answer.answer} ({answer.score}/5)</dd></div>)}</dl></details>{item.reply?.message ? <div className="admin-feedback-reply"><b>Admin reply · {new Date(item.reply.repliedAt).toLocaleString()}</b><p>{item.reply.message}</p>{item.userId ? <small>The signed-in user was notified in their inbox.</small> : <small>This guest response has no account inbox.</small>}</div> : <div className="admin-feedback-reply-form"><label htmlFor={`feedback-reply-${item.id}`}>Reply to this feedback</label><textarea id={`feedback-reply-${item.id}`} rows={3} maxLength={1500} value={feedbackReplyDrafts[item.id] || ""} onChange={(event) => setFeedbackReplyDrafts((drafts) => ({ ...drafts, [item.id]: event.target.value }))} placeholder="Write a helpful reply…"/><button className="admin-primary" type="button" disabled={replyingFeedbackId === item.id || (feedbackReplyDrafts[item.id] || "").trim().length < 2} onClick={() => sendFeedbackReply(item)}>{replyingFeedbackId === item.id ? "Sending reply…" : "Send reply"}</button></div>}</article>) : <p className="admin-note">No feedback has been submitted yet.</p>}</section>
      </>}
      {page === "settings" && <>
        <section className="admin-panel admin-hero-settings">
          <div className="admin-panel-heading"><div><h2>Homepage hero background</h2><p>Choose an image for the top banner across JanSahay.</p></div></div>
          <p className="admin-note">The original animated blue background is the default. You can also use the rupee photo or paste a direct image URL.</p>
          <div className="admin-hero-choices">
            <button type="button" className={!heroImageDraft ? "selected" : ""} onClick={() => setHeroImageDraft("")}>Use original animated background</button>
            <button type="button" className={heroImageDraft === "/jansahay-rupee-hero.jpg" ? "selected" : ""} onClick={() => setHeroImageDraft("/jansahay-rupee-hero.jpg")}>Use rupee photo</button>
          </div>
          <label className="admin-hero-url">Custom image URL <input type="url" value={heroImageDraft.startsWith("http") ? heroImageDraft : ""} onChange={event => setHeroImageDraft(event.target.value)} placeholder="https://example.com/hero-image.jpg" /></label>
          <div className={`admin-hero-preview${heroImageDraft ? " has-image" : ""}`}>
            {heroImageDraft ? <img key={heroImageDraft} src={heroImageDraft} alt="Hero background preview" onError={event => { event.currentTarget.hidden = true; }} /> : <span>Original animated blue background</span>}
            <b>Hero preview</b>
          </div>
          <div className="admin-form-actions"><button className={`admin-primary${savingSiteSettings ? " is-loading" : ""}`} type="button" onClick={saveHeroSettings} disabled={savingSiteSettings}>{savingSiteSettings && <LoaderCircle size={15} className="admin-loading-spinner"/>}{savingSiteSettings ? "Saving…" : "Save hero background"}</button></div>
        </section>
        <section className="admin-panel"><h2>Admin settings</h2><p className="admin-note">Admin access is granted to accounts marked as admin. Your current account has {user?.role === "admin" || user?.isAdmin === true ? "admin access" : "standard access"}.</p><div className="admin-setting-row"><span>Signed in as</span><b>{user?.email}</b></div><div className="admin-setting-row"><span>Access level</span><b>Administrator</b></div></section>
      </>}
    </main>
  </div>;
}
