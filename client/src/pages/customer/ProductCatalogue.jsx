
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../../services/api";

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

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const sortBy = params.get("sortBy") || "createdAt";
  const order = params.get("order") || "desc";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const page = Number(params.get("page")) || 1;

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
        limit: "12",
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
        setPagination(data.pagination || {
          page: 1,
          totalPages: 1,
          total: 0
        });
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

  const clearFilters = () => setParams(new URLSearchParams());

  return (
    <main className="catalogue-page">
      <div className="catalogue-heading">
        <div>
          <p className="eyebrow">HOME / SHOP</p>
          <h1>Parts for your next possibility.</h1>
          <p>
            Explore electronics, robotics, and components to bring your ideas to life.
          </p>
        </div>
      </div>

      <div className="catalogue-toolbar">
        <div className="catalogue-search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => updateParams({ search: e.target.value })}
            placeholder="Search products..."
          />
        </div>

        <select
          value={`${sortBy}:${order}`}
          onChange={(e) => {
            const [nextSort, nextOrder] = e.target.value.split(":");
            updateParams({ sortBy: nextSort, order: nextOrder });
          }}
        >
          <option value="createdAt:desc">Newest arrivals</option>
          <option value="price:asc">Price: low to high</option>
          <option value="price:desc">Price: high to low</option>
          <option value="name:asc">Name: A–Z</option>
          <option value="name:desc">Name: Z–A</option>
        </select>
      </div>

      <div className="catalogue-layout">
        <aside className="catalogue-filters">
          <div className="filter-heading">
            <strong>Filters</strong>
            <button onClick={clearFilters}>Reset all</button>
          </div>

          <div className="filter-section">
            <strong>Categories</strong>
            <label>
              <input
                type="radio"
                name="category"
                checked={!category}
                onChange={() => updateParams({ category: "" })}
              />
              All products
            </label>
            {categories.map((item) => (
              <label key={item._id}>
                <input
                  type="radio"
                  name="category"
                  checked={category === item._id}
                  onChange={() => updateParams({ category: item._id })}
                />
                {item.name}
              </label>
            ))}
          </div>

          <div className="filter-section">
            <strong>Price range (₹)</strong>
            <input
              type="number"
              min="0"
              placeholder="Minimum"
              value={minPrice}
              onChange={(e) => updateParams({ minPrice: e.target.value })}
            />
            <input
              type="number"
              min="0"
              placeholder="Maximum"
              value={maxPrice}
              onChange={(e) => updateParams({ maxPrice: e.target.value })}
            />
          </div>

          <button className="filter-reset-button" onClick={clearFilters}>
            Clear filters
          </button>
        </aside>

        <section className="catalogue-results">
          <div className="catalogue-results-heading">
            <div>
              <h2>All products</h2>
              <p>{pagination.total || 0} products found</p>
            </div>
            <span>Page {pagination.page || 1} of {pagination.totalPages || 1}</span>
          </div>

          {error && <p className="store-error">{error}</p>}

          {loading ? (
            <div className="catalogue-message">Loading products...</div>
          ) : products.length ? (
            <>
              <div className="catalogue-grid">
                {products.map((product) => (
                  <article className="catalogue-card" key={product._id}>
                    <Link
                      to={`/products/${product._id}`}
                      className="catalogue-product-image"
                    >
                      {product.images?.[0] ? (
                        <img src={product.images[0]} alt={product.name} />
                      ) : (
                        <span>No image</span>
                      )}
                    </Link>

                    <div className="catalogue-product-info">
                      <small>
                        {product.category?.name || product.brand || "Electronics"}
                      </small>
                      <Link to={`/products/${product._id}`}>
                        <h3>{product.name}</h3>
                      </Link>
                      <strong>
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </strong>
                      <p className={product.stock > 0 ? "stock-in" : "stock-out"}>
                        {product.stock > 0
                          ? `${product.stock} available`
                          : "Out of stock"}
                      </p>
                      <Link
                        className="catalogue-view-button"
                        to={`/products/${product._id}`}
                      >
                        View product →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              <div className="catalogue-pagination">
                <button
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: page - 1 })}
                >
                  ← Previous
                </button>
                <span>{page} / {pagination.totalPages || 1}</span>
                <button
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => updateParams({ page: page + 1 })}
                >
                  Next →
                </button>
              </div>
            </>
          ) : (
            <div className="catalogue-message">
              <h3>No products found</h3>
              <p>Try changing your search or filters.</p>
              <button onClick={clearFilters}>Clear filters</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
