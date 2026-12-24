
import { useEffect, useState } from "react";
import { apiRequest } from "../../services/api";
import AdminTable from "../../components/admin/AdminTable";

function ReturnManagement() {
  const [returns, setReturns] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [adminNote, setAdminNote] = useState("");

  const loadReturns = async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10"
      });

      if (status) params.set("status", status);

      const data = await apiRequest(`/admin/returns?${params.toString()}`);

      setReturns(data.returns || []);
      setPagination(data.pagination || {
        page: 1,
        limit: 10,
        total: 0,
        pages: 0
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      await loadReturns(1);
    }
    if (active) load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const updateReturn = async (newStatus) => {
    if (!selectedReturn) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(`/admin/returns/${selectedReturn._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          adminNote
        })
      });

      setMessage(`Return request ${newStatus} successfully.`);
      setSelectedReturn(null);
      setAdminNote("");
      await loadReturns(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      header: "Return ID",
      render: (item) => (
        <strong>#{String(item._id).slice(-8).toUpperCase()}</strong>
      )
    },
    {
      header: "Order ID",
      render: (item) => String(item.orderId || "").slice(-8).toUpperCase()
    },
    {
      header: "Customer ID",
      render: (item) => String(item.userId || "").slice(-8)
    },
    {
      header: "Reason",
      render: (item) => item.reason
    },
    {
      header: "Date",
      render: (item) =>
        item.createdAt
          ? new Date(item.createdAt).toLocaleDateString("en-IN")
          : "—"
    },
    {
      header: "Status",
      render: (item) => (
        <span className={`status-badge ${item.status}`}>
          {item.status}
        </span>
      )
    },
    {
      header: "Action",
      render: (item) => (
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => {
            setSelectedReturn(item);
            setAdminNote("");
          }}
        >
          Review
        </button>
      )
    }
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Return Management</h1>
          <p>Review and process customer return requests.</p>
        </div>
      </div>

      {message && <div className="admin-alert success">{message}</div>}
      {error && <div className="admin-alert error">{error}</div>}

      <div className="admin-panel">
        <div className="admin-filter-bar">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All return requests</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <p className="admin-loading">Loading return requests...</p>
        ) : (
          <>
            <AdminTable
              columns={columns}
              data={returns}
              emptyMessage="No return requests found."
            />

            <div className="admin-pagination">
              <span>
                {pagination.total} request(s) · Page {pagination.page} of{" "}
                {Math.max(1, pagination.pages)}
              </span>

              <div>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadReturns(pagination.page - 1)}
                >
                  Previous
                </button>

                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={
                    pagination.page >= pagination.pages ||
                    pagination.pages === 0
                  }
                  onClick={() => loadReturns(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedReturn && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <div className="admin-form-heading">
              <h2>Review Return Request</h2>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setSelectedReturn(null)}
              >
                Close
              </button>
            </div>

            <div className="return-review-details">
              <p>
                <strong>Return ID:</strong>{" "}
                {String(selectedReturn._id).toUpperCase()}
              </p>
              <p>
                <strong>Order ID:</strong> {selectedReturn.orderId}
              </p>
              <p>
                <strong>Reason:</strong> {selectedReturn.reason}
              </p>
              <p>
                <strong>Status:</strong> {selectedReturn.status}
              </p>
            </div>

            <label className="return-note-label">
              Admin Note
              <textarea
                rows={3}
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                placeholder="Add an optional note..."
              />
            </label>

            {selectedReturn.status === "pending" ? (
              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={() => updateReturn("approved")}
                >
                  Approve Return
                </button>

                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  onClick={() => updateReturn("rejected")}
                >
                  Reject Return
                </button>
              </div>
            ) : (
              <p>This request has already been reviewed.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default ReturnManagement;
