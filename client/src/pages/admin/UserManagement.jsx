
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../services/api";
import AdminTable from "../../components/admin/AdminTable";

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search
      });

      if (status) params.set("status", status);

      const data = await apiRequest(
        `/users/admin/users?${params.toString()}`
      );

      setUsers(data.users || []);
      const p = data.pagination || {};
      setPagination({
        page: p.page ?? p.currentPage ?? page,
        limit: p.limit ?? 10,
        total: p.total ?? p.totalUsers ?? (data.users || []).length,
        pages: p.pages ?? p.totalPages ?? 1
      });
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    let active = true;
    async function load() {
      await loadUsers();
    }
    if (active) load();
    return () => {
      active = false;
    };
  }, [loadUsers]);

  const toggleBlock = async (user) => {
    const action = user.status === "blocked" ? "unblock" : "block";

    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
      return;
    }

    try {
      await apiRequest(
        `/users/admin/users/${user._id}/toggle-block`,
        { method: "PATCH" }
      );
      await loadUsers();
    } catch (err) {
      setError(err.message || "Unable to update customer status.");
    }
  };

  const columns = [
    {
      header: "Customer",
      render: (user) => (
        <div>
          <strong>{user.name}</strong>
          <div className="admin-muted">{user.email}</div>
        </div>
      )
    },
    {
      header: "Role",
      render: (user) => (
        <span className="status-badge active">
          {user.role || "customer"}
        </span>
      )
    },
    {
      header: "Status",
      render: (user) => (
        <span className={`status-badge ${user.status}`}>
          {user.status}
        </span>
      )
    },
    {
      header: "Action",
      render: (user) => (
        <button
          className={`admin-button ${
            user.status === "blocked" ? "admin-button-primary" : "admin-button-danger"
          }`}
          onClick={() => toggleBlock(user)}
        >
          {user.status === "blocked" ? "Unblock" : "Block"}
        </button>
      )
    }
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>User Management</h1>
          <p>View and manage customer accounts.</p>
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-toolbar">
          <input
            className="admin-input"
            placeholder="Search by name or email..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          <select
            className="admin-input admin-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>

          <button
            className="admin-button"
            onClick={() => {
              setSearch("");
              setStatus("");
              setPage(1);
            }}
          >
            Clear
          </button>
        </div>

        {error && <p className="admin-error">{error}</p>}

        {loading ? (
          <p className="admin-loading">Loading customers...</p>
        ) : (
          <>
            <AdminTable
              columns={columns}
              data={users}
              emptyMessage="No customers found."
            />

            <div className="admin-pagination">
              <span>
                {pagination.total} customers
              </span>

              <div>
                <button
                  className="admin-button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>

                <span className="admin-page-count">
                  Page {pagination.page} of {Math.max(pagination.pages, 1)}
                </span>

                <button
                  className="admin-button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default UserManagement;
