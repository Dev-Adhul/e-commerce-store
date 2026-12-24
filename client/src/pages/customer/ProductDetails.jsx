
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest, getToken } from "../../services/api";

export default function ProductDetails() {
  const { productId } = useParams();

  const [product, setProduct] = useState(null);
  const [image, setImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        const data = await apiRequest(`/products/${productId}`);
        if (!active) return;
        setProduct(data.product);
        setImage(data.product.images?.[0] || "");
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

  const addCart = async () => {
    setError("");
    setMessage("");

    if (!getToken()) {
      setError("Please sign in before adding products to your cart.");
      return;
    }

    try {
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity })
      });
      setMessage("Product added to your cart.");
    } catch (err) {
      setError(err.message);
    }
  };

  const addWishlist = async () => {
    setError("");
    setMessage("");

    if (!getToken()) {
      setError("Please sign in before adding products to your wishlist.");
      return;
    }

    try {
      await apiRequest("/wishlist/items", {
        method: "POST",
        body: JSON.stringify({ productId })
      });
      setMessage("Product added to your wishlist.");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <main className="store-page">Loading product...</main>;
  }

  if (!product) {
    return (
      <main className="store-page">
        <p className="store-error">{error || "Product not found."}</p>
        <Link to="/products">← Back to products</Link>
      </main>
    );
  }

  const available = product.stock > 0;

  return (
    <main className="product-details-page">
      <div className="product-breadcrumb">
        <Link to="/">Home</Link> / <Link to="/products">Products</Link> /
        <span>{product.name}</span>
      </div>

      <div className="product-details-layout">
        <section className="product-gallery">
          <div className="product-main-image">
            {image ? (
              <img src={image} alt={product.name} />
            ) : (
              <span>Product image unavailable</span>
            )}
          </div>

          {product.images?.length > 1 && (
            <div className="product-image-thumbnails">
              {product.images.map((src, index) => (
                <button
                  className={image === src ? "selected" : ""}
                  key={`${src}-${index}`}
                  onClick={() => setImage(src)}
                >
                  <img src={src} alt={`${product.name} view ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="product-information">
          <p className="eyebrow">
            {product.category?.name || product.brand || "VOLT NEST"}
          </p>

          <h1>{product.name}</h1>

          {product.sku && (
            <p className="product-sku">SKU: {product.sku}</p>
          )}

          <div className="product-detail-price">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </div>

          <p className="product-description">{product.description}</p>

          <div className={`product-availability ${available ? "available" : "unavailable"}`}>
            <span className="availability-dot" />
            {available ? `${product.stock} units available` : "Currently out of stock"}
          </div>

          {available && (
            <div className="product-purchase">
              <label htmlFor="product-quantity">Quantity</label>
              <input
                id="product-quantity"
                type="number"
                min="1"
                max={product.stock}
                value={quantity}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setQuantity(Math.max(1, Math.min(product.stock, value || 1)));
                }}
              />

              <button onClick={addCart}>Add to cart</button>
              <button className="wishlist-detail-button" onClick={addWishlist}>
                ♡ Add to wishlist
              </button>
            </div>
          )}

          {message && <p className="store-success">{message}</p>}
          {error && <p className="store-error">{error}</p>}

          <div className="product-detail-benefits">
            <div><strong>✓</strong><span>Quality components</span></div>
            <div><strong>✓</strong><span>Secure checkout</span></div>
            <div><strong>✓</strong><span>Order tracking</span></div>
          </div>
        </section>
      </div>
    </main>
  );
}
