import mongoose from "mongoose";
import Order from "../models/Order.js";
import Return from "../models/Return.js";
import { restoreOrderStock } from "../utils/orderInventory.js";

const missing = (res) => res.status(404).json({ message: "The requested order was not found." });
const invalidState = (res) => res.status(400).json({ message: "The requested operation cannot be completed with the current cart or order state." });

export const getMyOrders = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const filter = { userId: req.user._id };
    const [orders, total] = await Promise.all([
      Order.find(filter).select("total totalAmount status paymentStatus createdAt paymentMethod").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Order.countDocuments(filter)
    ]);
    return res.json({ orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Get my orders:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const getMyOrderDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) return missing(res);
    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return missing(res);
    return res.json({ success: true, order });
  } catch (error) {
    console.error("Get order details:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

export const cancelMyOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return missing(res);
    if (!["pending", "confirmed", "processing"].includes(order.status)) return invalidState(res);
    if (order.paymentStatus === "paid") {
      if (!order.razorpayPaymentId || !process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return invalidState(res);
      const auth = "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
      const refundResponse = await fetch(`https://api.razorpay.com/v1/payments/${order.razorpayPaymentId}/refund`, { method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify({ amount: Math.round(order.totalAmount * 100) }) });
      if (!refundResponse.ok) return invalidState(res);
      order.paymentStatus = "refunded";
    }
    await restoreOrderStock(order, req.user._id, "Customer cancellation");
    order.status = "cancelled";
    order.cancellationReason = "Cancelled by customer";
    order.statusHistory.push({ status: "cancelled", note: order.cancellationReason });
    await order.save();
    return res.json({ success: true, message: "Order cancelled successfully.", order: { _id: order._id, status: "Cancelled", cancelledAt: new Date() } });
  } catch (error) {
    console.error("Cancel order:", error);
    return invalidState(res);
  }
};

export const requestReturn = async (req, res) => {
  try {
    const { reason, description = "" } = req.body;
    if (typeof reason !== "string" || !reason.trim()) return res.status(400).json({ message: "The request contains invalid or incomplete data." });
    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: "The requested return request was not found." });
    if (order.status !== "delivered" || order.paymentStatus !== "paid") return invalidState(res);
    const existing = await Return.findOne({ orderId: order._id, userId: req.user._id, status: { $in: ["pending", "approved"] } });
    if (existing) return invalidState(res);
    const returnRequest = await Return.create({ orderId: order._id, userId: req.user._id, reason: reason.trim(), description: String(description).trim(), status: "pending" });
    return res.status(201).json({ message: "Return request submitted successfully.", returnRequest: { _id: returnRequest._id, status: returnRequest.status } });
  } catch (error) {
    console.error("Request return:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};

const pdfEscape = (value) => String(value ?? "").replace(/[^\x20-\x7E]/g, "?").replace(/([\\()])/g, "\\$1");
const createInvoicePdf = (order) => {
  const lines = [
    "VoltNest - TAX INVOICE", `Invoice: ${order.invoiceNumber || order._id}`, `Order: ${order._id}`,
    `Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
    `Customer: ${order.shippingAddress?.fullName || "Customer"}`,
    `Address: ${order.shippingAddress?.street || ""}, ${order.shippingAddress?.city || ""}`,
    "", "ITEMS", ...order.items.map(i => `${i.name} | Qty ${i.quantity} | Rs ${i.price} | Rs ${i.price * i.quantity}`),
    "", `Subtotal: Rs ${order.subtotal}`, `Shipping: Rs ${order.shippingFee}`, `Tax: Rs ${order.tax}`,
    `TOTAL: Rs ${order.totalAmount}`, `Payment: ${order.paymentMethod} (${order.paymentStatus})`, "Thank you for shopping with VoltNest."
  ];
  const commands = ["BT", "/F1 11 Tf", "50 790 Td", ...lines.map((line, i) => `${i ? "0 -18 Td\n" : ""}(${pdfEscape(line)}) Tj`), "ET"].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(commands)} >>\nstream\n${commands}\nendstream`
  ];
  let pdf = "%PDF-1.4\n"; const offsets = [0];
  objects.forEach((obj, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf); pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "binary");
};

export const downloadInvoice = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: "The requested resource was not found." });
    const pdf = createInvoicePdf(order);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="VoltNest-Invoice-${order._id}.pdf"`);
    return res.status(200).send(pdf);
  } catch (error) {
    console.error("Download invoice:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
  }
};
