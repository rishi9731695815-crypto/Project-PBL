import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";

export function createOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(challengeId, code) {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error("OTP_SECRET or JWT_SECRET must be configured.");
  return createHash("sha256").update(`${challengeId}:${code}:${secret}`).digest("hex");
}

export function matchesOtp(challengeId, code, expectedHash) {
  const actual = Buffer.from(hashOtp(challengeId, code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function deliverOtp({ destination, code, purpose }) {
  const subject = purpose === "signup" ? "Verify your JanSahay account" : "Your JanSahay sign-in code";
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    throw new Error("Email OTP is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM.");
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const configuredFrom = (SMTP_FROM.match(/<([^>]+)>/)?.[1] || SMTP_FROM).trim().toLowerCase();
  const authenticatedFrom = SMTP_USER.trim();
  const isGmail = /(^|\.)gmail\.com$/i.test(SMTP_HOST.trim());
  const from = isGmail && configuredFrom !== authenticatedFrom.toLowerCase()
    ? `JanSahay <${authenticatedFrom}>`
    : SMTP_FROM;
  if (from !== SMTP_FROM) console.warn("SMTP_FROM differs from SMTP_USER; using the authenticated Gmail account as the OTP sender.");
  const result = await transporter.sendMail({
    from,
    to: destination,
    subject,
    text: `Your JanSahay verification code is ${code}. It expires in 10 minutes.`,
  });
  const accepted = result.accepted?.some((address) => String(address).toLowerCase() === destination.toLowerCase());
  if (!accepted) throw new Error("The SMTP provider did not accept the OTP recipient.");
  console.info("OTP email accepted by SMTP provider.", { purpose, messageId: result.messageId });
}
