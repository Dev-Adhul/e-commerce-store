import mongoose from "mongoose";
import Return from "../models/Return.js";
import Order from "../models/Order.js";
import { restoreOrderStock } from "../utils/orderInventory.js";

export const getAdminReturns = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (status) {
      filter.status = status.toLowerCase();
    }

    const [returns, total] = await Promise.all([
      Return.find(filter)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      Return.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      returns: returns.map((item) => ({
        _id: item._id,
        orderId: item.orderId,
        userId: item.userId,
        reason: item.reason,
        status: item.status,
        createdAt: item.createdAt
      })),
      pagination: {
        page: currentPage,
        limit: perPage,
        total,
        pages: Math.ceil(total / perPage)
      }
    });
  } catch (error) {
    console.error("Get admin returns error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const updateReturnRequest = async (req, res) => {
  try {
    const { returnId } = req.params;
    const { status, adminNote = "" } = req.body;

    if (
      !mongoose.isValidObjectId(returnId) ||
      !["approved", "rejected"].includes(
        typeof status === "string" ? status.toLowerCase() : ""
      ) ||
      typeof adminNote !== "string"
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    const returnRequest = await Return.findById(returnId);

    if (!returnRequest) {
      return res.status(404).json({
        message: "The requested return request was not found."
      });
    }

    if (returnRequest.status !== "pending") {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    returnRequest.status = status.toLowerCase();
    returnRequest.adminNote = adminNote.trim();
    await returnRequest.save();

    if (returnRequest.status === "approved") {
      const order = await Order.findById(returnRequest.orderId);
      if (order && order.inventoryAdjusted) {
        await restoreOrderStock(order, req.user._id, "Approved customer return", "return");
      }
    }

    return res.status(200).json({
      message: "Return request updated successfully.",
      returnRequest: {
        _id: returnRequest._id,
        status: returnRequest.status
      }
    });
  } catch (error) {
    console.error("Update return request error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};