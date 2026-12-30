import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelledOrder, setCancelledOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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

  const confirmCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setError("");
    try {
      await apiRequest(`/orders/${cancelTarget._id}/cancel`, {
        method: "PATCH"
      });
      setCancelledOrder(cancelTarget);
      setCancelTarget(null);
      await loadOrders(page);
    } catch (err) {
      setError(err.message || "Unable to cancel order.");
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (tab === "completed" && order.status !== "delivered") return false;
    if (tab === "cancelled" && order.status !== "cancelled") return false;
    if (statusFilter && order.status !== statusFilter) return false;

    const total = Number(order.total || order.totalAmount || 0);
    if (minPrice !== "" && total < Number(minPrice)) return false;
    if (maxPrice !== "" && total > Number(maxPrice)) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const idMatch = String(order._id).toLowerCase().includes(q);
      const itemMatch = order.items?.some((item) =>
        (item.name || "").toLowerCase().includes(q)
      );
      if (!idMatch && !itemMatch) return false;
    }

    return true;
  });

  return (
    <section>
      <div className="vn-page-head">
        <div>
          <h1>Orders</h1>
        </div>
      </div>

      <div className="vn-split-with-filter">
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

          {loading ? (
            <p>Loading orders...</p>
          ) : filteredOrders.length === 0 ? (
            <div className="empty-store">
              <h2>No orders found</h2>
              <p>
                Explore our robotics kits and components to place your first order.
              </p>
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
                const shortId = String(order._id).slice(-8).toUpperCase();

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
                          {firstItem?.name || `Order #${shortId}`}
                          {order.items?.length > 1
                            ? ` +${order.items.length - 1} more`
                            : ""}
                        </h3>
                        <p className="vn-item-cat">
                          ORDER #{shortId} ·{" "}
                          {new Date(order.createdAt).toLocaleDateString("en-IN")} · ₹
                          {Number(order.total || order.totalAmount).toLocaleString(
                            "en-IN"
                          )}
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
                              onClick={() => setCancelTarget(order)}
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

        <aside className="vn-side-filter" aria-label="Filter orders">
          <strong>Filters</strong>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Orders"
            aria-label="Search orders"
          />

          <div className="vn-filter-group">
            <span className="vn-filter-title">ORDER STATUS</span>
            {["processing", "shipped", "delivered", "cancelled"].map((st) => (
              <label className="vn-filter-check" key={st}>
                <input
                  type="checkbox"
                  checked={statusFilter === st}
                  onChange={() =>
                    setStatusFilter((prev) => (prev === st ? "" : st))
                  }
                />
                <span>{st.charAt(0).toUpperCase() + st.slice(1)}</span>
              </label>
            ))}
          </div>

          <div className="vn-filter-group">
            <span className="vn-filter-title">PRICE RANGE</span>
            <input
              type="number"
              min="0"
              placeholder="Min ₹"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
            <input
              type="number"
              min="0"
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
        </aside>
      </div>

      {/* Step 1: Cancel Order Confirmation Modal */}
      {cancelTarget && (
        <div
          className="vn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <div className="vn-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="vn-guest-title">
              Cancel Order #VN-{String(cancelTarget._id).slice(-6).toUpperCase()}?
            </h2>
            <p className="vn-guest-subtitle">
              Are you sure you want to cancel this order?
            </p>

            <div className="vn-modal-meta">
              <div className="vn-modal-meta-row">
                <span>Refund amount</span>
                <strong>
                  ₹
                  {Number(
                    cancelTarget.total || cancelTarget.totalAmount || 0
                  ).toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="vn-modal-meta-row">
                <span>Refund destination</span>
                <strong>
                  {cancelTarget.paymentMethod === "cod"
                    ? "No charge (COD)"
                    : "Original UPI (3–5 days)"}
                </strong>
              </div>
            </div>

            <div className="vn-modal-row-actions">
              <button
                type="button"
                className="vn-pill-outline"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
              >
                Keep Order
              </button>
              <button
                type="button"
                className="vn-pill-danger"
                disabled={cancelling}
                onClick={confirmCancelOrder}
              >
                {cancelling ? "Cancelling..." : "Yes, Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Cancel Order Success Modal */}
      {cancelledOrder && (
        <div
          className="vn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setCancelledOrder(null)}
        >
          <div className="vn-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="vn-cancel-icon" aria-hidden="true">
              ✓
            </div>
            <h2 className="vn-guest-title">Your order has been cancelled</h2>
            <span className="vn-status-pill cancelled">Cancelled</span>

            <div className="vn-modal-meta">
              <div className="vn-modal-meta-row">
                <span>Refund status</span>
                <strong>Initiated · 3–5 days</strong>
              </div>
              <div className="vn-modal-meta-row">
                <span>Reference ID</span>
                <strong>
                  #VN-{String(cancelledOrder._id).slice(-6).toUpperCase()}
                </strong>
              </div>
            </div>

            <div className="vn-modal-row-actions">
              <Link
                to="/products"
                className="vn-pill-outline"
                onClick={() => setCancelledOrder(null)}
              >
                Back to Shop
              </Link>
              <button
                type="button"
                className="vn-pill-primary"
                onClick={() => setCancelledOrder(null)}
              >
                View My Orders
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
