import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getSiteSettings, listSchemes, listTrendingSchemes, listUsers, replaceSchemes, trackSchemeApplication, updateSiteSettings, updateUser } from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import { getUserDashboard } from "../controllers/dashboardController.js";

const router = Router();
const applicationClickLimit = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });
router.get("/schemes", listSchemes);
router.get("/settings/site", getSiteSettings);
router.get("/dashboard", requireAuth, getUserDashboard);
router.post("/schemes/:id/application-click", applicationClickLimit, trackSchemeApplication);
router.put("/schemes", requireAuth, requireAdmin, replaceSchemes);
router.put("/settings/site", requireAuth, requireAdmin, updateSiteSettings);
router.get("/users", requireAuth, requireAdmin, listUsers);
router.patch("/users/:id", requireAuth, requireAdmin, updateUser);
router.get("/analytics/trending-schemes", requireAuth, requireAdmin, listTrendingSchemes);

export default router;
