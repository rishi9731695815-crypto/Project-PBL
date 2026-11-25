import { Router } from "express";
import { listInbox, markAllInboxRead, markInboxMessageRead } from "../controllers/inboxController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);
router.get("/", listInbox);
router.patch("/read-all", markAllInboxRead);
router.patch("/:id/read", markInboxMessageRead);

export default router;
