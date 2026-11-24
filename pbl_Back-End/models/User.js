import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true },
  dob: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  emailVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  photo: { type: String, default: "" },
  savedSchemes: { type: [String], default: [] },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  isAdmin: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  lastActiveAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
