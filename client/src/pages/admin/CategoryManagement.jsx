import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../services/api";

const PAGE_SIZE = 8;

const emptyForm = {
  name: "",
  description: "",
  image: ""
};

function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      const query = new URLSearchParams({
        search,
        page: String(page),
        limit: String(PAGE_SIZE)
      });

      const data = await apiRequest(
        `/admin/categories?${query.toString()}`
      );

      setError("");
      setCategories(data.categories || []);
      setPagination(
        data.pagination || {
          page: 1,
          pages: 1,
          total: (data.categories || []).length
        }
      );
    } catch (err) {
      setError(err.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    let active = true;
    async function load() {
      await fetchCategories();
    }
    if (active) load();
    return () => {
      active = false;
    };
  }, [fetchCategories]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim()
      };

      if (editingId) {
        await apiRequest(`/admin/categories/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Category updated successfully.");
      } else {
        await apiRequest("/admin/categories", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Category created successfully.");
      }

      resetForm();
      setPage(1);
      await fetchCategories();
    } catch (err) {
      setError(err.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category) => {
    setEditingId(category._id);
    setForm({
      name: category.name || "",
      description: category.description || "",
      image: category.image || ""
    });

    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleStatus = async (category) => {
    const nextStatus = !category.isActive;
    const action = nextStatus ? "activate" : "deactivate";

    if (!window.confirm(`Are you sure you want to ${action} this category?`)) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/admin/categories/${category._id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: nextStatus })
      });

      setSuccess(`Category ${nextStatus ? "activated" : "deactivated"} successfully.`);
      await fetchCategories();
    } catch (err) {
      setError(err.message || "Could not update category status.");
    }
  };

  const handleDelete = async (category) => {
    if (
      !window.confirm(
        `Deactivate "${category.name}"? It will no longer be available in the customer catalogue.`
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/admin/categories/${category._id}`, {
        method: "DELETE"
      });

      setSuccess("Category deactivated successfully.");
      await fetchCategories();
    } catch (err) {
      setError(err.message || "Could not deactivate category.");
    }
  };

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CATALOGUE</span>
          <h1>Category Management</h1>
          <p>Organise the products available in your store.</p>
        </div>

        <div className="category-total">
          <strong>{pagination.total}</strong>
          <span>Total categories</span>
        </div>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {success && <div className="admin-alert admin-alert-success">{success}</div>}

      <div className="category-layout">
        <section className="admin-panel category-form-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>
              <p>
                {editingId
                  ? "Update the category information."
                  : "Create a category for your catalogue."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="category-form">
            <label>
              Category Name <span>*</span>
              <input
                type="text"
                value={form.name}
                maxLength={150}
                placeholder="e.g. Robotics"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
                required
              />
            </label>

            <label>
              Description
              <textarea
                value={form.description}
                rows={4}
                placeholder="Briefly describe this category"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value
                  }))
                }
              />
            </label>

            <label>
              Image URL
              <input
                type="url"
                value={form.image}
                placeholder="https://example.com/category.jpg"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    image: event.target.value
                  }))
                }
              />
            </label>

            <div className="category-form-actions">
              <button
                type="submit"
                className="admin-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Category"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="admin-panel category-list-panel">
          <div className="admin-panel-heading category-list-heading">
            <div>
              <h2>All Categories</h2>
              <p>Manage your existing product categories.</p>
            </div>

            <span className="category-count">{pagination.total} categories</span>
          </div>

          <div className="category-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              placeholder="Search categories..."
              onChange={(event) => handleSearch(event.target.value)}
            />
            {search && (
              <button type="button" onClick={() => handleSearch("")}>
                Clear
              </button>
            )}
          </div>

          {loading ? (
            <div className="admin-empty-state">Loading categories...</div>
          ) : categories.length === 0 ? (
            <div className="admin-empty-state">
              <strong>No categories found</strong>
              <p>Try another search or create a new category.</p>
            </div>
          ) : (
            <>
              <div className="category-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categories.map((category) => (
                      <tr key={category._id}>
                        <td>
                          <div className="category-name-cell">
                            {category.image ? (
                              <img
                                src={category.image}
                                alt=""
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="category-image-placeholder">
                                {category.name?.charAt(0)?.toUpperCase() || "C"}
                              </div>
                            )}

                            <div>
                              <strong>{category.name}</strong>
                              <small>{category.slug}</small>
                            </div>
                          </div>
                        </td>

                        <td className="category-description">
                          {category.description || "—"}
                        </td>

                        <td>
                          <span
                            className={`admin-status ${
                              category.isActive ? "status-active" : "status-inactive"
                            }`}
                          >
                            {category.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="category-actions">
                            <button
                              type="button"
                              className="category-action-edit"
                              onClick={() => handleEdit(category)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="category-action-status"
                              onClick={() => handleToggleStatus(category)}
                            >
                              {category.isActive ? "Deactivate" : "Activate"}
                            </button>

                            {category.isActive && (
                              <button
                                type="button"
                                className="category-action-delete"
                                onClick={() => handleDelete(category)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="category-pagination">
                <span>
                  Page {pagination.page} of {Math.max(1, pagination.pages)}
                </span>

                <div>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </section>
  );
}

export default CategoryManagement;