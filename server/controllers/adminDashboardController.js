
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const LOW_STOCK_THRESHOLD = 10;

export const getAdminDashboard = async (req, res) => {
  try {
    const [
      revenueResult,
      totalOrders,
      totalProducts,
      lowStockItems,
      recentOrders,
      inventoryAlerts
    ] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            paymentStatus: "paid",
            status: { $ne: "cancelled" }
          }
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" }
          }
        }
      ]),

      Order.countDocuments(),

      Product.countDocuments({ isActive: true }),

      Product.countDocuments({
        isActive: true,
        stock: { $lte: LOW_STOCK_THRESHOLD }
      }),

      Order.find()
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .limit(6)
        .select("userId status paymentStatus totalAmount createdAt")
        .lean(),

      Product.find({
        isActive: true,
        stock: { $lte: LOW_STOCK_THRESHOLD }
      })
        .select("name sku stock")
        .sort({ stock: 1 })
        .limit(6)
        .lean()
    ]);

    return res.json({
      success: true,
      stats: {
        totalRevenue: revenueResult[0]?.revenue || 0,
        totalOrders,
        totalProducts,
        lowStockItems
      },
      recentOrders: recentOrders.map((order) => ({
        _id: order._id,
        customer: order.userId?.name || "Unknown customer",
        email: order.userId?.email || "",
        status: order.status,
        paymentStatus: order.paymentStatus,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt
      })),
      inventoryAlerts: inventoryAlerts.map((product) => ({
        _id: product._id,
        name: product.name,
        sku: product.sku,
        stock: product.stock
      }))
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      message: "Unable to load dashboard data."
    });
  }
};
