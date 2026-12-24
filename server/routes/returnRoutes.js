
import express from "express";

import {
  getAdminReturns,
  updateReturnRequest
} from "../controllers/returnController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getAdminReturns);
router.patch("/:returnId", updateReturnRequest);

export default router;
