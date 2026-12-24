import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import userRoutes from "./routes/userRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import returnRoutes from "./routes/returnRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
import storefrontRoutes from "./routes/storefrontRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import checkoutRoutes from "./routes/checkoutRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import customerOrderRoutes from "./routes/customerOrderRoutes.js";


const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));

app.use(express.json({ limit: "3mb" }));
app.use("/api/users", userRoutes);
app.use("/api/admin/categories", categoryRoutes);
app.use("/api/admin/products", productRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/returns", returnRoutes);
app.use("/api/admin/inventory", inventoryRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api", storefrontRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/orders", customerOrderRoutes);

app.get("/", (req, res) => {
  res.json({ message: "E-commerce API is running" });
});

// 404 handler for unknown API routes
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler (never expose internal stack traces)
app.use((err, req, res, next) => {
  console.error(err.message);
  const status = err.status || 500;
  res.status(status).json({
    message: status === 500 ? "Internal server error" : err.message
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();