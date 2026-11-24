import axios from "axios";
import { schemes as sampleCatalogue } from "../data/schemes.js";
const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api", timeout: 20000 });
const starterSchemes = sampleCatalogue.map((scheme) => ({
  ...scheme,
  description: scheme.summary,
  link: scheme.official,
}));
export async function getSchemes() { try { const { data } = await client.get("/schemes"); const items = Array.isArray(data) ? data : data.schemes || []; if (items.length) return items; return JSON.parse(localStorage.getItem("jansahay-schemes") || "null") ?? starterSchemes; } catch { return JSON.parse(localStorage.getItem("jansahay-schemes") || "null") || starterSchemes; } }
export async function getScheme(id) { const all = await getSchemes(); return all.find((s) => String(s.id ?? s._id) === String(id)) || starterSchemes.find((s) => String(s.id) === String(id)); }
export async function saveSchemes(items) { localStorage.setItem("jansahay-schemes", JSON.stringify(items)); try { await client.put("/schemes", { schemes: items }); } catch { /* Local mode is supported when the API is offline. */ } return items; }
export async function getUsers() { try { const { data } = await client.get("/users"); return Array.isArray(data) ? data : data.users || []; } catch { return JSON.parse(localStorage.getItem("jansahay-users") || "[]").map(({ password, ...user }) => user); } }
export async function updateUser(id, updates) { try { const { data } = await client.patch(`/users/${encodeURIComponent(id)}`, updates); return data.user; } catch (error) { throw new Error(error.response?.data?.message || "Could not update this user."); } }
export async function getAccountSavedSchemes() { const { data } = await client.get("/auth/saved-schemes"); return data.savedSchemes || []; }
export async function saveAccountSavedSchemes(savedSchemes) { const { data } = await client.put("/auth/saved-schemes", { savedSchemes }); return data.savedSchemes || []; }
export { client };
