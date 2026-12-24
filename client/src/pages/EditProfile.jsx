
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'

function EditProfile() {

  const [name, setName] = useState('')
  const [image, setImage] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [email, setEmail] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [emailChangeStarted, setEmailChangeStarted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await apiRequest('/users/profile')
        const user = data.user

        setName(user.name || '')
        setImage(user.profileImage || '')
        setEmail(user.email || '')
        setNewEmail(user.email || '')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  function handleImageChange(event) {
    const file = event.target.files[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be smaller than 10 MB')
      return
    }

    setError('')
    setSelectedImage(file)
    setImage(URL.createObjectURL(file))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (name.trim().length < 2) {
      setError('Name must contain at least 2 characters')
      return
    }

    try {
      setSaving(true)

      if (selectedImage) {
        const formData = new FormData()
        formData.append('image', selectedImage)

        const uploadData = await apiRequest('/users/profile/image', {
          method: 'POST',
          body: formData
        })

        setImage(uploadData.profileImage)
        setSelectedImage(null)
      }

      const data = await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim()
        })
      })

      setMessage(data.message || 'Profile updated successfully.')

      const updated = await apiRequest('/users/profile')
      setName(updated.user.name || '')
      setImage(updated.user.profileImage || '')
      setEmail(updated.user.email || '')
      setNewEmail(updated.user.email || '')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleEmailChange(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const normalizedEmail = newEmail.trim().toLowerCase()

    if (!normalizedEmail || normalizedEmail === email) {
      setError('Please enter a different email address')
      return
    }

    try {
      setSaving(true)

      const data = await apiRequest('/users/change-email', {
        method: 'POST',
        body: JSON.stringify({ newEmail: normalizedEmail })
      })

      setEmailChangeStarted(true)
      setMessage(data.message || 'Verification code sent to your new email.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleVerifyEmail(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    try {
      setSaving(true)

      const data = await apiRequest('/users/verify-email-change', {
        method: 'POST',
        body: JSON.stringify({ otp: otp.trim() })
      })

      setEmail(data.user?.email || newEmail.trim().toLowerCase())
      setNewEmail(data.user?.email || newEmail.trim().toLowerCase())
      setOtp('')
      setEmailChangeStarted(false)
      setMessage(data.message || 'Email updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="form-container"><p>Loading profile...</p></main>
  }

  return (
    <main className="form-container">
      <h1>Edit Profile</h1>

      <form onSubmit={handleSubmit}>
        <label>Full Name</label>
        <input
          value={name}
          onChange={event => setName(event.target.value)}
          minLength="2"
          maxLength="60"
          required
        />

        <label>Email</label>
        <input type="email" value={email} readOnly />
        <p>Email changes require verification.</p>

        <label>Profile Image</label>
        <input
          type="file"
          accept="image/*"
          onChange={handleImageChange}
        />

        {image && (
          <img
            src={image}
            alt="Profile preview"
            className="profile-image"
          />
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <hr />

      <section>
        <h2>Change Email</h2>

        {!emailChangeStarted ? (
          <form onSubmit={handleEmailChange}>
            <label>New Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={event => setNewEmail(event.target.value)}
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Sending...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyEmail}>
            <p>Enter the verification code sent to {newEmail}.</p>

            <label>Verification Code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength="6"
              pattern="[0-9]{6}"
              value={otp}
              onChange={event => setOtp(event.target.value)}
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Verifying...' : 'Verify New Email'}
            </button>
          </form>
        )}
      </section>

      <p><Link to="/profile">Cancel</Link></p>
    </main>
  )
}

export default EditProfile
