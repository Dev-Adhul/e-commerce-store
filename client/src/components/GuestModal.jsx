import { Link } from "react-router-dom";

export default function GuestModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="vn-modal-backdrop vn-guest-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-modal-title"
      onClick={onClose}
    >
      <div
        className="vn-modal-card vn-guest-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="vn-modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ×
        </button>

        <h2 id="guest-modal-title" className="vn-guest-title">
          Welcome Guest
        </h2>
        <p className="vn-guest-subtitle">
          Manage Cart, Orders &amp; Wishlist
        </p>

        <hr className="vn-modal-divider" />

        <div className="vn-guest-actions">
          <Link to="/login" className="vn-pill-primary" onClick={onClose}>
            Sign In
          </Link>
          <Link to="/register" className="vn-pill-outline" onClick={onClose}>
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}
