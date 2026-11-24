import mongoose from "mongoose";

const schemeApplicationSchema = new mongoose.Schema({
  schemeId: { type: String, required: true, trim: true, maxlength: 120, index: true },
  schemeName: { type: String, required: true, trim: true, maxlength: 200 },
}, { timestamps: { createdAt: true, updatedAt: false } });

schemeApplicationSchema.index({ createdAt: -1 });

export default mongoose.model("SchemeApplication", schemeApplicationSchema);
