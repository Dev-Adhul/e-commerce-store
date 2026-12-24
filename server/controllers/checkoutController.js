import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { deductOrderStock } from "../utils/orderInventory.js";

const SHIPPING = 50;
const TAX_RATE = 0;
const invalidState = (res) => res.status(400).json({ message: "The requested operation cannot be completed with the current cart or order state." });

const buildCheckout = async (userId) => {
  const cart = await Cart.findOne({ userId });
  if (!cart?.items?.length) throw new Error("EMPTY_CART");
  const products = await Product.find({ _id: { $in: cart.items.map(i => i.productId) }, isActive: true });
  const byId = new Map(products.map(p => [String(p._id), p]));
  const items = [];
  for (const cartItem of cart.items) {
    const p = byId.get(String(cartItem.productId));
    if (!p || p.stock < cartItem.quantity) throw new Error("INVALID_STOCK");
    items.push({ productId: p._id, name: p.name, image: p.images?.[0] || "", sku: p.sku || "", quantity: cartItem.quantity, price: p.price });
  }
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = SHIPPING;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { cart, items, subtotal, shipping, tax, total: subtotal + shipping + tax };
};

export const getCheckoutSummary = async (req, res) => {
  try {
    const data = await buildCheckout(req.user._id);
    return res.json({ subtotal: data.subtotal, shipping: data.shipping, tax: data.tax, total: data.total });
  } catch (error) {
    if (["EMPTY_CART", "INVALID_STOCK"].includes(error.message)) return invalidState(res);
    console.error("Checkout summary:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const placeOrder = async (req, res) => {
  try {
    const { addressId, paymentMethod } = req.body;
    if (!mongoose.isValidObjectId(addressId) || !["cod", "razorpay"].includes(String(paymentMethod).toLowerCase())) return invalidState(res);
    const address = req.user.addresses.id(addressId);
    if (!address) return res.status(404).json({ message: "The requested resource was not found." });
    const data = await buildCheckout(req.user._id);
    const order = await Order.create({
      userId: req.user._id, items: data.items, subtotal: data.subtotal,
      shippingFee: data.shipping, tax: data.tax, totalAmount: data.total, total: data.total,
      paymentMethod: String(paymentMethod).toLowerCase(), paymentStatus: "pending",
      status: "pending", shippingAddress: address.toObject(),
      statusHistory: [{ status: "pending", note: "Order placed" }],
      invoiceNumber: `VN-${Date.now()}`
    });
    try {
      await deductOrderStock(order, req.user._id);
    } catch (stockError) {
      await Order.findByIdAndDelete(order._id);
      return invalidState(res);
    }
    if (order.paymentMethod === "cod") {
      order.status = "confirmed";
      order.statusHistory.push({ status: "confirmed", note: "Cash on delivery order confirmed" });
      await order.save();
    }
    await Cart.updateOne({ userId: req.user._id }, { $set: { items: [] } });
    return res.status(201).json({ message: "Order created successfully.", order: { _id: order._id, total: order.total, status: order.status, paymentStatus: order.paymentStatus } });
  } catch (error) {
    if (["EMPTY_CART", "INVALID_STOCK"].includes(error.message)) return invalidState(res);
    console.error("Place order:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};
