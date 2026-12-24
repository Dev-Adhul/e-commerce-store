import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="vn-footer">
      <div className="vn-footer-inner">
        <div>
          <strong className="vn-footer-brand">VoltNest</strong>
          <p className="vn-footer-tagline">
            Tools for curious minds. Possibilities for every classroom.
          </p>
        </div>

        <div className="vn-footer-links">
          <Link to="/products">Shop</Link>
          <Link to="/orders">Orders</Link>
          <Link to="/wishlist">Wishlist</Link>
        </div>
      </div>
    </footer>
  );
}
