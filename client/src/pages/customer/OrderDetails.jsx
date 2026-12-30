import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../../services/api";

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
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showCancelSuccess, setShowCancelSuccess] = useState(false);
  const [cancelling, setCancelling] = useState(false);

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
    setCancelling(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: "PATCH" });
      setShowCancelConfirm(false);
      setShowCancelSuccess(true);
      await loadOrder();
    } catch (err) {
      setError(err.message || "Unable to cancel order.");
      setShowCancelConfirm(false);
    } finally {
      setCancelling(false);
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

  const downloadInvoice = () => {
    if (!order) return;
    const shortId = String(order._id).slice(-6).toUpperCase();
    const invNo = `INV-${new Date(order.createdAt).getFullYear()}-${shortId}`;
    const addr = order.shippingAddress || {};
    const rowsHtml = (order.items || [])
      .map(
        (item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${item.name}</strong></td>
            <td>${item.sku || "VN-ITEM"}</td>
            <td style="text-align:center">${item.quantity}</td>
            <td style="text-align:right">₹${Number(item.price).toLocaleString("en-IN")}</td>
            <td style="text-align:right"><strong>₹${Number(item.price * item.quantity).toLocaleString("en-IN")}</strong></td>
          </tr>
        `
      )
      .join("");

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>VoltNest Invoice ${invNo}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #14332B; margin: 0; padding: 32px; background: #fff; }
    .inv-wrap { max-width: 780px; margin: 0 auto; border: 1px solid #DCE0D5; border-radius: 12px; overflow: hidden; }
    .inv-head { background: #14332B; color: #fff; padding: 24px 32px; display: flex; justify-content: space-between; align-items: center; }
    .inv-brand { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
    .inv-body { padding: 28px 32px; }
    .inv-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; padding-bottom: 18px; border-bottom: 1px solid #DCE0D5; font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
    th { background: #EEF1E8; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #14332B; }
    td { padding: 10px; border-bottom: 1px solid #ECEFE8; }
    .inv-totals { width: 280px; margin-left: auto; font-size: 13px; }
    .inv-totals div { display: flex; justify-content: space-between; padding: 6px 0; }
    .inv-grand { border-top: 2px solid #14332B; margin-top: 6px; padding-top: 10px !important; font-size: 16px; font-weight: 700; }
    .inv-foot { margin-top: 28px; padding-top: 14px; border-top: 1px solid #DCE0D5; font-size: 11px; color: #527F80; text-align: center; }
    @media print { body { padding: 0; } .inv-wrap { border: 0; } }
  </style>
</head>
<body>
  <div class="inv-wrap">
    <div class="inv-head">
      <div>
        <div class="inv-brand">voltnest</div>
        <div style="font-size:12px;opacity:.85">Tax Invoice</div>
      </div>
      <div style="text-align:right;font-size:12px;line-height:1.6">
        <div><strong>Invoice:</strong> ${invNo}</div>
        <div><strong>Order ID:</strong> #VN-${shortId}</div>
        <div><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
        <div><strong>Payment:</strong> ${(order.paymentMethod || "").toUpperCase()} (${order.paymentStatus || "pending"})</div>
      </div>
    </div>
    <div class="inv-body">
      <div class="inv-meta">
        <div>
          <strong style="color:#527F80;font-size:11px;text-transform:uppercase">Billed To / Shipping Address</strong><br />
          <strong>${addr.fullName || ""}</strong><br />
          ${addr.street || ""}<br />
          ${addr.city || ""}, ${addr.state || ""} ${addr.postalCode || ""}<br />
          Phone: ${addr.phone || ""}
        </div>
        <div>
          <strong style="color:#527F80;font-size:11px;text-transform:uppercase">Sold By</strong><br />
          <strong>VoltNest Electronics</strong><br />
          MG Road, Ernakulam<br />
          Kochi, Kerala – 682001, India<br />
          support@voltnest.in
        </div>
      </div>
      <table>
        <thead>
          <tr><th>#</th><th>Product</th><th>SKU</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Amount</th></tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="inv-totals">
        <div><span>Subtotal</span><span>₹${Number(order.subtotal || 0).toLocaleString("en-IN")}</span></div>
        <div><span>Shipping</span><span>${order.shippingFee === 0 ? "Free" : `₹${Number(order.shippingFee || 0).toLocaleString("en-IN")}`}</span></div>
        <div><span>GST (included)</span><span>₹${Number(order.tax || 0).toLocaleString("en-IN")}</span></div>
        <div class="inv-grand"><span>Total Paid</span><span>₹${Number(order.totalAmount || 0).toLocaleString("en-IN")}</span></div>
      </div>
      <div class="inv-foot">
        7 days return policy applies to eligible electronics and kits. This is a computer-generated invoice and requires no signature.
      </div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=840,height=720");
    if (!win) {
      setError("Please allow popups to view or print your invoice.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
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
              onClick={() => setShowCancelConfirm(true)}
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

      {/* Step 1: Cancel Order Confirmation Modal */}
      {showCancelConfirm && (
        <div
          className="vn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !cancelling && setShowCancelConfirm(false)}
        >
          <div className="vn-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="vn-cancel-icon" aria-hidden="true">
              ×
            </div>
            <h2 className="vn-guest-title">
              Cancel Order #VN-{String(order._id).slice(-6).toUpperCase()}?
            </h2>
            <p className="vn-guest-subtitle">
              This action cannot be undone. Your shipment will be stopped and a
              full refund will be initiated.
            </p>

            <div className="vn-modal-meta">
              <div className="vn-modal-meta-row">
                <span>Refund amount</span>
                <strong>
                  ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="vn-modal-meta-row">
                <span>Refund destination</span>
                <strong>
                  {order.paymentMethod === "cod"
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
                onClick={() => setShowCancelConfirm(false)}
              >
                Keep Order
              </button>
              <button
                type="button"
                className="vn-pill-danger"
                disabled={cancelling}
                onClick={cancelOrder}
              >
                {cancelling ? "Cancelling..." : "Yes, Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Cancellation Success Modal */}
      {showCancelSuccess && (
        <div
          className="vn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCancelSuccess(false)}
        >
          <div className="vn-modal-card" onClick={(e) => e.stopPropagation()}>
            <span className="vn-status-pill cancelled">Cancelled</span>
            <h2 className="vn-guest-title">Your order has been cancelled</h2>
            <p className="vn-guest-subtitle">
              A confirmation email has been sent to your registered address.
            </p>

            <div className="vn-modal-meta">
              <div className="vn-modal-meta-row">
                <span>Refund amount</span>
                <strong>
                  ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="vn-modal-meta-row">
                <span>Refund status</span>
                <strong>Initiated · 3–5 days</strong>
              </div>
              <div className="vn-modal-meta-row">
                <span>Reference ID</span>
                <strong>#VN-{String(order._id).slice(-6).toUpperCase()}</strong>
              </div>
            </div>

            <div className="vn-modal-row-actions">
              <Link
                to="/products"
                className="vn-pill-outline"
                onClick={() => setShowCancelSuccess(false)}
              >
                Back to Shop
              </Link>
              <Link
                to="/orders"
                className="vn-pill-primary"
                onClick={() => setShowCancelSuccess(false)}
              >
                View My Orders
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
