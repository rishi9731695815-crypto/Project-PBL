import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import OtpChallenge from "../models/OtpChallenge.js";
import User from "../models/User.js";
import { createOtp, deliverOtp, hashOtp, matchesOtp } from "../utils/otp.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+[1-9]\d{7,14}$/;
const publicUser = (user) => ({
  id: String(user._id), name: user.name, phone: user.phone, dob: user.dob,
  email: user.email, photo: user.photo || "", role: user.role || "user", isAdmin: user.role === "admin" || user.isAdmin === true,
  lastActiveAt: user.lastActiveAt || null,
});
const signToken = (user) => jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const sendError = (res, status, message) => res.status(status).json({ message });

async function createChallenge({ purpose, destination, signupData, userId }) {
  const challengeId = randomUUID();
  const code = createOtp();
  const challenge = new OtpChallenge({
    _id: challengeId,
    purpose,
    channel: "email",
    destination,
    codeHash: hashOtp(challengeId, code),
    lastSentAt: new Date(),
    signupData,
    userId,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  await challenge.save();
  try {
    await deliverOtp({ destination, code, purpose });
  } catch (error) {
    await OtpChallenge.deleteOne({ _id: challengeId });
    throw error;
  }
  const masked = destination.replace(/^(.{2}).*(@.*)$/, "$1•••$2");
  return { challengeId, destination: masked, channel: "email", resendAt: new Date(Date.now() + 2 * 60 * 1000).toISOString(), resendsRemaining: 3 };
}

export async function requestSignupOtp(req, res) {
  try {
    const { name, phone, dob, email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedPhone = String(phone || "").trim().replace(/[\s()-]/g, "");
    const normalizedName = String(name || "").trim();
    if (!normalizedName) return sendError(res, 400, "Enter your full name.");
    if (!emailPattern.test(normalizedEmail)) return sendError(res, 400, "Enter a valid email address.");
    if (!phonePattern.test(normalizedPhone)) return sendError(res, 400, "Enter your phone in international format, including + and the country code (for example, +919876543210).");
    const dobDate = new Date(`${dob || ""}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dob || "")) || Number.isNaN(dobDate.valueOf()) || dobDate.toISOString().slice(0, 10) !== dob || dobDate > new Date(new Date().toISOString().slice(0, 10))) {
      return sendError(res, 400, "Enter a valid date of birth that is not in the future.");
    }
    if (typeof password !== "string" || password.length < 8) return sendError(res, 400, "Password must contain at least 8 characters.");
    if (await User.exists({ email: normalizedEmail })) return sendError(res, 409, "An account with this email already exists.");
    const signupData = {
      name: normalizedName, phone: normalizedPhone, dob,
      email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12),
    };
    const result = await createChallenge({ purpose: "signup", destination: normalizedEmail, signupData });
    return res.status(202).json({ message: "Verification code sent.", ...result });
  } catch (error) {
    console.error("Signup OTP request failed:", error.message);
    return sendError(res, error.message.includes("not configured") ? 503 : 502, error.message.includes("not configured") ? error.message : "Could not send a verification code. Check the delivery settings and try again.");
  }
}

export async function requestLoginOtp(req, res) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!emailPattern.test(normalizedEmail) || typeof password !== "string") {
      return sendError(res, 400, "Enter a valid email and password.");
    }
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return sendError(res, 401, "Email or password is incorrect.");
    if (user.isSuspended === true) return sendError(res, 403, "This account is suspended. Contact an administrator for help.");
    if (!user.emailVerified) return sendError(res, 400, "Verify your email during sign-up before signing in.");
    const result = await createChallenge({
      purpose: "login",
      destination: user.email,
      userId: user._id,
    });
    return res.status(202).json({ message: "Verification code sent.", ...result });
  } catch (error) {
    console.error("Login OTP request failed:", error.message);
    return sendError(res, error.message.includes("not configured") ? 503 : 502, error.message.includes("not configured") ? error.message : "Could not send a verification code. Check the delivery settings and try again.");
  }
}

async function verifyChallenge(req, res, purpose) {
  const { challengeId, code } = req.body;
  if (!challengeId || !/^\d{6}$/.test(String(code || ""))) return sendError(res, 400, "Enter the six-digit verification code.");
  const challenge = await OtpChallenge.findOne({ _id: challengeId, purpose }).select("+codeHash +signupData");
  if (!challenge || challenge.expiresAt <= new Date()) return sendError(res, 400, "This code has expired. Request a new one.");
  if (challenge.channel !== "email") {
    await challenge.deleteOne();
    return sendError(res, 400, "This phone verification request is no longer supported. Request a new email code.");
  }
  if (challenge.attempts >= 5) {
    await challenge.deleteOne();
    return sendError(res, 429, "Too many incorrect attempts. Request a new code.");
  }
  if (!matchesOtp(challengeId, String(code), challenge.codeHash)) {
    challenge.attempts += 1;
    await challenge.save();
    return sendError(res, 400, "That verification code is incorrect.");
  }

  let user;
  if (purpose === "signup") {
    if (await User.exists({ email: challenge.signupData.email })) {
      await challenge.deleteOne();
      return sendError(res, 409, "An account with this email already exists.");
    }
    user = await User.create({
      ...challenge.signupData,
      emailVerified: true,
      phoneVerified: false,
    });
  } else {
    user = await User.findById(challenge.userId);
    if (!user) return sendError(res, 404, "Account not found.");
    if (user.isSuspended === true) {
      await challenge.deleteOne();
      return sendError(res, 403, "This account is suspended. Contact an administrator for help.");
    }
    user.lastActiveAt = new Date();
    await user.save();
  }
  await challenge.deleteOne();
  return res.json({ token: signToken(user), user: publicUser(user) });
}

export async function verifySignupOtp(req, res) {
  try { return await verifyChallenge(req, res, "signup"); }
  catch (error) {
    console.error("Signup verification failed:", error.message);
    if (error.code === 11000) return sendError(res, 409, "An account with this email already exists.");
    return sendError(res, 500, "Could not verify the account. Try again.");
  }
}

export async function verifyLoginOtp(req, res) {
  try { return await verifyChallenge(req, res, "login"); }
  catch (error) {
    console.error("Login verification failed:", error.message);
    return sendError(res, 500, "Could not verify the sign-in code. Try again.");
  }
}

export async function resendOtp(req, res) {
  const { challengeId } = req.body;
  if (!challengeId) return sendError(res, 400, "The verification request is missing. Start again to request a new code.");
  try {
    const challenge = await OtpChallenge.findById(challengeId).select("+codeHash");
    const now = new Date();
    if (!challenge || challenge.expiresAt <= now) return sendError(res, 400, "This verification request has expired. Start again to request a new code.");

    const lastSentAt = challenge.lastSentAt || challenge.createdAt;
    const resendAt = new Date(lastSentAt.getTime() + 2 * 60 * 1000);
    if (now < resendAt) {
      const retryAfterSeconds = Math.ceil((resendAt.getTime() - now.getTime()) / 1000);
      return res.status(429).json({ message: "Please wait two minutes before requesting another code.", retryAfterSeconds });
    }
    if ((challenge.resendCount || 0) >= 3) return sendError(res, 429, "You have used all three resend attempts. Start again to request a new code.");

    const code = createOtp();
    try {
      if (challenge.channel !== "email") {
        await challenge.deleteOne();
        return sendError(res, 400, "This phone verification request is no longer supported. Request a new email code.");
      }
      await deliverOtp({ destination: challenge.destination, code, purpose: challenge.purpose });
    } catch (error) {
      console.error("OTP resend failed:", error.message);
      return sendError(res, error.message.includes("not configured") ? 503 : 502, error.message.includes("not configured") ? error.message : "Could not resend the verification code. Try again later.");
    }

    challenge.codeHash = hashOtp(challengeId, code);
    challenge.attempts = 0;
    challenge.resendCount = (challenge.resendCount || 0) + 1;
    challenge.lastSentAt = now;
    challenge.expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    await challenge.save();
    const masked = challenge.destination.replace(/^(.{2}).*(@.*)$/, "$1•••$2");
    return res.json({ message: "A new verification code was sent.", challengeId, destination: masked, channel: "email", resendAt: new Date(now.getTime() + 2 * 60 * 1000).toISOString(), resendsRemaining: 3 - challenge.resendCount });
  } catch (error) {
    console.error("OTP resend request failed:", error.message);
    return sendError(res, 500, "Could not resend the verification code. Try again.");
  }
}

export function getCurrentUser(req, res) {
  return res.json({ user: publicUser(req.user) });
}

export async function updateCurrentUser(req, res) {
  const allowed = {};
  if (typeof req.body.name === "string") allowed.name = req.body.name.trim().slice(0, 100);
  if (typeof req.body.dob === "string") allowed.dob = req.body.dob;
  if (typeof req.body.photo === "string" && req.body.photo.length <= 2_000_000) allowed.photo = req.body.photo;
  const user = await User.findByIdAndUpdate(req.user._id, { $set: allowed }, { new: true, runValidators: true });
  return res.json({ user: publicUser(user) });
}

export function getSavedSchemes(req, res) {
  return res.json({ savedSchemes: req.user.savedSchemes || [] });
}

export async function updateSavedSchemes(req, res) {
  const { savedSchemes } = req.body || {};
  if (!Array.isArray(savedSchemes) || savedSchemes.length > 500 || savedSchemes.some((id) => typeof id !== "string" || !id.trim() || id.length > 120)) {
    return sendError(res, 400, "Saved schemes must be a list of valid scheme IDs.");
  }
  const uniqueIds = [...new Set(savedSchemes.map((id) => id.trim()))];
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { savedSchemes: uniqueIds } }, { new: true, runValidators: true });
  return res.json({ savedSchemes: user.savedSchemes || [] });
}
