import mongoose from "mongoose";

const inventoryMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ["adjustment", "order", "cancellation", "return"],
      default: "adjustment",
      required: true
    },
    adjustmentType: {
      type: String,
      enum: ["add", "remove"],
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0
    },
    currentStock: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      required: true,
      trim: true
    },
    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ createdAt: -1 });

const InventoryMovement = mongoose.model(
  "InventoryMovement",
  inventoryMovementSchema
);

export default InventoryMovement;