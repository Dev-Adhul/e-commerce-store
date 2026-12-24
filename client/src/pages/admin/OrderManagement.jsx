
import { useEffect, useState } from "react";
import { apiRequest } from "../../services/api";
import AdminTable from "../../components/admin/AdminTable";

function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10"
      });

      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (paymentStatus) params.set("paymentStatus", paymentStatus);

      const data = await apiRequest(`/admin/orders?${params.toString()}`);

      setOrders(data.orders || []);
      setPagination(data.pagination || {
        page: 1,
        limit: 10,
        total: 0,
        pages: 0
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      await loadOrders(1);
    }
    if (active) load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, paymentStatus]);

  const openOrder = async (orderId) => {
    setError("");
    setMessage("");

    try {
      const data = await apiRequest(`/admin/orders/${orderId}`);
      setSelectedOrder(data.order);
      setNewStatus(data.order.status);
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (event) => {
    event.preventDefault();

    if (!selectedOrder || !newStatus) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/admin/orders/${selectedOrder._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus })
        }
      );

      setMessage("Order status updated successfully.");
      await openOrder(selectedOrder._id);
      await loadOrders(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      header: "Order ID",
      render: (order) => (
        <strong>#{String(order._id).slice(-8).toUpperCase()}</strong>
      )
    },
    {
      header: "Customer ID",
      render: (order) => String(order.userId || "").slice(-8)
    },
    {
      header: "Date",
      render: (order) =>
        order.createdAt
          ? new Date(order.createdAt).toLocaleDateString("en-IN")
          : "—"
    },
    {
      header: "Total",
      render: (order) =>
        `₹${Number(order.totalAmount || 0).toLocaleString("en-IN")}`
    },
    {
      header: "Order Status",
      render: (order) => (
        <span className={`status-badge ${order.status}`}>
          {order.status?.replaceAll("_", " ")}
        </span>
      )
    },
    {
      header: "Payment",
      render: (order) => (
        <span className={`status-badge ${order.paymentStatus}`}>
          {order.paymentStatus}
        </span>
      )
    },
    {
      header: "Action",
      render: (order) => (
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => openOrder(order._id)}
        >
          View
        </button>
      )
    }
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Order Management</h1>
          <p>Review orders and manage fulfilment status.</p>
        </div>
      </div>

      {message && <div className="admin-alert success">{message}</div>}
      {error && <div className="admin-alert error">{error}</div>}

      <div className="admin-panel">
        <div className="admin-filter-bar">
          <input
            type="search"
            placeholder="Search by customer or order ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All order statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="">All payment statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => {
              setSearch("");
              setStatus("");
              setPaymentStatus("");
            }}
          >
            Clear
          </button>
        </div>

        {loading ? (
          <p className="admin-loading">Loading orders...</p>
        ) : (
          <>
            <AdminTable
              columns={columns}
              data={orders}
              emptyMessage="No orders found."
            />

            <div className="admin-pagination">
              <span>
                {pagination.total} order(s) · Page {pagination.page} of{" "}
                {Math.max(1, pagination.pages)}
              </span>

              <div>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadOrders(pagination.page - 1)}
                >
                  Previous
                </button>

                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={
                    pagination.page >= pagination.pages ||
                    pagination.pages === 0
                  }
                  onClick={() => loadOrders(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedOrder && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal order-details-modal">
            <div className="admin-form-heading">
              <div>
                <h2>Order Details</h2>
                <p>Order #{String(selectedOrder._id).slice(-8).toUpperCase()}</p>
              </div>

              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setSelectedOrder(null)}
              >
                Close
              </button>
            </div>

            <div className="order-detail-grid">
              <div>
                <span>Customer</span>
                <strong>{selectedOrder.user?.name || "Unknown"}</strong>
                <small>{selectedOrder.user?.email || ""}</small>
              </div>

              <div>
                <span>Order date</span>
                <strong>
                  {new Date(selectedOrder.createdAt).toLocaleString("en-IN")}
                </strong>
              </div>

              <div>
                <span>Payment status</span>
                <strong>{selectedOrder.paymentStatus}</strong>
              </div>

              <div>
                <span>Payment method</span>
                <strong>{selectedOrder.paymentMethod || "Not available"}</strong>
              </div>
            </div>

            <h3>Order Items</h3>

            <div className="order-items-list">
              {selectedOrder.items?.length ? (
                selectedOrder.items.map((item, index) => (
                  <div className="order-item-row" key={index}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>Quantity: {item.quantity}</small>
                    </div>
                    <strong>
                      ₹{(
                        Number(item.price || 0) *
                        Number(item.quantity || 0)
                      ).toLocaleString("en-IN")}
                    </strong>
                  </div>
                ))
              ) : (
                <p>No item details available.</p>
              )}
            </div>

            <div className="order-total-row">
              <span>Order Total</span>
              <strong>
                ₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN")}
              </strong>
            </div>

            <form onSubmit={updateStatus} className="order-status-form">
              <label>
                Update Order Status
                <select
                  value={newStatus}
                  onChange={(event) => setNewStatus(event.target.value)}
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="out_for_delivery">Out for delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>

              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={
                  newStatus === selectedOrder.status ||
                  selectedOrder.status === "delivered" ||
                  selectedOrder.status === "cancelled"
                }
              >
                Update Status
              </button>
            </form>

            {selectedOrder.shippingAddress &&
              Object.keys(selectedOrder.shippingAddress).length > 0 && (
                <>
                  <h3>Shipping Address</h3>
                  <p className="order-address">
                    {Object.values(selectedOrder.shippingAddress)
                      .filter((value) => typeof value === "string" && value.trim())
                      .join(", ")}
                  </p>
                </>
              )}
          </div>
        </div>
      )}
    </section>
  );
}

export default OrderManagement;
