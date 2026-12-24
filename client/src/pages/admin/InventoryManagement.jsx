
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../services/api";
import AdminTable from "../../components/admin/AdminTable";

function InventoryManagement() {
  const [inventory, setInventory] = useState([]);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1, limit: 10, total: 0, totalPages: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    quantity: "",
    type: "add",
    reason: ""
  });

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search
      });

      if (lowStock) params.set("lowStock", "true");

      const data = await apiRequest(
        `/admin/inventory?${params.toString()}`
      );

      setInventory(data.inventory || []);
      setPagination(data.pagination || {
        page: 1, limit: 10, total: 0, totalPages: 1
      });
    } catch (err) {
      setError(err.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [page, search, lowStock]);

  const loadMovements = useCallback(async () => {
    try {
      const data = await apiRequest(
        "/admin/inventory/movements?page=1&limit=8"
      );
      setMovements(data.movements || []);
    } catch (err) {
      setError(err.message || "Unable to load stock movements.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      await loadInventory();
    }
    if (active) load();
    return () => {
      active = false;
    };
  }, [loadInventory]);

  useEffect(() => {
    let active = true;
    async function load() {
      await loadMovements();
    }
    if (active) load();
    return () => {
      active = false;
    };
  }, [loadMovements]);

  const submitAdjustment = async (event) => {
    event.preventDefault();

    try {
      setError("");
      setNotice("");

      const data = await apiRequest("/admin/inventory/adjustments", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity)
        })
      });

      setNotice(
        `${data.message} Stock: ${data.previousStock} → ${data.currentStock}`
      );

      setShowAdjustment(false);
      setForm({
        productId: "",
        quantity: "",
        type: "add",
        reason: ""
      });

      await Promise.all([loadInventory(), loadMovements()]);
    } catch (err) {
      setError(err.message || "Unable to adjust inventory.");
    }
  };

  const columns = [
    {
      header: "Product",
      render: (item) => (
        <div>
          <strong>{item.name}</strong>
          <div className="admin-muted">{item.sku || "No SKU"}</div>
        </div>
      )
    },
    {
      header: "Current Stock",
      render: (item) => (
        <strong className={item.lowStock ? "low-stock-text" : ""}>
          {item.stock}
        </strong>
      )
    },
    {
      header: "Stock Status",
      render: (item) => (
        <span className={`status-badge ${item.lowStock ? "low" : "active"}`}>
          {item.lowStock ? "Low stock" : "In stock"}
        </span>
      )
    },
    {
      header: "Action",
      render: (item) => (
        <button
          className="admin-button admin-button-primary"
          onClick={() => {
            setForm({
              productId: item.productId,
              quantity: "",
              type: "add",
              reason: ""
            });
            setShowAdjustment(true);
          }}
        >
          Adjust stock
        </button>
      )
    }
  ];

  const movementColumns = [
    {
      header: "Product",
      render: (item) => (
        <div>
          <strong>{item.productName}</strong>
          <div className="admin-muted">{item.sku}</div>
        </div>
      )
    },
    {
      header: "Adjustment",
      render: (item) => (
        <span className={item.adjustmentType === "add" ? "stock-added" : "stock-removed"}>
          {item.adjustmentType === "add" ? "+" : "-"}{item.quantity}
        </span>
      )
    },
    {
      header: "Previous → Current",
      render: (item) => `${item.previousStock} → ${item.currentStock}`
    },
    {
      header: "Reason",
      render: (item) => item.reason
    },
    {
      header: "Date",
      render: (item) => new Date(item.createdAt).toLocaleDateString()
    }
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Inventory Management</h1>
          <p>Monitor stock levels and record stock adjustments.</p>
        </div>
        <button
          className="admin-button admin-button-primary"
          onClick={() => {
            setForm({
              productId: "",
              quantity: "",
              type: "add",
              reason: ""
            });
            setShowAdjustment(true);
          }}
        >
          + Adjust Stock
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {notice && <p className="admin-success">{notice}</p>}

      <div className="admin-panel">
        <div className="admin-toolbar">
          <input
            className="admin-input"
            placeholder="Search products or SKU..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          <label className="admin-check-label">
            <input
              type="checkbox"
              checked={lowStock}
              onChange={(event) => {
                setLowStock(event.target.checked);
                setPage(1);
              }}
            />
            Low stock only
          </label>

          <button
            className="admin-button"
            onClick={() => {
              setSearch("");
              setLowStock(false);
              setPage(1);
            }}
          >
            Clear
          </button>
        </div>

        {loading ? (
          <p className="admin-loading">Loading inventory...</p>
        ) : (
          <>
            <AdminTable
              columns={columns}
              data={inventory}
              emptyMessage="No inventory records found."
            />

            <div className="admin-pagination">
              <span>{pagination.total} products</span>
              <div>
                <button
                  className="admin-button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                >
                  Previous
                </button>
                <span className="admin-page-count">
                  Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
                </span>
                <button
                  className="admin-button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="admin-panel admin-section-gap">
        <div className="admin-panel-heading">
          <div>
            <h2>Recent Stock Movements</h2>
            <p>Latest manual inventory adjustments.</p>
          </div>
        </div>

        <AdminTable
          columns={movementColumns}
          data={movements}
          emptyMessage="No stock movements recorded yet."
        />
      </div>

      {showAdjustment && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <div className="admin-modal-heading">
              <h2>Adjust Inventory</h2>
              <button
                className="admin-modal-close"
                onClick={() => setShowAdjustment(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={submitAdjustment} className="admin-form">
              <label>
                Product
                <select
                  className="admin-input"
                  value={form.productId}
                  onChange={(event) =>
                    setForm({ ...form, productId: event.target.value })
                  }
                  required
                >
                  <option value="">Select a product</option>
                  {inventory.map((item) => (
                    <option key={item.productId} value={item.productId}>
                      {item.name} — Stock: {item.stock}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Adjustment Type
                <select
                  className="admin-input"
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value })
                  }
                >
                  <option value="add">Add stock</option>
                  <option value="remove">Remove stock</option>
                </select>
              </label>

              <label>
                Quantity
                <input
                  className="admin-input"
                  type="number"
                  min="1"
                  step="1"
                  value={form.quantity}
                  onChange={(event) =>
                    setForm({ ...form, quantity: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Reason
                <textarea
                  className="admin-input"
                  rows="3"
                  placeholder="e.g. New stock received"
                  value={form.reason}
                  onChange={(event) =>
                    setForm({ ...form, reason: event.target.value })
                  }
                  required
                />
              </label>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-button"
                  onClick={() => setShowAdjustment(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-button admin-button-primary"
                >
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default InventoryManagement;
