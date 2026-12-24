
import express from "express";

import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "../controllers/categoryController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getAdminCategories);
router.post("/", createCategory);
router.put("/:categoryId", updateCategory);
router.delete("/:categoryId", deleteCategory);

export default router;
