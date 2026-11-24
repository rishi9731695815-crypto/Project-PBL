import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Scheme from "../models/Scheme.js";

const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role || "user", isAdmin: user.role === "admin" || user.isAdmin === true, isSuspended: user.isSuspended === true, lastActiveAt: user.lastActiveAt || null, createdAt: user.createdAt });

export async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  return res.json({ users: users.map(publicUser) });
}

export async function updateUser(req, res) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: "Invalid user id." });
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (String(target._id) === String(req.user._id)) return res.status(400).json({ message: "You cannot change your own administrator access here." });

  const updates = req.body || {};
  if (Object.keys(updates).some((key) => !["role", "isSuspended"].includes(key))) {
    return res.status(400).json({ message: "Only role and suspension status can be changed." });
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: "Provide a user control to update." });
  if (updates.role !== undefined && !["user", "admin"].includes(updates.role)) {
    return res.status(400).json({ message: "Role must be user or admin." });
  }
  if (updates.isSuspended !== undefined && typeof updates.isSuspended !== "boolean") {
    return res.status(400).json({ message: "Suspension status must be true or false." });
  }

  const wasAdmin = target.role === "admin" || target.isAdmin === true;
  const nextRole = updates.role ?? (wasAdmin ? "admin" : "user");
  const nextSuspended = updates.isSuspended ?? target.isSuspended === true;
  const targetWillBeActiveAdmin = nextRole === "admin" && !nextSuspended;
  if (wasAdmin && !targetWillBeActiveAdmin) {
    const anotherActiveAdminExists = await User.exists({
      _id: { $ne: target._id },
      isSuspended: { $ne: true },
      $or: [{ role: "admin" }, { isAdmin: true }],
    });
    if (!anotherActiveAdminExists) return res.status(409).json({ message: "Keep at least one active administrator. Promote or restore another admin first." });
  }

  target.role = nextRole;
  target.isAdmin = nextRole === "admin";
  if (updates.isSuspended !== undefined) target.isSuspended = updates.isSuspended;
  await target.save();
  return res.json({ user: publicUser(target) });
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
