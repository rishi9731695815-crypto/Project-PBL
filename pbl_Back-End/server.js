import "dotenv/config";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./configs/db.js";
import authRoutes from "./routes/authRoutes.js";
import schemeRoutes from "./routes/schemeRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import inboxRoutes from "./routes/inboxRoutes.js";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required in pbl_Back-End/.env.");

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGINS || "http://localhost:5173").split(",").map((origin) => origin.trim());
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)), credentials: true }));
app.use(express.json({ limit: "3mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", database: "connected" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false }), authRoutes);
app.use("/api", schemeRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/inbox", inboxRoutes);
app.use((error, _req, res, _next) => {
  console.error("Unhandled API error:", error.message);
  res.status(error.status || 500).json({ message: "The server could not complete this request." });
});

const port = Number(process.env.PORT || 5000);
try {
  await connectDatabase();
  app.listen(port, () => console.log(`JanSahay API listening on port ${port}`));
} catch (error) {
  console.error("API startup failed:", error.message);
  process.exit(1);
}
