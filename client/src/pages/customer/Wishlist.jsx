import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWishlist = async () => {
    try {
      const data = await apiRequest("/wishlist");
      setItems(data.items || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load wishlist.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const removeItem = async (productId) => {
    setError("");
    setMessage("");
    try {
      await apiRequest(`/wishlist/items/${productId}`, { method: "DELETE" });
      await loadWishlist();
    } catch (err) {
      setError(err.message || "Unable to remove item.");
    }
  };

  const addToCart = async (productId) => {
    setError("");
    setMessage("");
    try {
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 })
      });
      setMessage("Item moved to your shopping cart.");
      await loadWishlist();
    } catch (err) {
      setError(err.message || "Unable to add item to cart.");
    }
  };

  return (
    <section>
      <div className="vn-breadcrumb">
        <Link to="/">Home</Link> / <span>Wishlist</span>
      </div>

      <div className="vn-page-head">
        <div>
          <h1>Wishlist</h1>
          <p className="vn-page-subtitle">
            Keep track of products you want to buy later.
          </p>
        </div>
      </div>

      {error && <p className="store-error">{error}</p>}
      {message && <p className="store-success">{message}</p>}

      {loading ? (
        <div className="vn-card">Loading wishlist...</div>
      ) : items.length === 0 ? (
        <div className="vn-card empty-store">
          <h2>Your wishlist is empty</h2>
          <p>Save kits and components you want to revisit later.</p>
          <Link className="vn-btn-primary" to="/products">
            Explore products
          </Link>
        </div>
      ) : (
        <div className="vn-list-stack">
          {items.map((product) => (
            <article className="vn-item-card" key={product._id}>
              <div className="vn-item-left">
                <Link
                  to={`/products/${product._id}`}
                  className="vn-item-thumb"
                >
                  {product.images?.[0] ? (
                    <img src={product.images[0]} alt={product.name} />
                  ) : (
                    <span>No image</span>
                  )}
                </Link>

                <div className="vn-item-meta">
                  <h3>
                    <Link to={`/products/${product._id}`}>{product.name}</Link>
                  </h3>
                  <p className="vn-item-cat">
                    {product.category?.name || "ELECTRONICS"}
                  </p>

                  <div className="vn-item-actions">
                    <button
                      type="button"
                      className="vn-btn-primary"
                      disabled={product.stock < 1}
                      onClick={() => addToCart(product._id)}
                    >
                      {product.stock < 1 ? "Out of Stock" : "Add to Cart"}
                    </button>
                    <button
                      type="button"
                      className="vn-btn-danger-link"
                      onClick={() => removeItem(product._id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>

              <div className="vn-item-right">
                <span className="vn-item-price">
                  ₹{Number(product.price).toLocaleString("en-IN")}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
