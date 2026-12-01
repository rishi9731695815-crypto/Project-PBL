import mongoose from "mongoose";

const schemeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 200 },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: "", maxlength: 5000 },
  summary: { type: String, default: "", maxlength: 5000 },
  eligibility: { type: String, default: "", maxlength: 5000 },
  benefit: { type: String, default: "", maxlength: 1000 },
  image: { type: String, default: "", maxlength: 2000 },
  documents: { type: [String], default: [] },
  procedure: { type: [String], default: [] },
  checklistNote: { type: String, default: "", maxlength: 3000 },
  link: { type: String, default: "", maxlength: 2000 },
  official: { type: String, default: "", maxlength: 2000 },
}, { timestamps: true, strict: false });

export default mongoose.model("Scheme", schemeSchema);
