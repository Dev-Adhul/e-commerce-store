import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = async (pageNum = page) => {
    try {
      const data = await apiRequest(`/orders?page=${pageNum}&limit=10`);
      setOrders(data.orders || []);
      setPagination(data.pagination || { totalPages: 1 });
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const cancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: "PATCH" });
      setMessage("Order cancelled successfully.");
      await loadOrders(page);
    } catch (err) {
      setError(err.message || "Unable to cancel order.");
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (tab === "completed") return order.status === "delivered";
    if (tab === "cancelled") return order.status === "cancelled";
    return true;
  });

  return (
    <section>
      <div className="vn-page-head">
        <div>
          <h1>Orders</h1>
        </div>
      </div>

      <div className="vn-card">
        <div className="vn-tabs">
          <button
            type="button"
            className={`vn-tab${tab === "all" ? " is-active" : ""}`}
            onClick={() => setTab("all")}
          >
            All orders
          </button>
          <button
            type="button"
            className={`vn-tab${tab === "completed" ? " is-active" : ""}`}
            onClick={() => setTab("completed")}
          >
            Completed
          </button>
          <button
            type="button"
            className={`vn-tab${tab === "cancelled" ? " is-active" : ""}`}
            onClick={() => setTab("cancelled")}
          >
            Cancelled
          </button>
        </div>

        {error && <p className="store-error">{error}</p>}
        {message && <p className="store-success">{message}</p>}

        {loading ? (
          <p>Loading orders...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="empty-store">
            <h2>No orders found</h2>
            <p>Explore our robotics kits and components to place your first order.</p>
            <Link className="vn-btn-primary" to="/products">
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="vn-list-stack">
            {filteredOrders.map((order) => {
              const firstItem = order.items?.[0];
              const canCancel =
                ["pending", "confirmed", "processing"].includes(order.status) &&
                order.paymentStatus !== "paid";

              return (
                <article className="vn-item-card" key={order._id}>
                  <div className="vn-item-left">
                    <div className="vn-item-thumb">
                      {firstItem?.image ? (
                        <img src={firstItem.image} alt={firstItem.name} />
                      ) : (
                        <span>VN</span>
                      )}
                    </div>

                    <div className="vn-item-meta">
                      <h3>
                        {firstItem?.name || `Order #${String(order._id).slice(-8).toUpperCase()}`}
                        {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ""}
                      </h3>
                      <p className="vn-item-cat">
                        ORDER #{String(order._id).slice(-8).toUpperCase()} ·{" "}
                        {new Date(order.createdAt).toLocaleDateString("en-IN")} · ₹
                        {Number(order.total || order.totalAmount).toLocaleString("en-IN")}
                      </p>

                      <div className="vn-item-actions">
                        <Link
                          to={`/orders/${order._id}`}
                          className="vn-btn-outline"
                        >
                          View Details
                        </Link>
                        {canCancel && (
                          <button
                            type="button"
                            className="vn-btn-outline"
                            onClick={() => cancelOrder(order._id)}
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="vn-item-right">
                    <span className={`vn-status-pill ${order.status}`}>
                      {order.status?.replaceAll("_", " ")}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="store-pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span>
              Page {page} of {pagination.totalPages || 1}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
