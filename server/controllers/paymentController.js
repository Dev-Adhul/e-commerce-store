import crypto from "crypto";
import Order from "../models/Order.js";

const authHeader = () => "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
const paymentError = (res) => res.status(400).json({ message: "The requested operation cannot be completed with the current cart or order state." });

const createRazorpayOrder = async (order) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error("RAZORPAY_NOT_CONFIGURED");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(order.totalAmount * 100), currency: "INR", receipt: String(order._id), notes: { voltNestOrderId: String(order._id) } })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.description || "Unable to create Razorpay order.");
  order.razorpayOrderId = data.id;
  await order.save();
  return { id: data.id, amount: data.amount, currency: data.currency, receipt: String(order._id), key: process.env.RAZORPAY_KEY_ID };
};

export const createPaymentOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.body.orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: "The requested order was not found." });
    if (order.paymentMethod !== "razorpay" || order.paymentStatus === "paid" || order.status === "cancelled") return paymentError(res);
    const result = await createRazorpayOrder(order);
    return res.status(201).json(result);
  } catch (error) {
    console.error("Create Razorpay order:", error);
    if (error.message === "RAZORPAY_NOT_CONFIGURED") return res.status(503).json({ message: "Razorpay is not configured. Add the Razorpay keys to the server environment." });
    return paymentError(res);
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    if (![razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId].every(v => typeof v === "string" && v.trim())) return res.status(400).json({ message: "The payment details are invalid or the payment signature could not be verified." });
    const order = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!order || order.razorpayOrderId !== razorpay_order_id || order.paymentMethod !== "razorpay") return res.status(400).json({ message: "The payment details are invalid or the payment signature could not be verified." });
    const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "").update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
    const a = Buffer.from(expected); const b = Buffer.from(razorpay_signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(400).json({ message: "The payment details are invalid or the payment signature could not be verified." });
    if (order.paymentStatus !== "paid") {
      order.paymentStatus = "paid";
      order.razorpayPaymentId = razorpay_payment_id;
      order.status = "confirmed";
      order.statusHistory.push({ status: "confirmed", note: "Razorpay payment verified" });
      await order.save();
    }
    return res.json({ message: "Payment verified successfully.", paymentStatus: "paid", orderId: String(order._id) });
  } catch (error) {
    console.error("Verify payment:", error);
    return res.status(400).json({ message: "The payment details are invalid or the payment signature could not be verified." });
  }
};

export const retryPayment = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: "The requested resource was not found." });
    if (order.paymentMethod !== "razorpay" || order.paymentStatus === "paid" || order.status === "cancelled") return paymentError(res);
    const result = await createRazorpayOrder(order);
    delete result.receipt;
    return res.json(result);
  } catch (error) {
    console.error("Retry payment:", error);
    if (error.message === "RAZORPAY_NOT_CONFIGURED") return res.status(503).json({ message: "Razorpay is not configured. Add the Razorpay keys to the server environment." });
    return paymentError(res);
  }
};
