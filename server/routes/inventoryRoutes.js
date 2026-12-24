
import express from "express";
import {
  getInventory,
  getInventoryMovements,
  createInventoryAdjustment
} from "../controllers/inventoryController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getInventory);
router.get("/movements", getInventoryMovements);
router.post("/adjustments", createInventoryAdjustment);

export default router;
