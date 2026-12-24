import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Wishlist from "../models/Wishlist.js";

const bad = (res) => res.status(400).json({ message: "The request contains invalid or incomplete data." });
const getCart = (userId) => Cart.findOneAndUpdate({ userId }, { $setOnInsert: { userId, items: [] } }, { new: true, upsert: true });

export const readCart = async (req, res) => {
  try {
    const cart = await getCart(req.user._id);
    const products = await Product.find({ _id: { $in: cart.items.map(i => i.productId) }, isActive: true });
    const byId = new Map(products.map(p => [String(p._id), p]));
    const items = cart.items.flatMap(i => {
      const p = byId.get(String(i.productId));
      return p ? [{ productId: p._id, name: p.name, image: p.images?.[0] || "", price: p.price, stock: p.stock, quantity: i.quantity, lineTotal: p.price * i.quantity }] : [];
    });
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    return res.json({ success: true, cart: { items, subtotal, total: subtotal, totalItems: items.reduce((s, i) => s + i.quantity, 0) } });
  } catch (error) {
    console.error("Read cart:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const addCartItem = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(Number(quantity)) || Number(quantity) < 1) return bad(res);
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "The requested resource was not found." });
    if (product.stock < Number(quantity)) return bad(res);
    const cart = await getCart(req.user._id);
    const existing = cart.items.find(i => String(i.productId) === String(productId));
    const nextQuantity = (existing?.quantity || 0) + Number(quantity);
    if (nextQuantity > product.stock) return bad(res);
    if (existing) existing.quantity = nextQuantity;
    else cart.items.push({ productId, quantity: Number(quantity) });
    await cart.save();
    await Wishlist.updateOne({ userId: req.user._id }, { $pull: { items: { productId } } });
    return res.status(201).json({ message: "Item added to cart successfully.", totalItems: cart.items.reduce((s, i) => s + i.quantity, 0) });
  } catch (error) {
    console.error("Add cart item:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const quantity = Number(req.body.quantity);
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) return bad(res);
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "The requested resource was not found." });
    if (quantity > product.stock) return bad(res);
    const cart = await Cart.findOne({ userId: req.user._id });
    const item = cart?.items.find(i => String(i.productId) === productId);
    if (!item) return res.status(404).json({ message: "The requested resource was not found." });
    item.quantity = quantity;
    await cart.save();
    return res.json({ message: "Cart item quantity updated.", quantity });
  } catch (error) {
    console.error("Update cart item:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const removeCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart || !cart.items.some(i => String(i.productId) === req.params.productId)) return res.status(404).json({ message: "The requested resource was not found." });
    cart.items = cart.items.filter(i => String(i.productId) !== req.params.productId);
    await cart.save();
    return res.json({ message: "Item removed from cart successfully." });
  } catch (error) {
    console.error("Remove cart item:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};
