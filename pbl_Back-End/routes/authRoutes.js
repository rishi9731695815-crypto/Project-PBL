import { Router } from "express";
import { getCurrentUser, getSavedSchemes, requestLoginOtp, requestSignupOtp, resendOtp, signInWithGoogle, updateCurrentUser, updateSavedSchemes, verifyLoginOtp, verifySignupOtp } from "../controllers/authController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.post("/signup/request-otp", requestSignupOtp);
router.post("/signup/verify", verifySignupOtp);
router.post("/login/request-otp", requestLoginOtp);
router.post("/login/verify", verifyLoginOtp);
router.post("/google", signInWithGoogle);
router.post("/otp/resend", resendOtp);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/me", requireAuth, updateCurrentUser);
router.get("/saved-schemes", requireAuth, getSavedSchemes);
router.put("/saved-schemes", requireAuth, updateSavedSchemes);

export default router;
