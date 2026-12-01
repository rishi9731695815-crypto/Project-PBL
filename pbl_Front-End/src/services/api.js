import axios from "axios";
import { defaultSchemeImage, schemes as sampleCatalogue } from "../data/schemes.js";
const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api", timeout: 20000 });
const starterSchemes = sampleCatalogue.map((scheme) => ({
  ...scheme,
  description: scheme.summary,
  link: scheme.official,
}));
export function withStarterArtwork(items) {
  return items.map((scheme) => ({ ...scheme, image: defaultSchemeImage(scheme.category) || scheme.image || "" }));
}
export async function getSchemes() { try { const { data } = await client.get("/schemes"); const items = Array.isArray(data) ? data : data.schemes || []; if (items.length) return withStarterArtwork(items); return withStarterArtwork(JSON.parse(localStorage.getItem("jansahay-schemes") || "null") ?? starterSchemes); } catch { return withStarterArtwork(JSON.parse(localStorage.getItem("jansahay-schemes") || "null") || starterSchemes); } }
export async function getScheme(id) { const all = await getSchemes(); return all.find((s) => String(s.id ?? s._id) === String(id)) || starterSchemes.find((s) => String(s.id) === String(id)); }
export async function saveSchemes(items, updateNotice) { const { data } = await client.put("/schemes", { schemes: withStarterArtwork(items), ...(updateNotice ? { updateNotice } : {}) }); const saved = withStarterArtwork(Array.isArray(data.schemes) ? data.schemes : items); localStorage.setItem("jansahay-schemes", JSON.stringify(saved)); return saved; }
export async function getUsers() { try { const { data } = await client.get("/users"); return Array.isArray(data) ? data : data.users || []; } catch { return JSON.parse(localStorage.getItem("jansahay-users") || "[]").map(({ password, ...user }) => user); } }
export async function getSiteSettings() { const { data } = await client.get("/settings/site"); return data.settings || { heroImage: "" }; }
export async function saveSiteSettings(settings) { const { data } = await client.put("/settings/site", settings); return data.settings || { heroImage: "" }; }
export async function updateUser(id, updates) { try { const { data } = await client.patch(`/users/${encodeURIComponent(id)}`, updates); return data.user; } catch (error) { throw new Error(error.response?.data?.message || "Could not update this user."); } }
export async function getTrendingSchemes() { try { const { data } = await client.get("/analytics/trending-schemes"); return { topSchemes: data.topSchemes || [], chartData: data.chartData || [] }; } catch { return { topSchemes: [], chartData: [] }; } }
export async function getUserDashboard() { const { data } = await client.get("/dashboard"); return data; }
export async function trackSchemeApplication(id, schemeName) { try { await client.post(`/schemes/${encodeURIComponent(id)}/application-click`, { schemeName }); } catch { /* Application counts are best-effort if the API is unavailable. */ } }
export async function askAssistant(message, { signal, history = [] } = {}) { const { data } = await client.post("/assistant/chat", { message, history }, { timeout: 40000, signal }); return data.answer; }
export async function getAccountSavedSchemes() { const { data } = await client.get("/auth/saved-schemes"); return data.savedSchemes || []; }
export async function saveAccountSavedSchemes(savedSchemes) { const { data } = await client.put("/auth/saved-schemes", { savedSchemes }); return data.savedSchemes || []; }
export async function submitFeedback(feedback) { const { data } = await client.post("/feedback", feedback); return data; }
export async function getFeedbackAnalytics() { const { data } = await client.get("/feedback/admin"); return data; }
export async function replyToFeedback(id, message) { const { data } = await client.patch(`/feedback/admin/${encodeURIComponent(id)}/reply`, { message }); return data.reply; }
export async function getInbox() { const { data } = await client.get("/inbox"); return data; }
export async function markInboxRead(id) { const { data } = await client.patch(`/inbox/${encodeURIComponent(id)}/read`); return data.message; }
export async function markAllInboxRead() { const { data } = await client.patch("/inbox/read-all"); return data.unreadCount; }
export { client };
