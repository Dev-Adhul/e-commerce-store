
import express from "express";
import rateLimit from "express-rate-limit";
import upload from "../middleware/uploadMiddleware.js";

import {
  register,
  verifyOtp,
  resendOtp,
  login,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
  requestEmailChange,
  verifyEmailChange,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getAllUsers,
  toggleUserBlock,
  uploadProfileImage,
} from "../controllers/userController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again later."
  }
});

// Public authentication routes
router.post("/register", authLimiter, register);
router.post("/verify-otp", authLimiter, verifyOtp);
router.post("/resend-otp", authLimiter, resendOtp);
router.post("/login", authLimiter, login);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPassword);

// Protected customer routes
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);

router.post("/change-email", protect, authLimiter, requestEmailChange);
router.post("/verify-email-change", protect, authLimiter, verifyEmailChange);
router.post(
  "/profile/image",
  protect,
  upload.single("image"),
  uploadProfileImage
);

// Address routes
router.post("/addresses", protect, addAddress);
router.put("/addresses/:addressId", protect, updateAddress);
router.delete("/addresses/:addressId", protect, deleteAddress);
router.patch("/addresses/:addressId/default", protect, setDefaultAddress);

// Admin routes
router.get("/admin/users", protect, adminOnly, getAllUsers);
router.patch(
  "/admin/users/:userId/toggle-block",
  protect,
  adminOnly,
  toggleUserBlock
);

export default router;
