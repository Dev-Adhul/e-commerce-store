
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../services/api'
import PasswordInput from '../components/PasswordInput'
import AuthBrandPanel from '../components/AuthBrandPanel'
import logo from '../assets/VoltnestLogo.png'

function CircuitArtwork() {
  return (
    <svg
      className="circuit-artwork"
      viewBox="0 0 400 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g
        stroke="#668C83"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.65"
      >
        <path d="M275 30 V115 L315 155 V205" />
        <path d="M325 30 V90 L350 120 V205" />
        <path d="M105 155 H155 L205 205 H275" />
        <path d="M80 205 H155 L205 235 H275" />
        <path d="M90 260 H275" />
        <path d="M85 315 H155 L205 280 H275" />
        <path d="M115 365 H165 L205 315 H275" />
        <path d="M275 350 V390 L235 430 V465" />
        <path d="M325 350 V410 L285 450 V465" />
        <circle cx="275" cy="30" r="16" />
        <circle cx="325" cy="30" r="16" />
        <circle cx="105" cy="155" r="16" />
        <circle cx="80" cy="205" r="16" />
        <circle cx="90" cy="260" r="16" />
        <circle cx="85" cy="315" r="16" />
        <circle cx="115" cy="365" r="16" />
        <circle cx="235" cy="465" r="16" />
        <circle cx="285" cy="465" r="16" />
      </g>
      <rect
        x="275"
        y="190"
        width="110"
        height="150"
        rx="14"
        stroke="#668C83"
        strokeWidth="9"
        opacity="0.75"
      />
      <rect
        x="306"
        y="225"
        width="80"
        height="80"
        rx="8"
        fill="#668C83"
        opacity="0.35"
      />
    </svg>
  )
}

function ResetPassword() {
  const navigate = useNavigate()
  const { token } = useParams()

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const password = event.target.elements.password.value
    const confirmPassword = event.target.elements.confirmPassword.value

    if (password.length < 8) {
      setError('Password must contain at least 8 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    try {
      setLoading(true)

      const data = await apiRequest(
        `/users/reset-password/${encodeURIComponent(token)}`,
        {
          method: 'POST',
          body: JSON.stringify({ password })
        }
      )

      navigate('/login', {
        state: {
          message: data.message || 'Password updated. Please log in.'
        }
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <main className="auth-page">
        <div className="account-card reset-card">
          <section className="account-form-panel">
            <div className="account-content">
              <Link to="/" className="account-logo">
                voltnest
              </Link>

              <div className="account-heading">
                <h1>Invalid reset link</h1>
                <p>
                  This password reset link is invalid. Please request a
                  new one.
                </p>
              </div>

              <Link to="/login" className="account-submit account-link-button">
                Back to Sign in
              </Link>
            </div>
          </section>

          <aside className="account-art-panel">
            <CircuitArtwork />
          </aside>
        </div>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <div className="account-card reset-card">
        <section className="account-form-panel">
          <div className="account-content">
            <Link to="/" className="account-logo">
              <img src={logo} alt="VoltNest" className="vn-auth-logo-img" />
            </Link>

            <div className="account-heading">
              <h1>Set a new password</h1>
              <p>
                Create a new password for your Voltnest account.
                Make sure it's strong and secure.
              </p>
            </div>

            <form className="account-form" onSubmit={handleSubmit}>
              <div className="account-field">
                <label htmlFor="new-password">New password</label>
                <PasswordInput
                  id="new-password"
                  name="password"
                  placeholder="Enter your new password"
                  minLength="8"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="account-field">
                <label htmlFor="confirm-new-password">
                  Confirm new password
                </label>
                <PasswordInput
                  id="confirm-new-password"
                  name="confirmPassword"
                  placeholder="Re-enter your new password"
                  minLength="8"
                  autoComplete="new-password"
                  required
                />
              </div>

              {error && (
                <p className="account-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="account-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Resetting...' : 'Reset password'}
              </button>
            </form>

            <p className="account-back">
              <Link to="/login">← Back to Sign in</Link>
            </p>
          </div>
        </section>

        <AuthBrandPanel />
      </div>
    </main>
  )
}

export default ResetPassword
