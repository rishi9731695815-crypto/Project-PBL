import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ message: "Sign in to continue." });
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(claims.sub);
    if (!user) return res.status(401).json({ message: "This account is no longer available." });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Sign in again." });
  }
}
