import { Router } from "express";
import { listSchemes, listUsers, replaceSchemes } from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = Router();
router.get("/schemes", listSchemes);
router.put("/schemes", requireAuth, requireAdmin, replaceSchemes);
router.get("/users", requireAuth, requireAdmin, listUsers);

export default router;
