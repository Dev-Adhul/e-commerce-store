import express from "express";
import { protect, customerOnly } from "../middleware/authMiddleware.js";
import { createPaymentOrder, verifyPayment, retryPayment } from "../controllers/paymentController.js";
const router = express.Router();
router.use(protect, customerOnly);
router.post("/razorpay/order", createPaymentOrder);
router.post("/razorpay/verify", verifyPayment);
router.post("/razorpay/retry/:orderId", retryPayment);
export default router;
