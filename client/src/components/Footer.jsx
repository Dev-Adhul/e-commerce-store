import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="vn-footer">
      <div className="vn-footer-inner">
        <div>
          <strong className="vn-footer-brand">voltnest</strong>
          <p className="vn-footer-tagline">
            Tools for curious minds. Possibilities for every classroom.
          </p>
        </div>

        <div className="vn-footer-col">
          <h4>Shop</h4>
          <Link to="/products">All products</Link>
          <Link to="/cart">Shopping cart</Link>
          <Link to="/wishlist">Wishlist</Link>
        </div>

        <div className="vn-footer-col">
          <h4>Account</h4>
          <Link to="/profile">My profile</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/addresses">Addresses</Link>
        </div>

        <div className="vn-footer-col">
          <h4>Support</h4>
          <Link to="/orders">Track order</Link>
          <Link to="/orders">Returns &amp; refunds</Link>
          <Link to="/products">Project guides</Link>
        </div>
      </div>

      <div className="vn-footer-bottom">
        <span>© {new Date().getFullYear()} VoltNest. All rights reserved.</span>
        <div className="vn-footer-bottom-links">
          <Link to="/">Privacy policy</Link>
          <Link to="/">Terms &amp; conditions</Link>
        </div>
      </div>
    </footer>
  );
}
