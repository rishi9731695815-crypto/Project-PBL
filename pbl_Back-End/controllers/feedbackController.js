import Feedback from "../models/Feedback.js";
import User from "../models/User.js";

const questions = [
  { id: "find", label: "How easy was it to find a scheme that fits your needs?" },
  { id: "clarity", label: "How clear were the scheme descriptions and benefits?" },
  { id: "recommendations", label: "How relevant were the recommendations?" },
  { id: "navigation", label: "How easy was it to move around the website?" },
  { id: "assistant", label: "How helpful was the Scheme Guide chatbot?" },
  { id: "trust", label: "How useful were the official source links?" },
];
const allowedScores = new Map([["Very poor", 1], ["Poor", 2], ["Okay", 3], ["Good", 4], ["Excellent", 5]]);

export async function getMyFeedback(req, res) {
  if (!req.user) return res.json({ feedback: null });
  const feedback = await Feedback.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  return res.json({ feedback });
}

export async function submitFeedback(req, res) {
  const { overallRating, answers, comment } = req.body || {};
  if (!Number.isInteger(overallRating) || overallRating < 1 || overallRating > 5) {
    return res.status(400).json({ message: "Choose an overall rating from 1 to 5 stars." });
  }
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    return res.status(400).json({ message: "Please answer all six rating questions." });
  }
  const normalized = [];
  for (const question of questions) {
    const answer = answers.find((item) => item?.questionId === question.id);
    if (!answer || !allowedScores.has(answer.answer)) {
      return res.status(400).json({ message: "Please choose a valid option for each rating question." });
    }
    normalized.push({ questionId: question.id, answer: answer.answer, score: allowedScores.get(answer.answer) });
  }
  const cleanComment = typeof comment === "string" ? comment.trim() : "";
  if (cleanComment.length < 2 || cleanComment.length > 1500) {
    return res.status(400).json({ message: "Write feedback between 2 and 1,500 characters." });
  }
  const feedback = await Feedback.create({
    userId: req.user?._id || null,
    userName: req.user?.name || "Guest",
    userEmail: req.user?.email || "",
    overallRating,
    answers: normalized,
    comment: cleanComment,
  });
  return res.status(201).json({ message: "Thanks for sharing your feedback.", feedbackId: feedback._id });
}

export async function getFeedbackAnalytics(_req, res) {
  const [total, ratings, averages, feedback] = await Promise.all([
    Feedback.countDocuments(),
    Feedback.aggregate([{ $group: { _id: "$overallRating", count: { $sum: 1 } } }]),
    Feedback.aggregate([{ $unwind: "$answers" }, { $group: { _id: "$answers.questionId", average: { $avg: "$answers.score" }, responses: { $sum: 1 } } }]),
    Feedback.find().sort({ createdAt: -1 }).limit(300).lean(),
  ]);
  const ratingCounts = new Map(ratings.map((item) => [item._id, item.count]));
  const averageById = new Map(averages.map((item) => [item._id, { average: Number(item.average.toFixed(2)), responses: item.responses }]));
  return res.json({
    total,
    averageOverall: total ? Number((await Feedback.aggregate([{ $group: { _id: null, average: { $avg: "$overallRating" } } }]))[0].average.toFixed(2)) : 0,
    ratings: [1, 2, 3, 4, 5].map((rating) => ({ rating, count: ratingCounts.get(rating) || 0 })),
    questionAverages: questions.map((question) => ({ ...question, ...(averageById.get(question.id) || { average: 0, responses: 0 }) })),
    feedback: feedback.map((item) => ({ ...item, id: String(item._id), _id: undefined })),
  });
}

export async function replyToFeedback(req, res) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: "Invalid feedback id." });
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (message.length < 2 || message.length > 1500) return res.status(400).json({ message: "Write a reply between 2 and 1,500 characters." });
  const feedback = await Feedback.findById(req.params.id);
  if (!feedback) return res.status(404).json({ message: "Feedback response not found." });
  const repliedAt = new Date();
  feedback.reply = { message, repliedById: req.user._id, repliedByName: req.user.name, repliedAt };
  await feedback.save();
  if (feedback.userId) {
    await User.updateOne({ _id: feedback.userId }, {
      $push: { inbox: { $each: [{ type: "feedback-reply", title: "A reply to your feedback", message, sourceId: String(feedback._id), createdAt: repliedAt, readAt: null }], $slice: -100 } },
    });
  }
  return res.json({ message: "Reply sent.", reply: feedback.reply });
}
