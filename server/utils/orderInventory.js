import Product from "../models/Product.js";
import InventoryMovement from "../models/InventoryMovement.js";
import Order from "../models/Order.js";

// Conditional stock updates prevent two concurrent orders from selling the same final unit.
export const deductOrderStock = async (order, userId) => {
  if (order.inventoryAdjusted) return;
  const completed = [];
  try {
    for (const item of order.items) {
      const product = await Product.findOneAndUpdate(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: false }
      );
      if (!product) throw new Error(`Insufficient stock for ${item.name}.`);
      const currentStock = product.stock - item.quantity;
      completed.push({ item, previousStock: product.stock, currentStock });
      await InventoryMovement.create({
        productId: item.productId, type: "order", adjustmentType: "remove",
        quantity: item.quantity, previousStock: product.stock, currentStock,
        reason: `Order ${order._id}`, adjustedBy: userId
      });
    }
    order.inventoryAdjusted = true;
    await order.save();
  } catch (error) {
    for (const row of completed.reverse()) {
      await Product.updateOne({ _id: row.item.productId }, { $inc: { stock: row.item.quantity } });
      await InventoryMovement.create({
        productId: row.item.productId, type: "cancellation", adjustmentType: "add",
        quantity: row.item.quantity, previousStock: row.currentStock,
        currentStock: row.previousStock, reason: `Rollback for order ${order._id}`,
        adjustedBy: userId
      }).catch(() => {});
    }
    throw error;
  }
};

export const restoreOrderStock = async (order, userId, reason = "Order cancelled", movementType = "cancellation") => {
  if (!order.inventoryAdjusted) return;
  // Claim the one-time restoration so duplicate cancellation/return requests cannot add stock twice.
  const claim = await Order.updateOne(
    { _id: order._id, inventoryAdjusted: true },
    { $set: { inventoryAdjusted: false } }
  );
  if (!claim.modifiedCount) return;
  const restored = [];
  try {
    for (const item of order.items) {
      const previous = await Product.findOneAndUpdate(
        { _id: item.productId },
        { $inc: { stock: item.quantity } },
        { new: false }
      );
      if (!previous) continue;
      const currentStock = previous.stock + item.quantity;
      restored.push({ item, previousStock: previous.stock, currentStock });
      await InventoryMovement.create({
        productId: item.productId, type: movementType, adjustmentType: "add",
        quantity: item.quantity, previousStock: previous.stock, currentStock,
        reason: `${reason} — ${order._id}`, adjustedBy: userId
      });
    }
    order.inventoryAdjusted = false;
  } catch (error) {
    for (const row of restored.reverse()) {
      await Product.updateOne({ _id: row.item.productId }, { $inc: { stock: -row.item.quantity } });
    }
    await Order.updateOne(
      { _id: order._id }, { $set: { inventoryAdjusted: true } }
    );
    throw error;
  }
};
