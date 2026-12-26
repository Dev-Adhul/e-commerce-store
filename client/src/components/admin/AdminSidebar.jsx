import { Link, NavLink } from "react-router-dom";

const navigation = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    )
  },
  {
    label: "Users",
    path: "/admin/users",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M17 14.5a5 5 0 0 1 4.5 5.5" />
      </svg>
    )
  },
  {
    label: "Products",
    path: "/admin/products",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
        <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </svg>
    )
  },
  {
    label: "Categories",
    path: "/admin/categories",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="5.5" r="2.5" />
        <rect x="4" y="15" width="5.5" height="5.5" rx="1" />
        <rect x="14.5" y="15" width="5.5" height="5.5" rx="1" />
        <path d="M12 8v3.5M6.75 15v-3.5h10.5V15" />
      </svg>
    )
  },
  {
    label: "Orders",
    path: "/admin/orders",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </svg>
    )
  },
  {
    label: "Inventory & Returns",
    path: "/admin/inventory",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 8v4l2.5 1.5" />
      </svg>
    )
  }
];

function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <Link
        to="/admin/dashboard"
        className="admin-brand"
        aria-label="VoltNest Admin Dashboard"
      >
        <div className="admin-brand-name">voltnest</div>
        <span className="admin-brand-badge">ADMIN</span>
      </Link>

      <div className="admin-sidebar-section-label">WORKSPACE</div>

      <nav className="admin-navigation">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `admin-nav-link ${isActive ? "active" : ""}`
            }
          >
            <span className="admin-nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default AdminSidebar;
