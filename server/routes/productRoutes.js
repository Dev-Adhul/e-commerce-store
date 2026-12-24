
import express from "express";
import { uploadProductImages } from "../controllers/uploadController.js";
import upload from "../middleware/uploadMiddleware.js";

import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from "../controllers/productController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);
router.post(
  "/upload-images",
  upload.array("images", 5),
  uploadProductImages
);

router.get("/", getAdminProducts);
router.post("/", createProduct);
router.put("/:productId", updateProduct);
router.delete("/:productId", deleteProduct);

export default router;
