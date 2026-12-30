
import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import StoreLayout from "./components/StoreLayout";
import AccountLayout from "./components/customer/AccountLayout";
import ProtectedRoute from "./components/ProtRoute";
import AdminLayout from "./components/admin/AdminLayout";

import Home from "./pages/Home";
import Register from "./pages/Register";
import VerifyOtp from "./pages/VerifyOtp";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import ChangePassword from "./pages/ChangePassword";
import Addresses from "./pages/Addresses";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import ProductManagement from "./pages/admin/ProductManagement";
import CategoryManagement from "./pages/admin/CategoryManagement";
import OrderManagement from "./pages/admin/OrderManagement";
import ReturnManagement from "./pages/admin/ReturnManagement";
import InventoryManagement from "./pages/admin/InventoryManagement";

import ProductCatalogue from "./pages/customer/ProductCatalogue";
import ProductDetails from "./pages/customer/ProductDetails";
import Cart from "./pages/customer/Cart";
import Wishlist from "./pages/customer/Wishlist";
import Checkout from "./pages/customer/Checkout";
import Orders from "./pages/customer/Orders";
import OrderDetails from "./pages/customer/OrderDetails";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Customer storefront: uses StoreLayout */}
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductCatalogue />} />
          <Route path="/products/:productId" element={<ProductDetails />} />

          <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />

            <Route element={<AccountLayout />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/edit" element={<EditProfile />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/addresses" element={<Addresses />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:orderId" element={<OrderDetails />} />
            </Route>
          </Route>
        </Route>

        {/* Authentication pages: no customer navbar */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/otp" element={<VerifyOtp />} />
        <Route path="/verify-email" element={<VerifyOtp />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Admin login: no customer navbar */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin pages: use AdminLayout only */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="products" element={<ProductManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="orders" element={<OrderManagement />} />
            <Route path="returns" element={<ReturnManagement />} />
            <Route path="inventory" element={<InventoryManagement />} />
          </Route>
        </Route>

        {/* 404 Not Found */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
