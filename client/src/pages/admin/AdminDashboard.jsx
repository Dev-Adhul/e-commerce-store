
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";
import AdminStatCard from "../../components/admin/AdminStatCard";
import AdminTable from "../../components/admin/AdminTable";

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const data = await apiRequest("/admin/dashboard");
        setDashboard(data);
      } catch (err) {
        setError(err.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount || 0);

  const orderColumns = [
    {
      header: "Order ID",
      render: (order) => `#${order._id.slice(-8).toUpperCase()}`
    },
    {
      header: "Customer",
      render: (order) => (
        <div>
          <strong>{order.customer}</strong>
          <div className="admin-muted">{order.email}</div>
        </div>
      )
    },
    {
      header: "Date",
      render: (order) => new Date(order.createdAt).toLocaleDateString()
    },
    {
      header: "Amount",
      render: (order) => formatCurrency(order.totalAmount)
    },
    {
      header: "Status",
      render: (order) => (
        <span className={`status-badge ${order.status}`}>
          {order.status.replaceAll("_", " ")}
        </span>
      )
    }
  ];

  if (loading) {
    return <section className="admin-page"><p className="admin-loading">Loading dashboard...</p></section>;
  }

  if (error) {
    return <section className="admin-page"><p className="admin-error">{error}</p></section>;
  }

  if (!dashboard) return null;

  const { stats, recentOrders, inventoryAlerts } = dashboard;

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Here's what's happening with your store today.</p>
        </div>

        <div className="admin-heading-actions">
          <Link to="/admin/products" className="admin-button">
            Manage Products
          </Link>
          <Link to="/admin/orders" className="admin-button admin-button-primary">
            View Orders
          </Link>
        </div>
      </div>

      <div className="admin-stats-grid">
        <AdminStatCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          subtitle="From paid, non-cancelled orders"
        />
        <AdminStatCard
          title="Total Orders"
          value={stats.totalOrders.toLocaleString("en-IN")}
          subtitle="All recorded orders"
        />
        <AdminStatCard
          title="Total Products"
          value={stats.totalProducts.toLocaleString("en-IN")}
          subtitle="Active catalogue products"
        />
        <AdminStatCard
          title="Low Stock Items"
          value={stats.lowStockItems.toLocaleString("en-IN")}
          subtitle="Stock of 10 or fewer"
        />
      </div>

      <div className="admin-dashboard-grid">
        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Recent Orders</h2>
              <p>Latest orders placed in your store.</p>
            </div>
            <Link to="/admin/orders" className="admin-text-link">
              View all
            </Link>
          </div>

          <AdminTable
            columns={orderColumns}
            data={recentOrders}
            emptyMessage="No orders have been placed yet."
          />
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Inventory Alerts</h2>
              <p>Products that need restocking.</p>
            </div>
            <Link to="/admin/inventory" className="admin-text-link">
              View all
            </Link>
          </div>

          {inventoryAlerts.length === 0 ? (
            <p className="admin-empty-note">No low-stock products.</p>
          ) : (
            <div className="inventory-alert-list">
              {inventoryAlerts.map((item) => (
                <div className="inventory-alert-item" key={item._id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.sku || "No SKU"}</span>
                  </div>
                  <span className="low-stock-text">
                    {item.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default AdminDashboard;
