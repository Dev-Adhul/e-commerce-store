
import logo from "../assets/VoltnestLogo.png";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAuthUser, getToken } from "../services/api";


export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const user = getToken() ? getAuthUser() : null;
  const isCustomer = user && user.role === "user";

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();

    navigate(
      query
        ? `/products?search=${encodeURIComponent(query)}`
        : "/products"
    );
  };

  return (
    <header className="vn-navbar">
      <Link to="/" className="vn-brand">
      <img src={logo} alt="VoltNest" />
      </Link>
      <form className="vn-search" onSubmit={handleSearch}>
        <button type="submit" aria-label="Search" className="vn-search-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.5" />
            <path d="m16 16 4.2 4.2" />
          </svg>
        </button>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search kits, components, or your next idea"
          aria-label="Search products"
        />
      </form>

      <nav className="vn-nav-actions">
        <Link to="/wishlist" aria-label="Wishlist" title="Wishlist">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />
          </svg>
        </Link>

        <Link to="/cart" aria-label="Shopping cart" title="Shopping cart">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.5L22 8H6" />
            <circle cx="10" cy="20" r="1" />
            <circle cx="18" cy="20" r="1" />
          </svg>
        </Link>

        <Link
          to={isCustomer ? "/profile" : "/login"}
          aria-label="Account"
          title={isCustomer ? "My Profile" : "Sign In"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        </Link>
      </nav>
    </header>
  );
}
