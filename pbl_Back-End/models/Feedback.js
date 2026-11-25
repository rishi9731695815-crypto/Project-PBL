import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  userName: { type: String, default: "Guest", trim: true, maxlength: 100 },
  userEmail: { type: String, default: "", trim: true, maxlength: 254 },
  overallRating: { type: Number, required: true, min: 1, max: 5 },
  answers: {
    type: [{ questionId: { type: String, required: true }, answer: { type: String, required: true }, score: { type: Number, required: true, min: 1, max: 5 } }],
    required: true,
    validate: (items) => items.length === 6,
  },
  comment: { type: String, required: true, trim: true, minlength: 2, maxlength: 1500 },
  reply: {
    message: { type: String, trim: true, maxlength: 1500 },
    repliedById: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    repliedByName: { type: String, trim: true, maxlength: 100 },
    repliedAt: { type: Date },
  },
}, { timestamps: true });

export default mongoose.model("Feedback", feedbackSchema);
