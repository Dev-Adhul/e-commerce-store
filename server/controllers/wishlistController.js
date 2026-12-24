import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

export const readWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({ path: "items.productId", match: { isActive: true }, select: "name price images stock" });
    const items = (wishlist?.items || []).filter(i => i.productId).map(i => i.productId);
    return res.json({ success: true, items });
  } catch (error) {
    console.error("Read wishlist:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const addWishlistItem = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: "The request contains invalid or incomplete data." });
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "The requested resource was not found." });
    await Wishlist.findOneAndUpdate({ userId: req.user._id }, { $setOnInsert: { userId: req.user._id }, $addToSet: { items: { productId } } }, { upsert: true, new: true });
    return res.status(201).json({ message: "Product added to wishlist successfully." });
  } catch (error) {
    console.error("Add wishlist item:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const removeWishlistItem = async (req, res) => {
  try {
    const result = await Wishlist.updateOne({ userId: req.user._id }, { $pull: { items: { productId: req.params.productId } } });
    if (!result.matchedCount) return res.status(404).json({ message: "The requested resource was not found." });
    return res.json({ message: "Product removed from wishlist successfully." });
  } catch (error) {
    console.error("Remove wishlist item:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};
