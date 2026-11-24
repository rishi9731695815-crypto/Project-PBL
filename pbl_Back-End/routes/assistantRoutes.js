import { Router } from "express";
import rateLimit from "express-rate-limit";
import { chatWithAssistant } from "../controllers/assistantController.js";
import { optionalAuth } from "../middlewares/auth.js";

const router = Router();
router.post("/chat", rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false }), optionalAuth, chatWithAssistant);

export default router;
