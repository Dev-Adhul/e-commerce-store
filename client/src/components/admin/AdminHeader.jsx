import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { clearAuth, getAuthUser } from "../../services/api";

function AdminHeader() {
  const navigate = useNavigate();
  const user = getAuthUser();
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const searchInputRef = useRef(null);
  const actionsRef = useRef(null);

  const displayName = user?.name || "Store Admin";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === "Escape") {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };

    const handleClickOutside = (event) => {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;
    navigate(`/admin/orders?search=${encodeURIComponent(query)}`);
  };

  const handleLogout = () => {
    clearAuth();
    navigate("/admin/login", { replace: true });
  };

  return (
    <header className="admin-header">
      <form className="admin-header-search" onSubmit={handleSearch}>
        <button type="submit" className="admin-search-icon" aria-label="Search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
        </button>

        <input
          ref={searchInputRef}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search orders, products, or customers..."
          aria-label="Search admin records"
        />

        <span className="admin-search-shortcut">Ctrl K</span>
      </form>

      <div className="admin-header-actions" ref={actionsRef}>
        <div className="admin-dropdown-wrap">
          <button
            type="button"
            className="admin-notification-button"
            aria-label="Notifications"
            title="Notifications"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="admin-notification-dot" />
          </button>

          {showNotifications && (
            <div className="admin-dropdown-menu" role="menu">
              <div className="admin-dropdown-title">Store Alerts</div>
              <Link
                to="/admin/inventory"
                className="admin-dropdown-item"
                onClick={() => setShowNotifications(false)}
              >
                Check low-stock inventory
              </Link>
              <Link
                to="/admin/orders"
                className="admin-dropdown-item"
                onClick={() => setShowNotifications(false)}
              >
                Review recent & pending orders
              </Link>
              <Link
                to="/admin/returns"
                className="admin-dropdown-item"
                onClick={() => setShowNotifications(false)}
              >
                View return requests
              </Link>
            </div>
          )}
        </div>

        <div className="admin-dropdown-wrap">
          <button
            type="button"
            className="admin-profile-trigger"
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotifications(false);
            }}
          >
            <div className="admin-avatar">{initials || "A"}</div>

            <div className="admin-profile-info">
              <span className="admin-profile-name">{displayName}</span>
              <span className="admin-profile-email">{user?.email || ""}</span>
            </div>

            <span className="admin-profile-chevron" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </button>

          {showProfileMenu && (
            <div className="admin-dropdown-menu" role="menu">
              <Link
                to="/admin/dashboard"
                className="admin-dropdown-item"
                onClick={() => setShowProfileMenu(false)}
              >
                Dashboard Overview
              </Link>
              <Link
                to="/"
                className="admin-dropdown-item"
                onClick={() => setShowProfileMenu(false)}
              >
                View Storefront
              </Link>
              <button
                type="button"
                className="admin-dropdown-item admin-dropdown-danger"
                onClick={handleLogout}
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
