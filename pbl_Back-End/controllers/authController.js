import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createPublicKey, randomUUID } from "node:crypto";
import OtpChallenge from "../models/OtpChallenge.js";
import User from "../models/User.js";
import { createOtp, deliverOtp, hashOtp, matchesOtp } from "../utils/otp.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+[1-9]\d{7,14}$/;
let googleKeysCache = { keys: [], expiresAt: 0 };
const publicUser = (user) => ({
  id: String(user._id), name: user.name, phone: user.phone, dob: user.dob,
  email: user.email, photo: user.photo || "", role: user.role || "user", isAdmin: user.role === "admin" || user.isAdmin === true,
  lastActiveAt: user.lastActiveAt || null, preferredCategories: user.preferredCategories || [],
});
const signToken = (user) => jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const sendError = (res, status, message) => res.status(status).json({ message });

function otpDeliveryFailure(error) {
  const code = String(error.code || "").toUpperCase();
  const responseCode = Number(error.responseCode || error.statusCode || 0);
  if (error.message?.includes("not configured")) {
    return { status: 503, message: "Email delivery is not configured. Check SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM in the backend .env file." };
  }
  if (responseCode === 550 || code === "EENVELOPE") {
    return { status: 422, message: "The mail provider rejected this recipient address. Check its spelling and make sure the mailbox exists." };
  }
  if (code === "EAUTH" || responseCode === 535) {
    return { status: 503, message: "The mail provider rejected the SMTP login. Check SMTP_USER and SMTP_PASS in the backend .env file." };
  }
  if (["ECONNECTION", "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EDNS", "ESOCKET"].includes(code)) {
    return { status: 503, message: "The backend could not connect to the mail provider. Check SMTP_HOST, SMTP_PORT, and network access." };
  }
  return { status: 502, message: "Could not send a verification code. Check the backend mail log for the SMTP error." };
}

function sendOtpFailure(res, error, operation) {
  console.error(`${operation} failed:`, { code: error.code, responseCode: error.responseCode, command: error.command, message: error.message });
  const failure = otpDeliveryFailure(error);
  return sendError(res, failure.status, failure.message);
}

async function verifyGoogleCredential(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const error = new Error("Google sign-in is not configured. Add GOOGLE_CLIENT_ID to the backend .env file.");
    error.status = 503;
    throw error;
  }
  if (typeof idToken !== "string" || idToken.length > 10_000) {
    const error = new Error("Google did not return a valid sign-in credential.");
    error.status = 400;
    throw error;
  }

  const decoded = jwt.decode(idToken, { complete: true });
  const keyId = decoded?.header?.kid;
  if (decoded?.header?.alg !== "RS256" || !keyId) {
    const error = new Error("Google sign-in credential is invalid.");
    error.status = 401;
    throw error;
  }
  if (Date.now() >= googleKeysCache.expiresAt || !googleKeysCache.keys.length) {
    const response = await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Could not verify Google's sign-in keys.");
    const payload = await response.json();
    const maxAge = Number(response.headers.get("cache-control")?.match(/max-age=(\d+)/i)?.[1] || 3600);
    googleKeysCache = { keys: payload.keys || [], expiresAt: Date.now() + maxAge * 1000 };
  }
  let jwk = googleKeysCache.keys.find((key) => key.kid === keyId && key.kty === "RSA");
  if (!jwk) {
    googleKeysCache.expiresAt = 0;
    const response = await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Could not refresh Google's sign-in keys.");
    const payload = await response.json();
    googleKeysCache = { keys: payload.keys || [], expiresAt: Date.now() + 3600_000 };
    jwk = googleKeysCache.keys.find((key) => key.kid === keyId && key.kty === "RSA");
  }
  if (!jwk) {
    const error = new Error("Google sign-in credential has expired. Please try again.");
    error.status = 401;
    throw error;
  }
  return jwt.verify(idToken, createPublicKey({ key: jwk, format: "jwk" }), {
    algorithms: ["RS256"],
    audience: clientId,
    issuer: ["accounts.google.com", "https://accounts.google.com"],
  });
}

export async function signInWithGoogle(req, res) {
  try {
    const claims = await verifyGoogleCredential(req.body?.credential);
    const email = String(claims.email || "").trim().toLowerCase();
    const googleSub = String(claims.sub || "");
    const name = String(claims.name || claims.given_name || "").trim().slice(0, 100);
    if (!claims.email_verified || !emailPattern.test(email) || !googleSub || !name) {
      return sendError(res, 401, "Google did not provide a verified account. Try another Google account.");
    }

    let user = await User.findOne({ $or: [{ googleSub }, { email }] });
    if (user?.isSuspended === true) return sendError(res, 403, "This account is suspended. Contact an administrator for help.");
    if (!user) {
      user = await User.create({ name, email, googleSub, photo: String(claims.picture || "").slice(0, 2000), emailVerified: true, lastActiveAt: new Date() });
    } else {
      user.googleSub = googleSub;
      user.emailVerified = true;
      user.lastActiveAt = new Date();
      if (!user.photo && claims.picture) user.photo = String(claims.picture).slice(0, 2000);
      await user.save();
    }
    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "This Google account is already linked to another JanSahay account.");
    console.error("Google sign-in failed:", error.message);
    if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) {
      return sendError(res, 401, "Google sign-in expired or could not be verified. Please try again.");
    }
    return sendError(res, error.status || 502, error.status ? error.message : "Could not verify your Google account. Please try again.");
  }
}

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
    const preferredCategories = Array.isArray(req.body.preferredCategories)
      ? [...new Set(req.body.preferredCategories.filter((item) => typeof item === "string").map((item) => item.trim()).filter((item) => item && item.length <= 100))].slice(0, 20)
      : [];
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
      name: normalizedName, phone: normalizedPhone, dob, preferredCategories,
      email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12),
    };
    const result = await createChallenge({ purpose: "signup", destination: normalizedEmail, signupData });
    return res.status(202).json({ message: "Verification code sent.", ...result });
  } catch (error) {
    return sendOtpFailure(res, error, "Signup OTP request");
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
    return sendOtpFailure(res, error, "Login OTP request");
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
      return sendOtpFailure(res, error, "OTP resend");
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
  if (typeof req.body.phone === "string") {
    const phone = req.body.phone.trim();
    if (phone && !phonePattern.test(phone)) return sendError(res, 400, "Enter a valid phone number with country code, such as +919876543210.");
    allowed.phone = phone;
  }
  if (typeof req.body.photo === "string" && req.body.photo.length <= 2_000_000) allowed.photo = req.body.photo;
  if (Array.isArray(req.body.preferredCategories) && req.body.preferredCategories.length <= 20 && req.body.preferredCategories.every((item) => typeof item === "string" && item.trim() && item.length <= 100)) {
    allowed.preferredCategories = [...new Set(req.body.preferredCategories.map((item) => item.trim()))];
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: allowed }, { returnDocument: "after", runValidators: true });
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
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { savedSchemes: uniqueIds } }, { returnDocument: "after", runValidators: true });
  return res.json({ savedSchemes: user.savedSchemes || [] });
}
