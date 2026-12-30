import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

const emptyAddress = {
  fullName: "",
  phone: "",
  house: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India"
};

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(emptyAddress);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function fetchAddresses() {
    const data = await apiRequest("/users/profile");
    setAddresses(data.user.addresses || []);
  }

  useEffect(() => {
    async function loadAddresses() {
      try {
        await fetchAddresses();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadAddresses();
  }, []);

  function openAddModal() {
    setForm(emptyAddress);
    setEditingId(null);
    setError("");
    setShowModal(true);
  }

  function openEditModal(address) {
    const parts = (address.street || "").split(", ");
    setForm({
      fullName: address.fullName || "",
      phone: address.phone || "",
      house: parts[0] || "",
      street: parts.slice(1).join(", ") || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.postalCode || "",
      country: address.country || "India"
    });
    setEditingId(address._id);
    setError("");
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyAddress);
  }

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!/^[0-9]{6}$/.test(form.pincode)) {
      setError("Enter a valid 6-digit PIN code");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Enter a valid 10-digit phone number");
      return;
    }

    const street = [form.house.trim(), form.street.trim()]
      .filter(Boolean)
      .join(", ");

    if (!street) {
      setError("House and street details are required");
      return;
    }

    const addressData = {
      fullName: form.fullName.trim(),
      phone: form.phone,
      street,
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.pincode,
      country: form.country.trim()
    };

    try {
      setSaving(true);
      if (editingId) {
        await apiRequest(`/users/addresses/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(addressData)
        });
        setMessage("Address updated successfully.");
      } else {
        await apiRequest("/users/addresses", {
          method: "POST",
          body: JSON.stringify(addressData)
        });
        setMessage("Address added successfully.");
      }
      await fetchAddresses();
      closeModal();
    } catch (err) {
      setError(err.message || "Unable to save address.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(addressId) {
    if (!window.confirm("Delete this saved address?")) return;
    setError("");
    setMessage("");
    try {
      await apiRequest(`/users/addresses/${addressId}`, { method: "DELETE" });
      await fetchAddresses();
      setMessage("Address removed.");
    } catch (err) {
      setError(err.message || "Unable to delete address.");
    }
  }

  async function handleSetDefault(addressId) {
    setError("");
    setMessage("");
    try {
      await apiRequest(`/users/addresses/${addressId}/default`, {
        method: "PATCH"
      });
      await fetchAddresses();
      setMessage("Default address updated.");
    } catch (err) {
      setError(err.message || "Unable to set default address.");
    }
  }

  return (
    <section>
      <div className="vn-page-head">
        <div>
          <h1>Addresses</h1>
        </div>
        <button
          type="button"
          className="vn-btn-primary"
          onClick={openAddModal}
        >
          + Add Address
        </button>
      </div>

      {error && !showModal && <p className="store-error">{error}</p>}
      {message && <p className="store-success">{message}</p>}

      {loading ? (
        <div className="vn-card">Loading addresses...</div>
      ) : addresses.length === 0 ? (
        <div className="vn-card empty-store">
          <h2>No saved addresses yet</h2>
          <p>Add a delivery address for faster checkout.</p>
          <button
            type="button"
            className="vn-btn-primary"
            onClick={openAddModal}
          >
            + Add Address
          </button>
        </div>
      ) : (
        <div className="vn-address-grid">
          {addresses.map((address, index) => (
            <article className="vn-address-card" key={address._id}>
              <div>
                <div className="vn-address-card-head">
                  <span className="vn-address-label">
                    Address - {String(index + 1).padStart(2, "0")}
                  </span>
                  {address.isDefault && (
                    <span className="vn-status-pill">Default</span>
                  )}
                </div>

                <div className="vn-address-body">
                  <strong>{address.fullName}</strong>
                  <div>{address.street}</div>
                  <div>
                    {address.city}, {address.state} – {address.postalCode}
                  </div>
                  <div>Phone: {address.phone}</div>
                </div>
              </div>

              <div className="vn-address-footer">
                <div className="vn-address-footer-left">
                  <button
                    type="button"
                    className="vn-link-btn"
                    onClick={() => openEditModal(address)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="vn-link-btn is-danger"
                    onClick={() => handleDelete(address._id)}
                  >
                    Delete
                  </button>
                </div>

                {!address.isDefault && (
                  <button
                    type="button"
                    className="vn-link-btn"
                    onClick={() => handleSetDefault(address._id)}
                  >
                    Set as Default
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="vn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div className="vn-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="vn-modal-close"
              onClick={closeModal}
              aria-label="Close modal"
            >
              ×
            </button>

            <h2 className="vn-guest-title">
              {editingId ? "Edit Address" : "Add New Address"}
            </h2>
            {error && <p className="store-error">{error}</p>}

            <form onSubmit={handleSubmit}>
              <input
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Full name"
                required
              />
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="10-digit phone number"
                required
              />
              <input
                name="house"
                value={form.house}
                onChange={handleChange}
                placeholder="House / Flat / Building"
                required
              />
              <input
                name="street"
                value={form.street}
                onChange={handleChange}
                placeholder="Street / Area"
              />
              <div className="vn-modal-row-actions">
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                  required
                />
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State"
                  required
                />
              </div>
              <div className="vn-modal-row-actions">
                <input
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="6-digit PIN"
                  required
                />
                <input
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  placeholder="Country"
                  required
                />
              </div>

              <div className="vn-modal-row-actions">
                <button
                  type="button"
                  className="vn-pill-outline"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="vn-pill-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Addresses;
