
import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'

const emptyAddress = {
  fullName: '',
  phone: '',
  house: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India'
}

function Addresses() {
  const [addresses, setAddresses] = useState([])
  const [form, setForm] = useState(emptyAddress)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function fetchAddresses() {
    const data = await apiRequest('/users/profile')
    setAddresses(data.user.addresses || [])
  }

  useEffect(() => {
    async function loadAddresses() {
      try {
        await fetchAddresses()
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadAddresses()
  }, [])

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!/^[0-9]{6}$/.test(form.pincode)) {
      setError('Enter a valid 6-digit PIN code')
      return
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError('Enter a valid 10-digit phone number')
      return
    }

    const street = [form.house.trim(), form.street.trim()]
      .filter(Boolean)
      .join(', ')

    if (!street) {
      setError('House and street details are required')
      return
    }

    const addressData = {
      fullName: form.fullName.trim(),
      phone: form.phone,
      street,
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.pincode,
      country: form.country.trim()
    }

    try {
      setSaving(true)

      if (editingId) {
        await apiRequest(`/users/addresses/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(addressData)
        })
        setMessage('Address updated successfully.')
      } else {
        await apiRequest('/users/addresses', {
          method: 'POST',
          body: JSON.stringify(addressData)
        })
        setMessage('Address saved successfully.')
      }

      await fetchAddresses()
      setForm(emptyAddress)
      setEditingId(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(address) {
    setForm({
      fullName: address.fullName || '',
      phone: address.phone || '',
      house: '',
      street: address.street || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.postalCode || '',
      country: address.country || 'India'
    })

    setEditingId(address._id)
    setError('')
    setMessage('')
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this address?')) return

    setError('')
    setMessage('')

    try {
      await apiRequest(`/users/addresses/${id}`, {
        method: 'DELETE'
      })

      await fetchAddresses()
      setMessage('Address deleted successfully.')

      if (editingId === id) {
        handleCancel()
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDefault(id) {
    setError('')
    setMessage('')

    try {
      await apiRequest(`/users/addresses/${id}/default`, {
        method: 'PATCH'
      })

      await fetchAddresses()
      setMessage('Default address updated successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  function handleCancel() {
    setForm(emptyAddress)
    setEditingId(null)
    setError('')
    setMessage('')
  }

  if (loading) {
    return <main className="container"><p>Loading addresses...</p></main>
  }

  return (
    <main className="container">
      <h1>Manage Addresses</h1>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <section>
        <h2>Saved Addresses</h2>

        {addresses.length === 0 && <p>No addresses saved.</p>}

        {addresses.map(address => (
          <div className="address-card" key={address._id}>
            <strong>{address.fullName}</strong>
            <p>{address.street}</p>
            <p>
              {address.city}, {address.state} - {address.postalCode}
            </p>
            <p>{address.country}</p>
            <p>Phone: {address.phone}</p>

            {address.isDefault && (
              <span className="success">Default</span>
            )}

            <div className="actions">
              <button
                type="button"
                onClick={() => handleEdit(address)}
              >
                Edit
              </button>

              <button
                type="button"
                className="danger-button"
                onClick={() => handleDelete(address._id)}
              >
                Delete
              </button>

              {!address.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDefault(address._id)}
                >
                  Set as Default
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="form-container">
        <h2>{editingId ? 'Edit Address' : 'Add New Address'}</h2>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            maxLength="10"
            required
          />

          <label>House / Building</label>
          <input
            name="house"
            value={form.house}
            onChange={handleChange}
            placeholder="House or building name"
          />

          <label>Street / Area</label>
          <input
            name="street"
            value={form.street}
            onChange={handleChange}
            required
          />

          <label>City</label>
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            required
          />

          <label>State</label>
          <input
            name="state"
            value={form.state}
            onChange={handleChange}
            required
          />

          <label>PIN Code</label>
          <input
            name="pincode"
            value={form.pincode}
            onChange={handleChange}
            maxLength="6"
            required
          />

          <label>Country</label>
          <input
            name="country"
            value={form.country}
            onChange={handleChange}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Update Address'
                : 'Save Address'}
          </button>

          {editingId && (
            <button type="button" onClick={handleCancel}>
              Cancel
            </button>
          )}
        </form>
      </section>
    </main>
  )
}

export default Addresses
