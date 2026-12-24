import { getAuthUser } from '../../services/api'

function AdminHeader() {
  const user = getAuthUser()

  const displayName = user?.name || 'Administrator'
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  return (
    <header className="admin-header">
      <div className="admin-header-search">
        <span className="admin-search-icon">⌕</span>
        <input
          type="search"
          placeholder="Search orders, products, or customers..."
          aria-label="Search admin records"
        />
        <span className="admin-search-shortcut">⌘ K</span>
      </div>

      <div className="admin-header-actions">
        <button
          type="button"
          className="admin-notification-button"
          aria-label="Notifications"
          title="Notifications"
        >
          ♧
          <span className="admin-notification-dot" />
        </button>

        <div className="admin-profile">
          <div className="admin-avatar">{initials || 'A'}</div>

          <div className="admin-profile-info">
            <span className="admin-profile-name">{displayName}</span>
            <span className="admin-profile-email">{user?.email || ''}</span>
          </div>

          <span className="admin-profile-chevron">⌄</span>
        </div>
      </div>
    </header>
  )
}

export default AdminHeader