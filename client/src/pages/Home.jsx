
import heroPic1 from "../assets/HeroPic1.jpg";
import heroPic2 from "../assets/HeroPic2.jpg";
import heroPic3 from "../assets/HeroPic3.jpg";
import heroPic4 from "../assets/HeroPic4.jpg";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

const formatPrice = (price) =>
  `₹${Number(price || 0).toLocaleString("en-IN")}`;

const heroImages = [
  { src: heroPic1, alt: "Electronic circuit board" },
  { src: heroPic2, alt: "Electronics engineering workspace" },
  { src: heroPic3, alt: "Electronic components and development tools" },
  { src: heroPic4, alt: "Electronics project setup" }
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([
      apiRequest("/products?limit=4&sortBy=createdAt&order=desc"),
      apiRequest("/categories")
    ])
      .then(([productData, categoryData]) => {
        if (!active) return;
        setProducts(productData.products || []);
        setCategories(categoryData.categories || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const showPreviousSlide = () => {
    setActiveSlide((current) =>
      (current - 1 + heroImages.length) % heroImages.length
    );
  };

  const showNextSlide = () => {
    setActiveSlide((current) =>
      (current + 1) % heroImages.length
    );
  };

  return (
    <main className="vn-home">
      <section className="vn-hero">
        <div className="vn-hero-copy">
          <p className="vn-eyebrow">BUILD. EXPERIMENT. DISCOVER.</p>
          <span className="vn-hero-arrow">→</span>
          <h1>Turn your ideas into reality.</h1>
          <p className="vn-hero-description">
            Discover robotics kits, electronic components and development
            boards to bring your projects to life.
          </p>

          <div className="vn-hero-actions">
            <Link to="/products" className="vn-button vn-button-primary">
              Explore products
            </Link>
            <a href="#vn-categories" className="vn-button vn-button-light">
              Browse categories
            </a>
          </div>

          <small>Find the right tools for your next creation.</small>
        </div>

        <div className="vn-hero-visual">
          <div className="vn-hero-carousel">
            {heroImages.map((image, index) => (
              <img
                key={image.src}
                src={image.src}
                alt={image.alt}
                className={`vn-hero-slide ${
                  activeSlide === index ? "active" : ""
                }`}
                aria-hidden={activeSlide !== index}
              />
            ))}

            <button
              type="button"
              className="vn-carousel-arrow vn-carousel-prev"
              onClick={showPreviousSlide}
              aria-label="Previous image"
            >
              &#8592;
            </button>

            <button
              type="button"
              className="vn-carousel-arrow vn-carousel-next"
              onClick={showNextSlide}
              aria-label="Next image"
            >
              &#8594;
            </button>

            <div className="vn-carousel-indicators">
              {heroImages.map((image, index) => (
                <button
                  key={image.src}
                  type="button"
                  className={`vn-carousel-dot ${
                    activeSlide === index ? "active" : ""
                  }`}
                  onClick={() => setActiveSlide(index)}
                  aria-label={`Go to image ${index + 1}`}
                  aria-current={activeSlide === index ? "true" : undefined}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="vn-section" id="vn-categories">
        <div className="vn-section-heading">
          <div>
            <h2>What will you build next?</h2>
            <p>Find the right components for your next idea.</p>
          </div>
          <Link to="/products">Explore all categories →</Link>
        </div>

        {categories.length > 0 ? (
          <div className="vn-category-grid">
            {categories.filter((category) => category.isActive !== false)
              .slice(0, 4)
              .map((category, index) => (
                <Link
                  to={`/products?category=${category._id}`}
                  className="vn-category-card"
                  key={category._id}
                >
                  <span>0{index + 1}</span>
                  <strong>{category.name}</strong>
                  <small>{category.description || "Explore the collection"}</small>
                  <b>↗</b>
                </Link>
              ))}
          </div>
        ) : (
          <div className="vn-empty">
            Categories will appear here when added by the admin.
          </div>
        )}
      </section>

      <section className="vn-section vn-products-section">
        <div className="vn-section-heading">
          <div>
            <h2>Start small. Build something great.</h2>
            <p>Explore products for your next hands-on project.</p>
          </div>
          <Link to="/products">Shop all kits →</Link>
        </div>

        {error && <p className="vn-error">{error}</p>}

        {loading ? (
          <div className="vn-empty">Loading products...</div>
        ) : products.length > 0 ? (
          <div className="vn-product-grid">
            {products.slice(0, 4).map((product) => (
              <article className="vn-product-card" key={product._id}>
                <Link
                  to={`/products/${product._id}`}
                  className="vn-product-image"
                >
                  {product.images?.[0] ? (
                    <img src={product.images[0]} alt={product.name} />
                  ) : (
                    <span>No image available</span>
                  )}
                  {product.discountPrice > 0 && (
                    <span className="vn-product-tag">OFFER</span>
                  )}
                </Link>

                <div className="vn-product-info">
                  <small>{product.category?.name || "ELECTRONICS"}</small>
                  <Link to={`/products/${product._id}`}>
                    <h3>{product.name}</h3>
                  </Link>
                  <strong>{formatPrice(product.discountPrice || product.price)}</strong>
                  <Link
                    to={`/products/${product._id}`}
                    className="vn-product-link"
                  >
                    View product →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="vn-empty">
            No products are available yet. Add products through the Admin Panel.
          </div>
        )}
      </section>

      <section className="vn-promo">
        <div className="vn-promo-copy">
          <small>VOLT NEST COLLECTION</small>
          <h2>Your next project starts here.</h2>
          <p>Discover the essentials for your next build.</p>
          <Link to="/products" className="vn-button vn-button-dark">
            Explore products →
          </Link>
        </div>
        <img
          src="https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=1200&q=85"
          alt="Electronic components and wires"
        />
      </section>

      <footer className="vn-footer">
        <div className="vn-footer-main">
          <div>
            <strong className="vn-footer-logo">voltnest</strong>
            <p>Tools for curious minds.<br />Possibilities for every creation.</p>
          </div>

          <div>
            <strong>SHOP</strong>
            <Link to="/products">All products</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Shopping cart</Link>
          </div>

          <div>
            <strong>ACCOUNT</strong>
            <Link to="/profile">My profile</Link>
            <Link to="/orders">My orders</Link>
            <Link to="/login">Sign in</Link>
          </div>

          <div>
            <strong>SUPPORT</strong>
            <Link to="/orders">Order tracking</Link>
            <Link to="/addresses">Delivery addresses</Link>
          </div>
        </div>

        <div className="vn-footer-bottom">
          <span>© 2026 VoltNest. All rights reserved.</span>
          <span>Privacy policy&nbsp;&nbsp;&nbsp; Terms & conditions</span>
        </div>
      </footer>
    </main>
  );
}
