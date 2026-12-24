import express from "express";
import { getStoreCategories, getStoreProducts, getStoreProduct, getFeaturedProducts } from "../controllers/storefrontController.js";
const router = express.Router();
router.get("/categories", getStoreCategories);
router.get("/products", getStoreProducts);
router.get("/products/featured", getFeaturedProducts);
router.get("/products/:productId", getStoreProduct);
export default router;
