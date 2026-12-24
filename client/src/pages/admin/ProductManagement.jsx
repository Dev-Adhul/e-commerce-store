
import { useEffect, useState } from "react";
import { apiRequest } from "../../services/api";
import AdminTable from "../../components/admin/AdminTable";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "",
  brand: "",
  sku: "",
  images: "",
  isFeatured: false
};

function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");

  const [form, setForm] = useState(emptyForm);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const existingImages = form.images
    .split("\n")
    .map((image) => image.trim())
    .filter(Boolean);

  useEffect(() => {
    const previews = selectedFiles.map((file) =>
      URL.createObjectURL(file)
    );

    setFilePreviews(previews);

    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedFiles]);

  const loadCategories = async () => {
    try {
      const data = await apiRequest("/admin/categories");
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadProducts = async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        sortBy,
        order
      });

      if (search.trim()) params.set("search", search.trim());
      if (categoryFilter) params.set("category", categoryFilter);
      if (minPrice !== "") params.set("minPrice", minPrice);
      if (maxPrice !== "") params.set("maxPrice", maxPrice);

      const data = await apiRequest(`/admin/products?${params.toString()}`);

      setProducts(data.products || []);
      setPagination(data.pagination || {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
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
      if (active) await loadCategories();
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (active) await loadProducts(1);
    }

    load();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryFilter, minPrice, maxPrice, sortBy, order]);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFiles([]);
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      category: product.category?._id || product.category || "",
      stock: product.stock ?? "",
      brand: product.brand || "",
      sku: product.sku || "",
      images: (product.images || []).join("\n"),
      isFeatured: Boolean(product.isFeatured)
    });
    setSelectedFiles([]);
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const handleImageSelection = (event) => {
    const files = Array.from(event.target.files || []);
    const remainingSlots = 5 - existingImages.length - selectedFiles.length;

    if (files.length === 0) return;

    if (files.length > remainingSlots) {
      setError(`You can add only ${remainingSlots} more image(s). Maximum is 5.`);
      event.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !file.type.startsWith("image/") ||
        file.size > 10 * 1024 * 1024
    );

    if (invalidFile) {
      setError("Please select valid image files under 10 MB each.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedFiles((current) => [...current, ...files]);
    event.target.value = "";
  };

  const removeExistingImage = (indexToRemove) => {
    const updatedImages = existingImages.filter(
      (_, index) => index !== indexToRemove
    );

    setForm((current) => ({
      ...current,
      images: updatedImages.join("\n")
    }));
  };

  const removeSelectedFile = (indexToRemove) => {
    setSelectedFiles((current) =>
      current.filter((_, index) => index !== indexToRemove)
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      let uploadedImageUrls = [];

      if (selectedFiles.length > 0) {
        const formData = new FormData();

        selectedFiles.forEach((file) => {
          formData.append("images", file);
        });

        const uploadData = await apiRequest(
          "/admin/products/upload-images",
          {
            method: "POST",
            body: formData
          }
        );

        uploadedImageUrls = (uploadData.images || []).map(
          (image) => image.url
        );

        if (uploadedImageUrls.length !== selectedFiles.length) {
          throw new Error("Some images could not be uploaded.");
        }
      }

      const images = [
        ...existingImages,
        ...uploadedImageUrls
      ];

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        category: form.category,
        stock: Number(form.stock),
        brand: form.brand.trim(),
        sku: form.sku.trim(),
        images,
        isFeatured: form.isFeatured
      };

      if (editingId) {
        await apiRequest(`/admin/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });

        setMessage("Product updated successfully.");
      } else {
        await apiRequest("/admin/products", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        setMessage("Product created successfully.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setSelectedFiles([]);
      setEditingId(null);

      await loadProducts(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (product) => {
    const confirmed = window.confirm(
      `Deactivate "${product.name}"? It will no longer be available for customers.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(`/admin/products/${product._id}`, {
        method: "DELETE"
      });

      setMessage("Product deactivated successfully.");
      await loadProducts(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleStatus = async (product) => {
    setError("");
    setMessage("");

    try {
      await apiRequest(`/admin/products/${product._id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !product.isActive })
      });

      setMessage("Product status updated.");
      await loadProducts(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      header: "Product",
      render: (product) => (
        <div className="product-table-info">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.name} />
          ) : (
            <div className="product-image-placeholder">VN</div>
          )}
          <div>
            <strong>{product.name}</strong>
            <small>{product.sku || "No SKU"}</small>
          </div>
        </div>
      )
    },
    {
      header: "Category",
      render: (product) =>
        product.category?.name || "Unassigned"
    },
    {
      header: "Price",
      render: (product) => `₹${Number(product.price).toLocaleString("en-IN")}`
    },
    {
      header: "Stock",
      render: (product) => product.stock
    },
    {
      header: "Status",
      render: (product) => (
        <span className={`status-badge ${product.isActive ? "active" : "inactive"}`}>
          {product.isActive ? "Active" : "Inactive"}
        </span>
      )
    },
    {
      header: "Actions",
      render: (product) => (
        <div className="table-actions">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => openEditForm(product)}
          >
            Edit
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => handleToggleStatus(product)}
          >
            {product.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      )
    }
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Product Management</h1>
          <p>Manage your store catalogue and product availability.</p>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={openCreateForm}
        >
          + Add Product
        </button>
      </div>

      {message && <div className="admin-alert success">{message}</div>}
      {error && <div className="admin-alert error">{error}</div>}

      {showForm && (
        <div className="admin-form-card">
          <div className="admin-form-heading">
            <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setShowForm(false)}
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="admin-product-form">
            <label>
              Product Name *
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                required
                maxLength={180}
              />
            </label>

            <label>
              Description *
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                required
                rows={3}
              />
            </label>

            <div className="admin-form-grid">
              <label>
                Price (₹) *
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Stock *
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Category *
                <select
                  name="category"
                  value={form.category}
                  onChange={updateField}
                  required
                >
                  <option value="">Select category</option>
                  {categories.filter((item) => item.isActive).map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Brand
                <input
                  name="brand"
                  value={form.brand}
                  onChange={updateField}
                />
              </label>

              <label>
                SKU
                <input
                  name="sku"
                  value={form.sku}
                  onChange={updateField}
                />
              </label>
            </div>

            <div className="admin-image-upload">
              <label htmlFor="product-images">
                Product Images
              </label>

              <p>
                Select up to 5 images. Each image must be under 10 MB.
              </p>

              <input
                id="product-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelection}
                disabled={existingImages.length + selectedFiles.length >= 5}
              />

              <div className="admin-image-preview-grid">
                {existingImages.map((image, index) => (
                  <div className="admin-image-preview" key={`existing-${index}`}>
                    <img src={image} alt={`Product image ${index + 1}`} />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(index)}
                      disabled={saving}
                      aria-label="Remove existing image"
                    >
                      ×
                    </button>
                    <small>Existing</small>
                  </div>
                ))}

                {filePreviews.map((preview, index) => (
                  <div className="admin-image-preview" key={`new-${index}`}>
                    <img src={preview} alt={`Selected image ${index + 1}`} />
                    <button
                      type="button"
                      onClick={() => removeSelectedFile(index)}
                      disabled={saving}
                      aria-label="Remove selected image"
                    >
                      ×
                    </button>
                    <small>New image</small>
                  </div>
                ))}
              </div>

              <small>
                {existingImages.length + selectedFiles.length} / 5 images selected
              </small>
            </div>

            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={updateField}
              />
              Mark as featured product
            </label>

            <div className="admin-form-actions">
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={saving}
              >
                {saving ? "Uploading and saving..." : editingId ? "Save Changes" : "Create Product"}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-panel">
        <div className="admin-filter-bar">
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            placeholder="Min price"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
          />

          <input
            type="number"
            min="0"
            placeholder="Max price"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
          />

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="createdAt">Date added</option>
            <option value="name">Name</option>
            <option value="price">Price</option>
            <option value="stock">Stock</option>
          </select>

          <select
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => {
              setSearch("");
              setCategoryFilter("");
              setMinPrice("");
              setMaxPrice("");
              setSortBy("createdAt");
              setOrder("desc");
            }}
          >
            Clear
          </button>
        </div>

        {loading ? (
          <p className="admin-loading">Loading products...</p>
        ) : (
          <>
            <AdminTable
              columns={columns}
              data={products}
              emptyMessage="No products found."
            />

            <div className="admin-pagination">
              <span>
                {pagination.total} product(s) · Page {pagination.page} of{" "}
                {Math.max(1, pagination.totalPages)}
              </span>

              <div>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadProducts(pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={
                    pagination.page >= pagination.totalPages ||
                    pagination.totalPages === 0
                  }
                  onClick={() => loadProducts(pagination.page + 1)}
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

export default ProductManagement;
