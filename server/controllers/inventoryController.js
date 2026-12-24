
import mongoose from "mongoose";
import Product from "../models/Product.js";
import InventoryMovement from "../models/InventoryMovement.js";

const LOW_STOCK_THRESHOLD = 10;

export const getInventory = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = (req.query.search || "").trim();

    const filter = { isActive: true };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } }
      ];
    }

    if (req.query.lowStock === "true") {
      filter.stock = { $lte: LOW_STOCK_THRESHOLD };
    }

    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .select("name sku stock")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.json({
      inventory: products.map((product) => ({
        productId: product._id,
        name: product.name,
        sku: product.sku,
        stock: product.stock,
        lowStock: product.stock <= LOW_STOCK_THRESHOLD
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get inventory error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const getInventoryMovements = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};

    if (req.query.productId) {
      if (!mongoose.isValidObjectId(req.query.productId)) {
        return res.status(400).json({
          message: "The request contains invalid or incomplete data."
        });
      }
      filter.productId = req.query.productId;
    }

    if (req.query.type) {
      filter.type = req.query.type;
    }

    const total = await InventoryMovement.countDocuments(filter);

    const movements = await InventoryMovement.find(filter)
      .populate("productId", "name sku")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.json({
      movements: movements.map((movement) => ({
        _id: movement._id,
        productId: movement.productId?._id || movement.productId,
        productName: movement.productId?.name || "Deleted product",
        sku: movement.productId?.sku || "",
        type: movement.type,
        adjustmentType: movement.adjustmentType,
        quantity: movement.quantity,
        previousStock: movement.previousStock,
        currentStock: movement.currentStock,
        reason: movement.reason,
        createdAt: movement.createdAt
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get inventory movements error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const createInventoryAdjustment = async (req, res) => {
  const { productId, quantity, type, reason } = req.body;

  if (
    !mongoose.isValidObjectId(productId) ||
    !Number.isInteger(Number(quantity)) ||
    Number(quantity) <= 0 ||
    !["add", "remove"].includes(type) ||
    typeof reason !== "string" ||
    !reason.trim()
  ) {
    return res.status(400).json({
      message: "The request contains invalid or incomplete data."
    });
  }

  try {
    const amount = Number(quantity);

    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        message: "The requested resource was not found."
      });
    }

    const previousStock = product.stock;
    const currentStock =
      type === "add"
        ? previousStock + amount
        : previousStock - amount;

    if (currentStock < 0) {
      return res.status(400).json({
        message: "Insufficient stock for this adjustment."
      });
    }

    // Conditional update prevents a concurrent adjustment from
    // overwriting a stock value changed by another request.
    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: productId,
        stock: previousStock,
        isActive: true
      },
      { $set: { stock: currentStock } },
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(409).json({
        message: "Stock changed during this request. Please try again."
      });
    }

    try {
      await InventoryMovement.create({
        productId,
        type: "adjustment",
        adjustmentType: type,
        quantity: amount,
        previousStock,
        currentStock,
        reason: reason.trim(),
        adjustedBy: req.user._id
      });
    } catch (movementError) {
      // Roll back the stock change if movement logging fails.
      await Product.updateOne(
        { _id: productId, stock: currentStock },
        { $set: { stock: previousStock } }
      );
      throw movementError;
    }

    return res.status(201).json({
      message: "Inventory adjusted successfully.",
      previousStock,
      currentStock
    });
  } catch (error) {
    console.error("Create inventory adjustment error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};
