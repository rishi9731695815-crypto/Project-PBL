import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getFeedbackAnalytics, getMyFeedback, replyToFeedback, submitFeedback } from "../controllers/feedbackController.js";
import { optionalAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();
const submitLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: "draft-8", legacyHeaders: false });
router.get("/mine", optionalAuth, getMyFeedback);
router.post("/", submitLimit, optionalAuth, submitFeedback);
router.patch("/admin/:id/reply", optionalAuth, requireAdmin, replyToFeedback);
router.get("/admin", optionalAuth, requireAdmin, getFeedbackAnalytics);

export default router;
