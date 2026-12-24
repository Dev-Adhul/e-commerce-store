import mongoose from "mongoose";
import Order from "../models/Order.js";
import { restoreOrderStock } from "../utils/orderInventory.js";

export const getAdminOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      paymentStatus,
      search = ""
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (status) filter.status = status.toLowerCase();
    if (paymentStatus) filter.paymentStatus = paymentStatus.toLowerCase();

    if (search.trim()) {
      const matchingUsers = await mongoose
        .model("User")
        .find({
          $or: [
            { name: { $regex: search.trim(), $options: "i" } },
            { email: { $regex: search.trim(), $options: "i" } }
          ]
        })
        .select("_id");

      const userIds = matchingUsers.map((user) => user._id);

      const searchConditions = [
        { userId: { $in: userIds } }
      ];

      if (mongoose.isValidObjectId(search.trim())) {
        searchConditions.push({ _id: search.trim() });
      }

      filter.$or = searchConditions;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      orders: orders.map((order) => ({
        _id: order._id,
        userId: order.userId?._id || order.userId,
        status: order.status,
        paymentStatus: order.paymentStatus,
        totalAmount: order.totalAmount ?? order.total,
        createdAt: order.createdAt
      })),
      pagination: {
        page: currentPage,
        limit: perPage,
        total,
        pages: Math.ceil(total / perPage)
      }
    });
  } catch (error) {
    console.error("Get admin orders error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const getAdminOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(404).json({
        message: "The requested order was not found."
      });
    }

    const order = await Order.findById(orderId)
      .populate("userId", "name email");

    if (!order) {
      return res.status(404).json({
        message: "The requested order was not found."
      });
    }

    return res.status(200).json({
      success: true,
      order: {
        _id: order._id,
        user: order.userId
          ? {
              _id: order.userId._id,
              name: order.userId.name,
              email: order.userId.email
            }
          : null,
        status: order.status,
        paymentStatus: order.paymentStatus,
        items: order.items,
        totalAmount: order.totalAmount ?? order.total,
        createdAt: order.createdAt,
        shippingAddress: order.shippingAddress,
        paymentMethod: order.paymentMethod,
        statusHistory: order.statusHistory
      }
    });
  } catch (error) {
    console.error("Get admin order details error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "out_for_delivery",
      "delivered",
      "cancelled"
    ];

    if (
      !mongoose.isValidObjectId(orderId) ||
      typeof status !== "string" ||
      !allowedStatuses.includes(status.toLowerCase())
    ) {
      return res.status(400).json({
        message:
          "The requested operation cannot be completed with the current cart or order state."
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        message: "The requested order was not found."
      });
    }

    const newStatus = status.toLowerCase();

    if (order.status === "cancelled" || order.status === "delivered") {
      return res.status(400).json({
        message:
          "The requested operation cannot be completed with the current cart or order state."
      });
    }

    if (newStatus === "cancelled") {
      if (order.paymentStatus === "paid") {
        return res.status(400).json({ message: "Paid orders must be refunded before cancellation." });
      }
      await restoreOrderStock(order, req.user._id, "Administrator cancelled order");
    }
    order.status = newStatus;
    if (newStatus === "delivered" && order.paymentMethod === "cod") order.paymentStatus = "paid";
    order.statusHistory.push({
      status: newStatus,
      note: "Updated by administrator",
      changedAt: new Date()
    });

    await order.save();

    return res.status(200).json({
      message: "Order status updated successfully.",
      order: {
        _id: order._id,
        status: order.status
      }
    });
  } catch (error) {
    console.error("Update order status error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};