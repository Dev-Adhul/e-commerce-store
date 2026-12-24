import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearAuth } from "../../services/api";

export default function AccountLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  return (
    <div className="vn-account-shell">
      <aside className="vn-account-sidebar" aria-label="Account navigation">
        <nav className="vn-account-nav">
          <NavLink
            to="/profile"
            end
            className={({ isActive }) =>
              `vn-account-link${isActive ? " is-active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
            <span>Profile</span>
          </NavLink>

          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `vn-account-link${isActive ? " is-active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <path d="M8 9h8M8 13h6M8 17h4" />
            </svg>
            <span>Orders</span>
          </NavLink>

          <NavLink
            to="/addresses"
            className={({ isActive }) =>
              `vn-account-link${isActive ? " is-active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
              <circle cx="12" cy="11" r="2" />
            </svg>
            <span>Addresses</span>
          </NavLink>

          <NavLink
            to="/wishlist"
            className={({ isActive }) =>
              `vn-account-link${isActive ? " is-active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />
            </svg>
            <span>Wishlist</span>
          </NavLink>

          <NavLink
            to="/change-password"
            className={({ isActive }) =>
              `vn-account-link${isActive ? " is-active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="8" cy="15" r="3" />
              <path d="M10.5 13 19 4.5M16 7.5l2.5 2.5" />
            </svg>
            <span>Change Password</span>
          </NavLink>

          <button
            type="button"
            className="vn-account-link vn-account-logout"
            onClick={handleLogout}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
              <path d="M10 17l5-5-5-5M15 12H4" />
            </svg>
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      <main className="vn-account-main">
        <Outlet />
      </main>
    </div>
  );
}
