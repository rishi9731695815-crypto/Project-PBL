import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, default: "", trim: true },
  dob: { type: String, default: "" },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, default: undefined, select: false },
  googleSub: { type: String, default: undefined, unique: true, sparse: true },
  emailVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  photo: { type: String, default: "" },
  savedSchemes: { type: [String], default: [] },
  preferredCategories: { type: [String], default: [] },
  inbox: {
    type: [{
      type: { type: String, enum: ["feedback-reply", "scheme-added", "scheme-update", "scheme-removed"], required: true },
      title: { type: String, required: true, trim: true, maxlength: 180 },
      message: { type: String, required: true, trim: true, maxlength: 2000 },
      sourceId: { type: String, default: "", maxlength: 120 },
      readAt: { type: Date, default: null },
      createdAt: { type: Date, default: Date.now },
    }],
    default: [],
  },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  isAdmin: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  lastActiveAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
