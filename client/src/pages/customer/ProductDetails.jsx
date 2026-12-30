import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, getAuthUser, getToken } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import GuestModal from "../../components/GuestModal";
import Footer from "../../components/Footer";

export default function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showGuestModal, setShowGuestModal] = useState(false);
  const { showToast } = useToast();

  const user = getToken() ? getAuthUser() : null;
  const isCustomer = Boolean(user && user.role === "user");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        const data = await apiRequest(`/products/${productId}`);
        if (!active) return;
        setProduct(data.product);
        setActiveImage(data.product.images?.[0] || "");
        setQuantity(1);
        setError("");
      } catch (err) {
        if (active) setError(err.message || "Unable to load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [productId]);

  const handleAddToCart = async () => {
    setError("");
    setMessage("");
    if (!isCustomer) {
      setShowGuestModal(true);
      return;
    }
    try {
      setBusy(true);
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity })
      });
      showToast("Product added to your cart.");
    } catch (err) {
      setError(err.message || "Unable to add product to cart.");
    } finally {
      setBusy(false);
    }
  };

  const handleBuyNow = async () => {
    setError("");
    setMessage("");
    if (!isCustomer) {
      setShowGuestModal(true);
      return;
    }
    if (!product || product.stock < 1) return;
    try {
      setBusy(true);
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity })
      });
      navigate("/checkout");
    } catch (err) {
      setError(err.message || "Unable to proceed to checkout.");
    } finally {
      setBusy(false);
    }
  };

  const handleWishlist = async () => {
    setError("");
    setMessage("");
    if (!isCustomer) {
      setShowGuestModal(true);
      return;
    }
    try {
      await apiRequest("/wishlist/items", {
        method: "POST",
        body: JSON.stringify({ productId })
      });
      showToast("Saved to your wishlist.");
    } catch (err) {
      setError(err.message || "Unable to update wishlist.");
    }
  };

  return (
    <div className="vn-pd-shell">
      <main className="vn-pd-container">
        {loading ? (
          <div className="vn-card">Loading product...</div>
        ) : !product ? (
          <div className="vn-card empty-store">
            <h2>Product unavailable</h2>
            <p>{error || "This product could not be found."}</p>
            <Link to="/products" className="vn-btn-primary">
              Back to Shop
            </Link>
          </div>
        ) : (
          <>
            <div className="vn-breadcrumb">
              <Link to="/">Home</Link> / <Link to="/products">Shop</Link> /{" "}
              {product.category?.name && (
                <>
                  <Link to={`/products?category=${product.category._id}`}>
                    {product.category.name}
                  </Link>{" "}
                  /{" "}
                </>
              )}
              <span>{product.name}</span>
            </div>

            <div className="vn-pd-grid">
              <div>
                <div className="vn-pd-main-img">
                  {product.discountPercent > 0 && (
                    <span className="vn-pd-badge">
                      −{product.discountPercent}%
                    </span>
                  )}
                  {activeImage ? (
                    <img src={activeImage} alt={product.name} />
                  ) : (
                    <span className="vn-prod-no-img">No image</span>
                  )}
                </div>

                {product.images?.length > 1 && (
                  <div className="vn-pd-thumbs">
                    {product.images.map((img, idx) => (
                      <button
                        type="button"
                        key={`${img}-${idx}`}
                        className={`vn-pd-thumb${activeImage === img ? " is-active" : ""}`}
                        onClick={() => setActiveImage(img)}
                        aria-label={`View image ${idx + 1}`}
                      >
                        <img src={img} alt={`${product.name} ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <section className="vn-pd-info">
                <h1>{product.name}</h1>
                <p className="vn-pd-lead">
                  {product.description?.slice(0, 140)}
                  {product.description?.length > 140 ? "..." : ""}
                </p>

                <div className="vn-pd-rating">
                  <span className="vn-stars" aria-hidden="true">
                    ★★★★★
                  </span>
                  <span>(4.8 / 5)</span>
                  {product.sku && <span> · SKU: {product.sku}</span>}
                </div>

                <div className="vn-pd-price-row">
                  <strong>
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </strong>
                  {product.mrp && product.mrp > product.price && (
                    <span className="vn-pd-mrp">
                      ₹{Number(product.mrp).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <div className="vn-pd-stock-row">
                  <div className="vn-qty-pill">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={quantity >= product.stock}
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, q + 1))
                      }
                    >
                      +
                    </button>
                  </div>

                  <span
                    className={`vn-pd-stock-label${product.stock < 1 ? " is-out" : ""}`}
                  >
                    ●{" "}
                    {product.stock > 0
                      ? product.stock <= 5
                        ? `Only ${product.stock} left`
                        : "In stock"
                      : "Out of stock"}
                  </span>
                </div>

                <div className="vn-pd-action-row">
                  <button
                    type="button"
                    className="vn-pd-buy-btn"
                    disabled={busy || product.stock < 1}
                    onClick={handleBuyNow}
                  >
                    Buy now
                  </button>
                  <button
                    type="button"
                    className="vn-pd-cart-btn"
                    disabled={busy || product.stock < 1}
                    onClick={handleAddToCart}
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    className="vn-pd-wish-btn"
                    onClick={handleWishlist}
                    aria-label="Add to wishlist"
                    title="Add to wishlist"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />
                    </svg>
                  </button>
                </div>

                {message && <p className="store-success">{message}</p>}
                {error && <p className="store-error">{error}</p>}

                <div className="vn-pd-pills">
                  <span className="vn-pd-pill">7 days return policy</span>
                  <span className="vn-pd-pill">Pay on delivery</span>
                </div>

                <div className="vn-pd-section">
                  <h2>Product Description</h2>
                  <p>{product.description}</p>

                  <h2>Key Features</h2>
                  <ul className="vn-pd-features">
                    <li>Quality-tested components ready for prototyping</li>
                    <li>
                      {product.brand
                        ? `Genuine ${product.brand} hardware`
                        : "VoltNest verified electronics"}
                    </li>
                    <li>Secure checkout with order tracking &amp; invoice</li>
                  </ul>
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <Footer />
      <GuestModal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
      />
    </div>
  );
}
