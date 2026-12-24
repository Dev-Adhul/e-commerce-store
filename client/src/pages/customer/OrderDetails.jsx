import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_URL, apiRequest, getToken } from "../../services/api";

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const TRACKING_STEPS = ["pending", "confirmed", "shipped", "delivered"];

export default function OrderDetails() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [showReturn, setShowReturn] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const data = await apiRequest(`/orders/${orderId}`);
      setOrder(data.order);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load order details.");
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const cancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: "PATCH" });
      setMessage("Order cancelled successfully.");
      await loadOrder();
    } catch (err) {
      setError(err.message || "Unable to cancel order.");
    }
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/return`, {
        method: "POST",
        body: JSON.stringify({ reason, description })
      });
      setShowReturn(false);
      setReason("");
      setDescription("");
      setMessage("Return request submitted.");
      await loadOrder();
    } catch (err) {
      setError(err.message || "Unable to submit return request.");
    }
  };

  const downloadInvoice = async () => {
    setError("");
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/invoice`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Unable to download invoice.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `VoltNest-Invoice-${orderId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Unable to download invoice.");
    }
  };

  const retryPayment = async () => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const ready = await loadRazorpay();
      if (!ready) throw new Error("Unable to load Razorpay Checkout.");
      const data = await apiRequest(`/payments/razorpay/retry/${orderId}`, {
        method: "POST"
      });
      const rzp = new window.Razorpay({
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: "VoltNest",
        order_id: data.id,
        handler: async (response) => {
          await apiRequest("/payments/razorpay/verify", {
            method: "POST",
            body: JSON.stringify({ ...response, orderId })
          });
          setMessage("Payment verified successfully.");
          await loadOrder();
        },
        modal: {
          ondismiss: () =>
            setError("Payment window closed. You can retry later.")
        }
      });
      rzp.on("payment.failed", (e) =>
        setError(e.error?.description || "Payment failed.")
      );
      rzp.open();
    } catch (err) {
      setError(err.message || "Unable to start payment.");
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <section>
        <div className="vn-card">
          {error ? <p className="store-error">{error}</p> : "Loading order..."}
        </div>
      </section>
    );
  }

  const currentStepIndex = TRACKING_STEPS.indexOf(
    order.status === "processing"
      ? "confirmed"
      : order.status === "out_for_delivery"
      ? "shipped"
      : order.status
  );

  const canCancel =
    ["pending", "confirmed", "processing"].includes(order.status) &&
    order.paymentStatus !== "paid";

  return (
    <section>
      <div className="vn-breadcrumb">
        <Link to="/orders">← Back to Orders</Link>
      </div>

      <div className="vn-page-head">
        <div>
          <h1>Order Details #{String(order._id).slice(-8).toUpperCase()}</h1>
          <p className="vn-page-subtitle">
            Placed on {new Date(order.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="vn-item-actions">
          <button
            type="button"
            className="vn-btn-outline"
            onClick={downloadInvoice}
          >
            Download Invoice
          </button>
          {canCancel && (
            <button
              type="button"
              className="vn-btn-soft"
              onClick={cancelOrder}
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {error && <p className="store-error">{error}</p>}
      {message && <p className="store-success">{message}</p>}

      <div className="vn-card vn-tracking-card">
        <div className="vn-summary-head">
          <h2>Shipment Tracking</h2>
          <span className={`vn-status-pill ${order.status}`}>
            {order.status?.replaceAll("_", " ")}
          </span>
        </div>

        {order.status === "cancelled" ? (
          <p className="vn-page-subtitle">This order was cancelled.</p>
        ) : (
          <div className="vn-tracking-steps">
            <div className={`vn-track-step${currentStepIndex >= 0 ? " is-done" : ""}`}>
              Order Placed
            </div>
            <div className={`vn-track-step${currentStepIndex >= 1 ? " is-done" : ""}`}>
              Confirmed & Packed
            </div>
            <div className={`vn-track-step${currentStepIndex >= 2 ? " is-done" : ""}`}>
              In Transit
            </div>
            <div className={`vn-track-step${currentStepIndex >= 3 ? " is-done" : ""}`}>
              Delivered
            </div>
          </div>
        )}
      </div>

      <div className="vn-two-col">
        <div className="vn-list-stack">
          <section className="vn-card">
            <div className="vn-summary-head">
              <h2>Items in Order ({order.items?.length || 0})</h2>
              <span className="vn-page-subtitle">7 days return policy</span>
            </div>

            <div className="vn-list-stack">
              {order.items?.map((item, idx) => (
                <div className="vn-item-card" key={`${item.productId}-${idx}`}>
                  <div className="vn-item-left">
                    <div className="vn-item-thumb">
                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <span>VN</span>
                      )}
                    </div>
                    <div className="vn-item-meta">
                      <h3>{item.name}</h3>
                      <p className="vn-item-cat">
                        Qty: {item.quantity} × ₹{Number(item.price).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                  <div className="vn-item-right">
                    <span className="vn-item-price">
                      ₹{Number(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {showReturn && (
            <form className="vn-card" onSubmit={submitReturn}>
              <h2>Request a Return</h2>
              <label htmlFor="returnReason">Reason for return</label>
              <input
                id="returnReason"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Defective or not powering on"
              />
              <label htmlFor="returnDesc">Additional details (optional)</label>
              <textarea
                id="returnDesc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue briefly..."
              />
              <div className="vn-item-actions vn-actions-end">
                <button
                  type="button"
                  className="vn-btn-outline"
                  onClick={() => setShowReturn(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="vn-btn-primary">
                  Submit Return Request
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="vn-list-stack">
          <section className="vn-card">
            <div className="vn-summary-head">
              <h2>Delivery Address</h2>
            </div>
            <p>
              <strong>{order.shippingAddress?.fullName}</strong>
              <br />
              {order.shippingAddress?.street}, {order.shippingAddress?.city}
              <br />
              {order.shippingAddress?.state} – {order.shippingAddress?.postalCode}
              <br />
              Phone: {order.shippingAddress?.phone}
            </p>
          </section>

          <section className="vn-summary-card">
            <div className="vn-summary-head">
              <h2>Payment Summary</h2>
            </div>
            <div className="vn-summary-row">
              <span>Subtotal</span>
              <strong>₹{Number(order.subtotal).toLocaleString("en-IN")}</strong>
            </div>
            <div className="vn-summary-row">
              <span>Shipping</span>
              <strong>
                {order.shippingFee === 0 ? "Free" : `₹${order.shippingFee}`}
              </strong>
            </div>
            <div className="vn-summary-row">
              <span>Tax</span>
              <strong>₹{Number(order.tax).toLocaleString("en-IN")}</strong>
            </div>
            <div className="vn-summary-total">
              <span>Total</span>
              <span>₹{Number(order.totalAmount).toLocaleString("en-IN")}</span>
            </div>
            <p className="vn-page-subtitle">
              Payment: {order.paymentStatus} ({order.paymentMethod?.toUpperCase()})
            </p>

            <div className="vn-summary-actions">
              {order.paymentMethod === "razorpay" &&
                order.paymentStatus !== "paid" &&
                order.status !== "cancelled" && (
                  <button
                    type="button"
                    className="vn-btn-primary"
                    disabled={busy}
                    onClick={retryPayment}
                  >
                    {busy ? "Opening..." : "Retry Payment"}
                  </button>
                )}

              {order.status === "delivered" && (
                <button
                  type="button"
                  className="vn-btn-outline"
                  onClick={() => setShowReturn((v) => !v)}
                >
                  Request a Return
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
