import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema({
  _id: { type: String, default: "global" },
  heroImage: { type: String, default: "", maxlength: 2000 },
}, { timestamps: true });

export default mongoose.model("SiteSettings", siteSettingsSchema);
