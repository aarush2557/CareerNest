import { Router } from "express";
import {
  currentUser,
  login,
  logout,
  register,
  updateProfile,
  uploadAvatar,
  removeAvatar,
  uploadResumeProfile,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadProfilePicture, uploadResume } from "../middleware/uploadMiddleware.js";
const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, currentUser);
router.patch("/profile", protect, updateProfile);
router.post("/profile/resume", protect, uploadResume, uploadResumeProfile);
router.post("/profile/avatar", protect, uploadProfilePicture, uploadAvatar);
router.delete("/profile/avatar", protect, removeAvatar);
export default router;
