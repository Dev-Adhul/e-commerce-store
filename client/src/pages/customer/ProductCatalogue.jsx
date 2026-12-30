import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest, getToken } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import Footer from "../../components/Footer";
import GuestModal from "../../components/GuestModal";

export default function ProductCatalogue() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [availability, setAvailability] = useState("");
  const [showGuestModal, setShowGuestModal] = useState(false);
  const { showToast } = useToast();

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const sortBy = params.get("sortBy") || "createdAt";
  const order = params.get("order") || "desc";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const page = Number(params.get("page")) || 1;

  const [minDraft, setMinDraft] = useState(minPrice);
  const [maxDraft, setMaxDraft] = useState(maxPrice);

  useEffect(() => {
    setMinDraft(minPrice);
    setMaxDraft(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    apiRequest("/categories")
      .then((data) => setCategories(data.categories || []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      const query = new URLSearchParams({
        page: String(page),
        limit: "9",
        sortBy,
        order
      });

      if (search.trim()) query.set("search", search.trim());
      if (category) query.set("category", category);
      if (minPrice) query.set("minPrice", minPrice);
      if (maxPrice) query.set("maxPrice", maxPrice);

      try {
        const data = await apiRequest(`/products?${query.toString()}`);
        if (!active) return;
        setProducts(data.products || []);
        setPagination(
          data.pagination || {
            page: 1,
            totalPages: 1,
            total: 0
          }
        );
        setError("");
      } catch (err) {
        if (active) setError(err.message || "Unable to load products.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, [page, search, category, sortBy, order, minPrice, maxPrice]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (!Object.prototype.hasOwnProperty.call(changes, "page")) {
      next.delete("page");
    }
    setParams(next);
  };

  const applyPriceFilter = (event) => {
    event.preventDefault();
    updateParams({ minPrice: minDraft, maxPrice: maxDraft });
  };

  const clearFilters = () => {
    setAvailability("");
    setMinDraft("");
    setMaxDraft("");
    setParams(new URLSearchParams());
  };

  const addToCart = async (productId) => {
    setError("");
    setNotice("");
    if (!getToken()) {
      setShowGuestModal(true);
      return;
    }
    try {
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 })
      });
      showToast("Added to cart.");
    } catch (err) {
      if (String(err.message || "").toLowerCase().includes("customer access")) {
        setShowGuestModal(true);
      } else {
        setError(err.message || "Unable to add product to cart.");
      }
    }
  };

  const addToWishlist = async (productId) => {
    setError("");
    setNotice("");
    if (!getToken()) {
      setShowGuestModal(true);
      return;
    }
    try {
      await apiRequest("/wishlist/items", {
        method: "POST",
        body: JSON.stringify({ productId })
      });
      showToast("Saved to wishlist.");
    } catch (err) {
      if (String(err.message || "").toLowerCase().includes("customer access")) {
        setShowGuestModal(true);
      } else {
        setError(err.message || "Unable to update wishlist.");
      }
    }
  };

  const visibleProducts = products.filter((product) => {
    if (availability === "in") return product.stock > 0;
    if (availability === "out") return product.stock <= 0;
    return true;
  });

  const totalCount = pagination.total || visibleProducts.length;
  const startItem = totalCount === 0 ? 0 : (page - 1) * 9 + 1;
  const endItem = Math.min(page * 9, totalCount);
  const totalPages = Math.max(pagination.totalPages || 1, 1);
  const activeCategoryName =
    categories.find((c) => c._id === category)?.name || "All products";

  return (
    <div className="vn-shop-shell">
      <main className="vn-shop-container">
        <div className="vn-breadcrumb">
          <Link to="/">Home</Link> / <span>Shop</span>
        </div>

        <div className="vn-shop-header">
          <h1>Parts for your next possibility.</h1>
          <p>
            Explore electronics, robotics, and everything you need to bring an idea to life.
          </p>
        </div>

        <div className="vn-shop-top-bar">
          <div className="vn-cat-pills" role="tablist" aria-label="Categories">
            <button
              type="button"
              className={`vn-cat-pill${!category ? " is-active" : ""}`}
              onClick={() => updateParams({ category: "" })}
            >
              All products
            </button>
            {categories.map((item) => (
              <button
                type="button"
                key={item._id}
                className={`vn-cat-pill${category === item._id ? " is-active" : ""}`}
                onClick={() => updateParams({ category: item._id })}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div className="vn-shop-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => updateParams({ search: e.target.value })}
              placeholder="Search Products"
              aria-label="Search products"
            />
          </div>
        </div>

        <div className="vn-shop-layout">
          <aside className="vn-shop-filters">
            <div className="vn-filters-head">
              <strong>Filters</strong>
              <button type="button" onClick={clearFilters}>
                Reset all
              </button>
            </div>

            <div className="vn-filter-group">
              <span className="vn-filter-title">CATEGORY</span>
              {categories.map((item) => (
                <label className="vn-filter-check" key={item._id}>
                  <input
                    type="checkbox"
                    checked={category === item._id}
                    onChange={() =>
                      updateParams({
                        category: category === item._id ? "" : item._id
                      })
                    }
                  />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>

            <form className="vn-filter-group" onSubmit={applyPriceFilter}>
              <span className="vn-filter-title">PRICE RANGE</span>
              <span className="vn-filter-sub">Choose your budget</span>
              <div className="vn-price-inputs">
                <label className="vn-price-box">
                  <span>Min</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="₹0"
                    value={minDraft}
                    onChange={(e) => setMinDraft(e.target.value)}
                  />
                </label>
                <label className="vn-price-box">
                  <span>Max</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="₹ -"
                    value={maxDraft}
                    onChange={(e) => setMaxDraft(e.target.value)}
                  />
                </label>
              </div>
              <button type="submit" className="vn-apply-price-btn">
                Apply price
              </button>
            </form>

            <div className="vn-filter-group">
              <span className="vn-filter-title">AVAILABILITY</span>
              <label className="vn-filter-check">
                <input
                  type="checkbox"
                  checked={availability === "in"}
                  onChange={() =>
                    setAvailability((prev) => (prev === "in" ? "" : "in"))
                  }
                />
                <span>In stock</span>
              </label>
              <label className="vn-filter-check">
                <input
                  type="checkbox"
                  checked={availability === "out"}
                  onChange={() =>
                    setAvailability((prev) => (prev === "out" ? "" : "out"))
                  }
                />
                <span>Out of stock</span>
              </label>
            </div>
          </aside>

          <section className="vn-shop-results">
            <div className="vn-results-head">
              <div>
                <h2>{activeCategoryName}</h2>
                <p>
                  Showing {startItem}–{endItem} of {totalCount} products
                </p>
              </div>

              <select
                className="vn-sort-select"
                value={`${sortBy}:${order}`}
                onChange={(e) => {
                  const [nextSort, nextOrder] = e.target.value.split(":");
                  updateParams({ sortBy: nextSort, order: nextOrder });
                }}
                aria-label="Sort products"
              >
                <option value="createdAt:desc">Newest arrivals</option>
                <option value="price:asc">Price: low to high</option>
                <option value="price:desc">Price: high to low</option>
                <option value="name:asc">Name: A–Z</option>
                <option value="name:desc">Name: Z–A</option>
              </select>
            </div>

            {error && <p className="store-error">{error}</p>}
            {notice && <p className="store-success">{notice}</p>}

            {loading ? (
              <div className="vn-card">Loading products...</div>
            ) : visibleProducts.length === 0 ? (
              <div className="vn-card empty-store">
                <h3>No products found</h3>
                <p>Try adjusting your search or filter selections.</p>
                <button
                  type="button"
                  className="vn-btn-primary"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="vn-product-grid">
                  {visibleProducts.map((product) => {
                    const isOut = product.stock <= 0;
                    const isLow = product.stock > 0 && product.stock <= 5;
                    const stockClass = isOut
                      ? "is-out"
                      : isLow
                      ? "is-low"
                      : "is-in";
                    const stockLabel = isOut
                      ? "Out of stock"
                      : isLow
                      ? `Only ${product.stock} left`
                      : "In stock";

                    return (
                      <article className="vn-prod-card" key={product._id}>
                        <Link
                          to={`/products/${product._id}`}
                          className="vn-prod-img-wrap"
                        >
                          {product.discountPercent > 0 && (
                            <span className="vn-discount-badge">
                              -{product.discountPercent}%
                            </span>
                          )}
                          {product.images?.[0] ? (
                            <img src={product.images[0]} alt={product.name} />
                          ) : (
                            <span className="vn-prod-no-img">No image</span>
                          )}
                        </Link>

                        <div className="vn-prod-body">
                          <span className="vn-prod-cat">
                            {product.category?.name || product.brand || "ELECTRONICS"}
                          </span>

                          <Link
                            to={`/products/${product._id}`}
                            className="vn-prod-title"
                          >
                            {product.name}
                          </Link>

                          <div className="vn-prod-price-row">
                            <strong>
                              ₹{Number(product.price).toLocaleString("en-IN")}
                            </strong>
                            {product.mrp && product.mrp > product.price && (
                              <span className="vn-prod-mrp">
                                ₹{Number(product.mrp).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>

                          <div className={`vn-stock-dot ${stockClass}`}>
                            <span />
                            {stockLabel}
                          </div>

                          <div className="vn-prod-actions">
                            <button
                              type="button"
                              className="vn-prod-cart-btn"
                              disabled={isOut}
                              onClick={() => addToCart(product._id)}
                            >
                              {isOut ? "Notify me" : "Add to Cart"}
                            </button>
                            <button
                              type="button"
                              className="vn-prod-wish-btn"
                              onClick={() => addToWishlist(product._id)}
                              aria-label="Add to wishlist"
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />
                              </svg>
                              Wishlist
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="vn-shop-pagination">
                  <span className="vn-page-range">
                    Showing {startItem}–{endItem} of {totalCount} products
                  </span>

                  <div className="vn-page-buttons">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => updateParams({ page: page - 1 })}
                    >
                      ← Previous
                    </button>

                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                      (num) => (
                        <button
                          type="button"
                          key={num}
                          className={num === page ? "is-active" : ""}
                          onClick={() => updateParams({ page: num })}
                        >
                          {num}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => updateParams({ page: page + 1 })}
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
      <Footer />
      <GuestModal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
      />
    </div>
  );
}
