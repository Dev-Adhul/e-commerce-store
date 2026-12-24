import { NavLink, useNavigate } from 'react-router-dom'
import { clearAuth } from '../../services/api'

const navigation = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: '▦' },
  { label: 'Users', path: '/admin/users', icon: '♙' },
  { label: 'Products', path: '/admin/products', icon: '▣' },
  { label: 'Categories', path: '/admin/categories', icon: '▤' },
  { label: 'Orders', path: '/admin/orders', icon: '▧' },
  { label: 'Inventory & Returns', path: '/admin/inventory', icon: '◈' }
]

function AdminSidebar() {
  const navigate = useNavigate()

  const handleLogout = () => {
    clearAuth()
    navigate('/admin/login', { replace: true })
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <div className="admin-brand-name">voltnest</div>
        <span className="admin-brand-badge">ADMIN</span>
      </div>

      <div className="admin-sidebar-section-label">WORKSPACE</div>

      <nav className="admin-navigation">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `admin-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="admin-nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="admin-sidebar-bottom">
        <NavLink to="/" className="admin-storefront-link">
          <span className="admin-nav-icon">↗</span>
          <span>View Storefront</span>
        </NavLink>

        <button
          type="button"
          className="admin-logout-button"
          onClick={handleLogout}
        >
          <span className="admin-nav-icon">⇥</span>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar