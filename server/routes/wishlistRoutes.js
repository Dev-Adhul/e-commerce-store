import express from "express";
import { protect, customerOnly } from "../middleware/authMiddleware.js";
import { readWishlist, addWishlistItem, removeWishlistItem } from "../controllers/wishlistController.js";
const router = express.Router();
router.use(protect, customerOnly);
router.get("/", readWishlist);
router.post("/items", addWishlistItem);
router.delete("/items/:productId", removeWishlistItem);
export default router;
