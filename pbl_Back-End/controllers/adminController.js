import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Scheme from "../models/Scheme.js";
import SchemeApplication from "../models/SchemeApplication.js";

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

export async function trackSchemeApplication(req, res) {
  const schemeId = String(req.params.id || "").trim();
  const schemeName = String(req.body?.schemeName || "").trim();
  if (!schemeId || schemeId.length > 120 || !schemeName || schemeName.length > 200) {
    return res.status(400).json({ message: "Provide a valid scheme id and name." });
  }
  await SchemeApplication.create({ schemeId, schemeName });
  return res.status(202).json({ accepted: true });
}

export async function listTrendingSchemes(_req, res) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);
  const dailyCounts = await SchemeApplication.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $sort: { createdAt: -1 } },
    { $group: {
      _id: {
        schemeId: "$schemeId",
        day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
      },
      name: { $first: "$schemeName" },
      applications: { $sum: 1 },
    } },
    { $project: { _id: 0, schemeId: "$_id.schemeId", day: "$_id.day", name: 1, applications: 1 } },
    { $sort: { day: 1, name: 1 } },
  ]);
  const totals = new Map();
  const dailyByKey = new Map();
  for (const entry of dailyCounts) {
    const current = totals.get(entry.schemeId) || { schemeId: entry.schemeId, name: entry.name, applications: 0 };
    current.name = entry.name;
    current.applications += entry.applications;
    totals.set(entry.schemeId, current);
    dailyByKey.set(`${entry.day}:${entry.schemeId}`, entry.applications);
  }
  const topSchemes = [...totals.values()].sort((a, b) => b.applications - a.applications || a.name.localeCompare(b.name)).slice(0, 5);
  const chartData = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(since);
    date.setUTCDate(since.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    return Object.assign({ day }, ...topSchemes.map((scheme) => ({ [scheme.schemeId]: dailyByKey.get(`${day}:${scheme.schemeId}`) || 0 })));
  });
  return res.json({ topSchemes, chartData });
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
  const updateNotice = req.body?.updateNotice;
  let updatedScheme = null;
  let updateMessage = "";
  if (updateNotice !== undefined) {
    const schemeId = String(updateNotice?.schemeId || "");
    updateMessage = typeof updateNotice?.message === "string" ? updateNotice.message.trim() : "";
    if (!schemeId || updateMessage.length < 2 || updateMessage.length > 1000) {
      return res.status(400).json({ message: "An update note between 2 and 1,000 characters is required." });
    }
    updatedScheme = cleaned.find((item) => item.id === schemeId);
    if (!updatedScheme || !(await Scheme.exists({ id: schemeId }))) {
      return res.status(400).json({ message: "Update notices can only be sent when editing an existing scheme." });
    }
  }
  if (cleaned.length) {
    const now = new Date();
    const operations = cleaned.map((item) => {
      const { _id, createdAt, updatedAt, ...fields } = item;
      return { updateOne: {
        filter: { id: item.id },
        update: { $set: { ...fields, updatedAt: now }, $setOnInsert: { createdAt: now } },
        upsert: true,
      } };
    });
    await Scheme.bulkWrite(operations, { ordered: true, timestamps: false });
    await Scheme.deleteMany({ id: { $nin: cleaned.map((item) => item.id) } });
  } else {
    await Scheme.deleteMany({});
  }
  if (updatedScheme) {
    const createdAt = new Date();
    const inboxMessage = { type: "scheme-update", title: `${updatedScheme.name} was updated`, message: updateMessage, sourceId: updatedScheme.id, createdAt, readAt: null };
    await User.updateMany({}, { $push: { inbox: { $each: [inboxMessage], $slice: -100 } } });
  }
  return res.json({ schemes: cleaned });
}
