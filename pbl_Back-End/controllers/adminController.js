import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Scheme from "../models/Scheme.js";

const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role || "user", isAdmin: user.role === "admin" || user.isAdmin === true, lastActiveAt: user.lastActiveAt || null, createdAt: user.createdAt });

export async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  return res.json({ users: users.map(publicUser) });
}

export async function listSchemes(_req, res) {
  const schemes = await Scheme.find().sort({ createdAt: -1 }).lean();
  return res.json({ schemes });
}

export async function replaceSchemes(req, res) {
  const schemes = req.body?.schemes;
  if (!Array.isArray(schemes) || schemes.length > 1000) return res.status(400).json({ message: "Provide a valid list of schemes." });
  const cleaned = [];
  for (const item of schemes) {
    if (!item || typeof item !== "object" || typeof item.name !== "string" || !item.name.trim() || typeof item.category !== "string" || !item.category.trim()) {
      return res.status(400).json({ message: "Every scheme must include a name and category." });
    }
    const id = String(item.id || item._id || randomUUID());
    cleaned.push({ ...item, id, name: item.name.trim(), category: item.category.trim() });
  }
  await Scheme.deleteMany({});
  if (cleaned.length) await Scheme.insertMany(cleaned, { ordered: true });
  return res.json({ schemes: cleaned });
}
