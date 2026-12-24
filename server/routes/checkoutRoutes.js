import express from "express";
import { protect, customerOnly } from "../middleware/authMiddleware.js";
import { getCheckoutSummary, placeOrder } from "../controllers/checkoutController.js";
const router = express.Router();
router.use(protect, customerOnly);
router.get("/summary", getCheckoutSummary);
router.post("/orders", placeOrder);
export default router;
