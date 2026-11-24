import { Router } from "express";
import { listSchemes, listUsers, replaceSchemes, updateUser } from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = Router();
router.get("/schemes", listSchemes);
router.put("/schemes", requireAuth, requireAdmin, replaceSchemes);
router.get("/users", requireAuth, requireAdmin, listUsers);
router.patch("/users/:id", requireAuth, requireAdmin, updateUser);

export default router;
