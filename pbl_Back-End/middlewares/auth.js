import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function optionalAuth(req, _res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (token) {
      const claims = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(claims.sub);
      if (user && user.isSuspended !== true) req.user = user;
    }
  } catch {
    // Chat remains available as a guest when no valid session is present.
  }
  return next();
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ message: "Sign in to continue." });
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(claims.sub);
    if (!user) return res.status(401).json({ message: "This account is no longer available." });
    if (user.isSuspended === true) return res.status(403).json({ message: "This account is suspended. Contact an administrator for help." });
    req.user = user;
    if (!user.lastActiveAt || Date.now() - user.lastActiveAt.getTime() > 60 * 60 * 1000) {
      user.lastActiveAt = new Date();
      await user.save();
    }
    next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Sign in again." });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin" && req.user?.isAdmin !== true) return res.status(403).json({ message: "Administrator access is required." });
  next();
}
