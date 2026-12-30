import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../services/api";
import Footer from "../../components/Footer";

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponNote, setCouponNote] = useState("");
  const [couponError, setCouponError] = useState(false);
  const navigate = useNavigate();

  const applyCoupon = (event) => {
    event.preventDefault();
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setCouponError(true);
      setCouponNote("Enter a coupon code.");
      return;
    }
    const subtotal = Number(cart?.subtotal || 0);
    if (code === "VOLTNEST10" || code === "SAVE10") {
      setDiscount(Math.round(subtotal * 0.1));
      setCouponError(false);
      setCouponNote(`Coupon ${code} applied (10% off preview).`);
    } else {
      setDiscount(0);
      setCouponError(true);
      setCouponNote("Invalid coupon code. Try VOLTNEST10.");
    }
  };

  const loadCart = async () => {
    try {
      const data = await apiRequest("/cart");
      setCart(data.cart);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load cart.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const updateQuantity = async (productId, quantity) => {
    try {
      await apiRequest(`/cart/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity })
      });
      await loadCart();
    } catch (err) {
      setError(err.message || "Unable to update quantity.");
    }
  };

  const removeItem = async (productId) => {
    try {
      await apiRequest(`/cart/items/${productId}`, { method: "DELETE" });
      await loadCart();
    } catch (err) {
      setError(err.message || "Unable to remove item.");
    }
  };

  const items = cart?.items || [];
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="vn-store-shell">
      <main className="vn-store-container">
        <div className="vn-breadcrumb">
          <Link to="/">Home</Link> / <span>Shopping Cart</span>
        </div>

        <div className="vn-page-head">
          <div>
            <h1>Shopping Cart</h1>
            <p className="vn-page-subtitle">
              Review your items before proceeding to checkout.
            </p>
          </div>
        </div>

        {error && <p className="store-error">{error}</p>}

        {loading ? (
          <div className="vn-card">Loading cart...</div>
        ) : items.length === 0 ? (
          <div className="vn-card empty-store">
            <h2>Your cart is empty</h2>
            <p>Find something useful for your next project.</p>
            <Link className="vn-btn-primary" to="/products">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="vn-two-col">
            <div className="vn-list-stack">
              {items.map((item) => (
                <article className="vn-item-card" key={item.productId}>
                  <div className="vn-item-left">
                    <Link
                      to={`/products/${item.productId}`}
                      className="vn-item-thumb"
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <span>No image</span>
                      )}
                    </Link>

                    <div className="vn-item-meta">
                      <h3>
                        <Link to={`/products/${item.productId}`}>
                          {item.name}
                        </Link>
                      </h3>
                      <p className="vn-item-cat">
                        {item.categoryName || "ELECTRONICS"}
                      </p>

                      <div className="vn-item-actions">
                        <div className="vn-qty-pill">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity - 1)
                            }
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={item.quantity >= item.stock}
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity + 1)
                            }
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="vn-btn-danger-link"
                          onClick={() => removeItem(item.productId)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="vn-item-right">
                    <span className="vn-item-price">
                      ₹{Number(item.lineTotal).toLocaleString("en-IN")}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            <aside className="vn-summary-card">
              <div className="vn-summary-head">
                <h2>Order summary</h2>
                <span className="vn-page-subtitle">
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="vn-summary-row">
                <span>Subtotal</span>
                <strong>₹{Number(cart.subtotal).toLocaleString("en-IN")}</strong>
              </div>
              <div className="vn-summary-row">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <form className="vn-coupon-box" onSubmit={applyCoupon}>
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="Have a coupon code?"
                  aria-label="Coupon code"
                />
                <button type="submit">Apply</button>
              </form>
              {couponNote && (
                <p
                  className={`vn-coupon-note${couponError ? " is-error" : ""}`}
                >
                  {couponNote}
                </p>
              )}

              {discount > 0 && (
                <div className="vn-summary-row">
                  <span>Discount</span>
                  <strong>−₹{discount.toLocaleString("en-IN")}</strong>
                </div>
              )}

              <div className="vn-summary-total">
                <span>Total</span>
                <span>
                  ₹{Math.max(Number(cart.subtotal) - discount, 0).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="vn-summary-actions">
                <button
                  type="button"
                  className="vn-btn-primary"
                  onClick={() => navigate("/checkout")}
                >
                  Checkout →
                </button>
                <Link to="/products" className="vn-btn-outline">
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
