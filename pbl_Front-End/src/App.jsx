import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Languages, LogOut, Menu, UserRound, X } from "lucide-react";
import SchemeDock from "./components/SchemeDock.jsx";
import InboxMenu from "./components/InboxMenu.jsx";
import SchemeInfoModal from "./components/SchemeInfoModal.jsx";
import Welcome from "./pages/Welcome.jsx";
import { schemes } from "./data/schemes.js";
import { useAuth } from "./context/AuthContext.jsx";
import { getAccountSavedSchemes, getSchemes, getSiteSettings, saveAccountSavedSchemes } from "./services/api.js";
import { translations } from "./lib/translations.js";
import "./App.css";

const AboutDeveloperPage = lazy(() => import("./pages/AboutDeveloperPage.jsx"));
const SchemeAssistant = lazy(() => import("./components/SchemeAssistant.jsx"));
const Home = lazy(() => import("./pages/Home.jsx"));
const DotGrid = lazy(() => import("./components/DotGrid.jsx"));
const Matcher = lazy(() => import("./pages/Matcher.jsx"));
const Schemes = lazy(() => import("./pages/Schemes.jsx"));
const SavedSchemes = lazy(() => import("./pages/SavedSchemes.jsx"));
const AuthPage = lazy(() => import("./components/AuthPage.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const SchemeDetails = lazy(() => import("./pages/SchemeDetails.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const AdminPanel = lazy(() => import("./admin/AdminPanel.jsx"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage.jsx"));

function pageFromPath(pathname) {
  if (pathname === "/") return "intro";
  if (pathname === "/home") return "home";
  if (pathname === "/login") return "login";
  if (pathname === "/register") return "register";
  if (pathname === "/matcher") return "matcher";
  if (pathname === "/schemes") return "explore";
  if (pathname === "/saved") return "saved";
  if (pathname === "/profile") return "profile";
  if (pathname === "/about") return "about";
  if (pathname === "/feedback") return "feedback";
  if (pathname.startsWith("/admin")) return "admin";
  if (/^\/schemes\/[^/]+$/.test(pathname)) return "details";
  return "notfound";
}

function pathForPage(page, schemeId) {
  if (page === "intro") return "/";
  if (page === "home") return "/home";
  if (page === "explore") return "/schemes";
  if (page === "saved") return "/saved";
  if (page === "about") return "/about";
  if (page === "details") return schemeId ? `/schemes/${encodeURIComponent(schemeId)}` : "/schemes";
  return `/${page}`;
}

export default function App() {
  const { user, requestSignup, verifySignup, requestLogin, verifyLogin, signInWithGoogle, resendOtp, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [saved, setSaved] = useState([]);
  const [catalogue, setCatalogue] = useState(schemes);
  const [heroImage, setHeroImage] = useState("");
  const [currentPage, setCurrentPage] = useState(() => pageFromPath(window.location.pathname));
  const [language, setLanguage] = useState(() => {
    try {
      const stored = localStorage.getItem("jansahay-language");
      return stored && Object.hasOwn(translations, stored) ? stored : "en";
    } catch { return "en"; }
  });
  const [authError, setAuthError] = useState("");
  const [authChallenge, setAuthChallenge] = useState(null);
  const [modal, setModal] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [selectedSchemeId, setSelectedSchemeId] = useState(null);
  const [googleCategories, setGoogleCategories] = useState([]);
  const [googlePreferencesError, setGooglePreferencesError] = useState("");
  const [previousPage, setPreviousPage] = useState("explore");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const page = pageFromPath(location.pathname);
    setCurrentPage(page);
    if (page === "details") setSelectedSchemeId(decodeURIComponent(location.pathname.split("/").at(-1)));
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }, [location.pathname, reduceMotion]);

  useEffect(() => {
    const protectedPages = ["matcher", "explore", "saved", "profile", "details", "admin"];
    if (user || !protectedPages.includes(currentPage)) return;
    setPendingAction({ kind: "page", id: currentPage, savedView: currentPage === "saved" });
    setCurrentPage("login");
    navigate("/login", { replace: true });
  }, [currentPage, navigate, user]);

  useEffect(() => {
    if (currentPage === "admin" && user && user.role !== "admin" && user.isAdmin !== true) navigate("/home", { replace: true });
  }, [currentPage, user, navigate]);

  useEffect(() => {
    let active = true;
    setSaved([]);
    if (!user) return () => { active = false; };
    getAccountSavedSchemes()
      .then((items) => { if (active) setSaved(items); })
      .catch((error) => { if (active) { setSaved([]); console.error("Could not load this account's saved schemes:", error.message); } });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    getSchemes().then((items) => { if (active) setCatalogue(items); });
    return () => { active = false; };
  }, [currentPage]);

  useEffect(() => {
    let active = true;
    getSiteSettings().then((settings) => { if (active) setHeroImage(settings.heroImage || ""); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const t = (key) => translations[language]?.[key] ?? translations.en[key] ?? key;
  const labels = {
    "All areas": "allAreas", Education: "needEducation", Healthcare: "needHealth", Housing: "needHousing",
    "Income support": "needIncome", "Start or grow a business": "needBusiness", Banking: "needBanking",
    Student: "audienceStudent", Farmer: "audienceFarmer", Worker: "audienceWorker", Family: "audienceFamily",
    "Business owner": "audienceBusiness", Agriculture: "categoryAgriculture", Business: "categoryBusiness", Financial: "categoryFinancial",
  };
  const localized = (value) => labels[value] ? t(labels[value]) : value;

  function changeLanguage(value) {
    setLanguage(value);
    try { localStorage.setItem("jansahay-language", value); } catch { /* Language still changes for this session. */ }
  }

  function continueAfterAuth() {
    setPendingAction(null);
    setMenuOpen(false);
    setAuthError("");
    setCurrentPage("home");
    setModal(null);
    navigate("/home", { replace: true });
  }

  function navigateTo(id, savedView = false) {
    setAuthChallenge(null);
    const target = id === "top" ? "home" : id;
    if (!user && !["home", "intro", "login", "register", "about"].includes(target)) {
      setPendingAction({ kind: "page", id: target, savedView });
      setCurrentPage("login");
      navigate("/login", { replace: true });
      setModal(null);
      setMenuOpen(false);
      setAuthError("");
      return;
    }
    if (target === "home" || target === "intro") setPendingAction(null);
    const nextPage = savedView ? "saved" : target;
    setCurrentPage(nextPage);
    navigate(pathForPage(nextPage, selectedSchemeId), target === "about" ? { state: { from: currentPage } } : undefined);
    setMenuOpen(false);
    setAuthError("");
  }

  function openModal(value) {
    if (typeof value !== "string") {
      openSchemeInfo(value);
      return;
    }
    if (!user) {
      setPendingAction({ kind: "modal", value });
      setCurrentPage("login");
      navigate("/login", { replace: true });
      setModal(null);
      setMenuOpen(false);
      setAuthError("");
      return;
    }
    setModal(value);
  }

  function openSchemeInfo(scheme) {
    if (!user) {
      setPendingAction({ kind: "scheme-info", scheme, from: currentPage });
      setCurrentPage("login");
      navigate("/login", { replace: true });
      setModal(null);
      setMenuOpen(false);
      setAuthError("");
      return;
    }
    setModal({ type: "scheme-info", scheme });
  }

  async function submitLogin(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    try {
      const challenge = await requestLogin({ email: values.get("email"), password: values.get("password") });
      setAuthChallenge({ ...challenge, purpose: "login" });
      setAuthError("");
    } catch (error) {
      setAuthError(error.message || t("authEmailPassword"));
    }
  }

  async function verifyLoginCode(code) {
    try {
      await verifyLogin({ challengeId: authChallenge.challengeId, code });
      return true;
    } catch (error) { setAuthError(error.message); return false; }
  }

  async function handleGoogleSignIn(credential) {
    if (!credential) {
      setAuthError("Google sign-in is not configured yet. Add the Google web client ID to the front-end and back-end .env files.");
      return false;
    }
    setAuthError("");
    try {
      const signedInUser = await signInWithGoogle(credential);
      setAuthChallenge(null);
      continueAfterAuth();
      if (!signedInUser.preferredCategories?.length) {
        setGoogleCategories([]);
        setGooglePreferencesError("");
        setModal({ type: "google-preferences" });
      }
      return true;
    } catch (error) {
      setAuthError(error.message || "Could not sign in with Google.");
      return false;
    }
  }

  async function saveGooglePreferences() {
    setGooglePreferencesError("");
    try {
      await updateProfile({ preferredCategories: googleCategories });
      setModal(null);
    } catch (error) {
      setGooglePreferencesError(error.message || "Could not save your preferences.");
    }
  }

  async function submitSignup(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (values.get("password") !== values.get("confirm")) {
      setAuthError(t("authPasswordMismatch"));
      return;
    }
    try {
      const challenge = await requestSignup({ name: values.get("name"), phone: String(values.get("phone") || "").replace(/[^+\d]/g, ""), dob: values.get("dob"), email: values.get("email"), password: values.get("password"), preferredCategories: values.getAll("preferredCategories") });
      setAuthChallenge({ ...challenge, purpose: "signup" });
      setAuthError("");
    } catch (error) { setAuthError(error.message || t("authExists")); }
  }

  async function verifySignupCode(code) {
    try {
      await verifySignup({ challengeId: authChallenge.challengeId, code });
      return true;
    } catch (error) { setAuthError(error.message); return false; }
  }

  async function resendAuthCode() {
    if (!authChallenge) return false;
    try {
      const updated = await resendOtp(authChallenge.challengeId);
      setAuthChallenge((current) => current ? { ...current, ...updated } : current);
      setAuthError("");
      return true;
    } catch (error) {
      setAuthError(error.message);
      return false;
    }
  }

  function cancelOtp() {
    setAuthChallenge(null);
    setAuthError("");
  }

  async function toggleSaved(id) {
    if (!user) return;
    const previous = saved;
    const next = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
    setSaved(next);
    try { setSaved(await saveAccountSavedSchemes(next)); }
    catch (error) { setSaved(previous); console.error("Could not save this scheme to your account:", error.message); }
  }

  const availableCategories = [...new Set([...schemes.flatMap((scheme) => [...(scheme.audience || []), scheme.category]), ...catalogue.flatMap((scheme) => [...(scheme.audience || []), scheme.category])].filter(Boolean))].sort();
  const visibleSavedCount = saved.filter((savedId) => catalogue.some((scheme) => String(scheme.id ?? scheme._id) === String(savedId))).length;
  const authPage = currentPage === "login" || currentPage === "register";
  const activePage = currentPage === "saved" ? "saved" : currentPage;
  const backFromDetails = () => navigateTo(previousPage === "details" ? "explore" : previousPage);

  const introPage = currentPage === "intro";
  const adminPage = currentPage === "admin" && (user?.role === "admin" || user?.isAdmin === true);
  return <div className={authPage ? "site auth-mode" : currentPage === "about" ? "site about-mode" : introPage ? "site intro-mode" : "site"}>
    {!introPage && !authPage && currentPage !== "about" && !adminPage && <div className="dot-grid-background" aria-hidden="true"><Suspense fallback={null}><DotGrid baseColor="#17417d" activeColor="#60a5fa" shape="square" dotSize={2} gap={30} proximity={145} strength={0.65} bounce={0.55} tension={0.3} returnDuration={0.8} shockRadius={300} shockStrength={3} swell={0.55} stretch={0.3} glow={0.78} fade={0.1} intro opacity={0.24} mouseInteraction clickShock /></Suspense></div>}

    {!authPage && !introPage && currentPage !== "about" && !adminPage && <header className="topbar">
      <button className="brand" onClick={() => navigateTo("home")} aria-label={t("home")}><span className="brand-mark"><img src="/scheme-civic-logo.png" alt="" /></span><span className="brand-name">Jan<span>Sahay</span></span></button>
      <button className="mobile-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label={t("menu")}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? "main-nav open" : "main-nav"}>
        <button className={activePage === "explore" ? "active" : ""} onClick={() => navigateTo("explore")}>{t("explore")}</button>
        <button className={activePage === "matcher" ? "active" : ""} onClick={() => navigateTo("matcher")}>{t("match")}</button>
        <button className={activePage === "saved" ? "nav-save active" : "nav-save"} onClick={() => navigateTo("explore", true)}><Bookmark size={15} /> {t("saved")} <span>{visibleSavedCount}</span></button>
        <label className="language-switch"><Languages size={16} aria-hidden="true" /><span className="sr-only">{t("language")}</span><select value={language} onChange={(event) => changeLanguage(event.target.value)} aria-label={t("language")}><option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select></label>
        {user ? <>
          <InboxMenu user={user}/>
          {(user.role === "admin" || user.isAdmin === true) && <button className="account-link" onClick={() => navigateTo("admin")}>Admin</button>}
          <button className={activePage === "profile" ? "active account-link" : "account-link"} onClick={() => navigateTo("profile")}><UserRound size={16} /> {t("profile")}</button>
          <button className="account-link" onClick={() => { logout(); navigateTo("intro"); }}><LogOut size={16} /> {t("signout")}</button>
        </> : <>
          <button className="account-link" onClick={() => navigateTo("login")}>{t("login")}</button>
          <button className="signup-link" onClick={() => navigateTo("register")}>{t("signup")}</button>
        </>}
      </nav>
    </header>}

    <main id="top">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={authPage ? "auth" : currentPage} className="page-transition" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -8 }} transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}>
          <Suspense fallback={<div style={{ minHeight: "65vh" }} aria-label="Loading page" />}>
          {currentPage === "intro" && <Welcome t={t} onNavigate={navigateTo} />}
          {currentPage === "home" && <Home t={t} navigateTo={navigateTo} openAssistant={() => openModal("assistant")} user={user} onDetails={openModal} heroImage={heroImage} />}
          {currentPage === "matcher" && <Matcher catalogue={catalogue} t={t} localized={localized} onDetails={openModal} />}
          {currentPage === "explore" && <Schemes schemes={catalogue} saved={saved} onSave={toggleSaved} onDetails={openModal} onViewMore={openSchemeInfo} t={t} localized={localized} />}
          {currentPage === "saved" && <SavedSchemes schemes={catalogue} saved={saved} onSave={toggleSaved} onDetails={openModal} onViewMore={openSchemeInfo} t={t} localized={localized} onBrowseAll={() => navigateTo("explore")} />}
          {authPage && <AuthPage mode={currentPage === "register" ? "signup" : "login"} t={t} categories={availableCategories} error={authError} challenge={authChallenge} required={Boolean(pendingAction)} language={language} onLanguageChange={changeLanguage} onSubmit={currentPage === "register" ? submitSignup : submitLogin} onVerifyOTP={currentPage === "register" ? verifySignupCode : verifyLoginCode} onOtpVerified={() => { setAuthChallenge(null); continueAfterAuth(); }} onClearError={() => setAuthError("")} onResendOTP={resendAuthCode} onCancelOTP={cancelOtp} onNavigate={navigateTo} onHome={() => navigateTo("intro")} onGoogleSignIn={handleGoogleSignIn} />}
          {currentPage === "profile" && user && <Profile user={user} categories={availableCategories} savedCount={visibleSavedCount} language={language} onLanguageChange={changeLanguage} onUpdateProfile={updateProfile} t={t} />}
          {currentPage === "details" && <SchemeDetails schemeId={selectedSchemeId} t={t} localized={localized} onBack={backFromDetails} />}
          {currentPage === "notfound" && <NotFound />}
          {currentPage === "feedback" && <FeedbackPage onBack={() => navigateTo("home")} onAbout={() => navigateTo("about")} />}
          {adminPage && <Suspense fallback={<div style={{ minHeight: "65vh" }} aria-label="Loading admin panel" />}><AdminPanel heroImage={heroImage} onHeroImageChange={setHeroImage} /></Suspense>}
          </Suspense>
          {currentPage === "about" && <Suspense fallback={<div aria-label="Loading developer page" style={{ minHeight: "100vh", background: "#000" }} />}><AboutDeveloperPage onBack={() => navigateTo(location.state?.from || "home")} onFeedback={() => navigateTo("feedback")} /></Suspense>}
          {!authPage && !introPage && currentPage !== "details" && currentPage !== "about" && <footer className={adminPage ? "site-footer admin-site-footer" : "site-footer"}>
            <div className="page-width footer-grid">
              <div className="footer-intro"><button className="brand footer-brand-button" onClick={() => navigateTo("home")}><span className="brand-mark"><img src="/scheme-civic-logo.png" alt="" /></span><span className="brand-name">Jan<span>Sahay</span></span></button><p>Clearer information. A better place to start.</p><p className="footer-source-note">{t("sourceReminder")}</p></div>
              <div className="footer-column"><h2>{t("links")}</h2><button onClick={() => navigateTo("home")}>{t("home")}</button><button onClick={() => navigateTo("explore")}>{t("explore")}</button><button onClick={() => navigateTo("matcher")}>{t("match")}</button><button onClick={() => navigateTo("explore", true)}>{t("savedTitle")}</button></div>
              <div className="footer-column"><h2>{t("about")}</h2><button onClick={() => navigateTo("about")}>{t("aboutDeveloper")}</button><button onClick={() => navigateTo("feedback")}>Feedback</button><p>{t("aboutProject")}</p></div>
              <div className="footer-column footer-social-column"><h2>{t("shareJan")}</h2><p>{t("sharePrompt")}</p><div className="footer-socials">
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noreferrer" aria-label="Share JanSahay on Facebook" title="Share on Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.4 21v-8.2h2.8l.4-3.2h-3.2v-2c0-.9.3-1.5 1.6-1.5h1.7V3.2c-.3 0-1.3-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.4H7.2v3.2H10V21h3.4Z" /></svg></a>
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent("Explore JanSahay, a guide to government schemes.")}`} target="_blank" rel="noreferrer" aria-label="Share JanSahay on X" title="Share on X"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 3H22l-6.8 7.8L23.2 21h-6.3L12 14.8 6.6 21H3.5l7.3-8.4L3 3h6.5l4.5 5.9L18.9 3Zm-1.1 16h1.7L8.5 4.9H6.7L17.8 19Z" /></svg></a>
                <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noreferrer" aria-label="Share JanSahay on LinkedIn" title="Share on LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 8.4A2 2 0 1 0 6.5 4.5a2 2 0 0 0 0 3.9ZM4.8 10h3.4v10H4.8V10Zm5.4 0h3.2v1.4h.1a3.5 3.5 0 0 1 3.2-1.7c3.4 0 4 2.2 4 5V20h-3.4v-4.7c0-1.1 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5V20h-3.4V10Z" /></svg></a>
              </div></div>
            </div>
            <div className="footer-bottom"><p>© {new Date().getFullYear()} JanSahay · {t("projectCopyright")}</p></div>
          </footer>}
        </motion.div>
      </AnimatePresence>
    </main>

    {modal === "assistant" && <Suspense fallback={null}><SchemeAssistant onClose={() => setModal(null)} allSchemes={schemes} user={user} t={t} /></Suspense>}
    {modal?.type === "google-preferences" && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><section className="google-preferences-modal" role="dialog" aria-modal="true" aria-labelledby="google-preferences-title" onMouseDown={(event) => event.stopPropagation()}><h2 id="google-preferences-title">What kind of schemes should we recommend?</h2><p>Choose any that fit you. You can change these later in your profile.</p><div className="google-preferences-options">{availableCategories.map((category) => <label key={category}><input type="checkbox" checked={googleCategories.includes(category)} onChange={(event) => { setGooglePreferencesError(""); setGoogleCategories((items) => event.target.checked ? [...items, category] : items.filter((item) => item !== category)); }} />{category}</label>)}</div>{googlePreferencesError && <p className="profile-save-error" role="alert">{googlePreferencesError}</p>}<div className="google-preferences-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Skip for now</button><button type="button" className="primary-button" onClick={saveGooglePreferences}>Save preferences</button></div></section></div>}
    {modal?.type === "scheme-info" && <SchemeInfoModal scheme={modal.scheme} onClose={() => setModal(null)} t={t} localized={localized} />}
    {!authPage && !introPage && currentPage !== "about" && <SchemeDock savedCount={visibleSavedCount} currentPage={activePage} isAssistantOpen={modal === "assistant"} isAdmin={user?.role === "admin" || user?.isAdmin === true} onAdmin={() => navigateTo("admin")} t={t} onHome={() => navigateTo("home")} onExplore={() => navigateTo("explore")} onFindMatch={() => navigateTo("matcher")} onSaved={() => navigateTo("explore", true)} onAssistant={() => openModal("assistant")} onProfile={() => navigateTo("profile")} />}
  </div>;
}
