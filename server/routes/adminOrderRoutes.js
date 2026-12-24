
import express from "express";

import {
  getAdminOrders,
  getAdminOrderDetails,
  updateOrderStatus
} from "../controllers/adminOrderController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getAdminOrders);
router.get("/:orderId", getAdminOrderDetails);
router.patch("/:orderId/status", updateOrderStatus);

export default router;
