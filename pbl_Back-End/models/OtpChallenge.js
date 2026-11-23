import mongoose from "mongoose";

const otpChallengeSchema = new mongoose.Schema({
  _id: { type: String },
  _id: { type: String },
  purpose: { type: String, enum: ["signup", "login"], required: true },
  channel: { type: String, enum: ["email", "phone"], required: true },
  destination: { type: String, required: true },
  codeHash: { type: String, required: true, select: false },
  signupData: { type: mongoose.Schema.Types.Mixed, select: false },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  attempts: { type: Number, default: 0 },
  resendCount: { type: Number, default: 0 },
  lastSentAt: { type: Date },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });

export default mongoose.model("OtpChallenge", otpChallengeSchema);
