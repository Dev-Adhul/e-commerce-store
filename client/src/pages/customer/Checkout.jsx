import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../services/api";
import Footer from "../../components/Footer";

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function Checkout() {
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [addressId, setAddressId] = useState("");
  const [method, setMethod] = useState("cod");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      apiRequest("/users/profile"),
      apiRequest("/checkout/summary")
    ])
      .then(([u, s]) => {
        setProfile(u.user);
        setSummary(s);
        const addresses = u.user.addresses || [];
        setAddressId(
          addresses.find((a) => a.isDefault)?._id || addresses[0]?._id || ""
        );
      })
      .catch((err) => setError(err.message || "Unable to load checkout."));
  }, []);

  const payWithRazorpay = async (orderId) => {
    const ready = await loadRazorpay();
    if (!ready) {
      throw new Error(
        "Unable to load Razorpay Checkout. Check your internet connection."
      );
    }

    const data = await apiRequest("/payments/razorpay/order", {
      method: "POST",
      body: JSON.stringify({ orderId })
    });

    return new Promise((resolve, reject) => {
      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: "VoltNest",
        description: "Order payment",
        order_id: data.id,
        handler: async (response) => {
          try {
            await apiRequest("/payments/razorpay/verify", {
              method: "POST",
              body: JSON.stringify({ ...response, orderId })
            });
            resolve(true);
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () =>
            reject(
              new Error(
                "Payment window closed. Your order remains pending; you can retry payment from My Orders."
              )
            )
        },
        theme: { color: "#14362d" }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", (r) =>
        reject(
          new Error(
            r.error?.description ||
              "Payment failed. You can retry from My Orders."
          )
        )
      );
      razorpay.open();
    });
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setError("");
    if (!addressId) {
      setError("Please add or select a delivery address.");
      return;
    }

    setBusy(true);
    try {
      const result = await apiRequest("/checkout/orders", {
        method: "POST",
        body: JSON.stringify({ addressId, paymentMethod: method })
      });
      if (method === "razorpay") {
        await payWithRazorpay(result.order._id);
      }
      navigate(`/orders/${result.order._id}`);
    } catch (err) {
      setError(err.message || "Unable to place order.");
    } finally {
      setBusy(false);
    }
  };

  const addresses = profile?.addresses || [];
  const items = summary?.items || [];

  return (
    <div className="vn-store-shell">
      <main className="vn-store-container">
        <div className="vn-breadcrumb">
          <Link to="/">Home</Link> / <Link to="/cart">Shopping Cart</Link> /{" "}
          <span>Checkout</span>
        </div>

        <div className="vn-page-head">
          <div>
            <h1>Checkout</h1>
            <p className="vn-page-subtitle">
              Confirm your delivery address and payment method.
            </p>
          </div>
        </div>

        {!summary || !profile ? (
          <div className="vn-card">
            {error ? <p className="store-error">{error}</p> : "Loading checkout..."}
          </div>
        ) : (
          <form className="vn-two-col" onSubmit={placeOrder}>
            <div className="vn-list-stack">
              <section className="vn-card">
                <div className="vn-summary-head">
                  <h2>Shipping Address</h2>
                  <Link to="/addresses" className="vn-btn-outline">
                    Manage Addresses
                  </Link>
                </div>

                {addresses.length === 0 ? (
                  <p>
                    No saved addresses.{" "}
                    <Link to="/addresses">Add an address</Link>
                  </p>
                ) : (
                  <div className="vn-list-stack">
                    {addresses.map((addr) => (
                      <label
                        className="address-choice"
                        key={addr._id}
                      >
                        <input
                          type="radio"
                          name="address"
                          value={addr._id}
                          checked={addressId === addr._id}
                          onChange={() => setAddressId(addr._id)}
                        />
                        <div>
                          <strong>{addr.fullName}</strong>{" "}
                          {addr.isDefault && (
                            <span className="vn-status-pill">Default</span>
                          )}
                          <div>
                            {addr.street}, {addr.city}, {addr.state}{" "}
                            {addr.postalCode}
                          </div>
                          <div>Phone: {addr.phone}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </section>

              {items.length > 0 && (
                <section className="vn-card">
                  <div className="vn-summary-head">
                    <h2>Items ({items.length})</h2>
                  </div>
                  <div className="vn-list-stack">
                    {items.map((item) => (
                      <div className="vn-item-card" key={item.productId}>
                        <div className="vn-item-left">
                          <div className="vn-item-thumb">
                            {item.image ? (
                              <img src={item.image} alt={item.name} />
                            ) : (
                              <span>No image</span>
                            )}
                          </div>
                          <div className="vn-item-meta">
                            <h3>{item.name}</h3>
                            <p className="vn-item-cat">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <div className="vn-item-right">
                          <span className="vn-item-price">
                            ₹{Number(item.lineTotal).toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="vn-summary-card">
              <div className="vn-summary-head">
                <h2>Order summary</h2>
              </div>

              <div className="vn-summary-row">
                <span>Subtotal</span>
                <strong>
                  ₹{Number(summary.subtotal).toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="vn-summary-row">
                <span>Shipping</span>
                <strong>
                  {summary.shipping === 0
                    ? "Free"
                    : `₹${Number(summary.shipping).toLocaleString("en-IN")}`}
                </strong>
              </div>
              <div className="vn-summary-row">
                <span>Tax</span>
                <strong>₹{Number(summary.tax).toLocaleString("en-IN")}</strong>
              </div>

              <div className="vn-summary-total">
                <span>Total</span>
                <span>₹{Number(summary.total).toLocaleString("en-IN")}</span>
              </div>

              <div className="vn-info-section">
                <h2>Payment</h2>
                <div className="vn-pay-pills">
                  <button
                    type="button"
                    className={`vn-pay-pill${method === "cod" ? " is-selected" : ""}`}
                    onClick={() => setMethod("cod")}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    className={`vn-pay-pill${method === "razorpay" ? " is-selected" : ""}`}
                    onClick={() => setMethod("razorpay")}
                  >
                    Razorpay Online
                  </button>
                </div>
              </div>

              {error && <p className="store-error">{error}</p>}

              <div className="vn-summary-actions">
                <button
                  type="submit"
                  className="vn-btn-primary"
                  disabled={busy || addresses.length === 0}
                >
                  {busy
                    ? "Processing..."
                    : method === "cod"
                    ? "Place Order"
                    : "Pay with Razorpay"}
                </button>
                <Link to="/products" className="vn-btn-outline">
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
