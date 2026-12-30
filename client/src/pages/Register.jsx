
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

function Register() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const form = event.target
    const name = form.elements.name.value.trim()
    const email = form.elements.email.value.trim().toLowerCase()
    const password = form.elements.password.value
    const confirmPassword = form.elements.confirmPassword.value

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters')
      return
    }

    try {
      setLoading(true)

      await apiRequest('/users/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      })

      sessionStorage.setItem('pendingRegistrationEmail', email)
      sessionStorage.setItem(
        'pendingRegistrationExpiry',
        String(Date.now() + 5 * 60 * 1000)
      )

      navigate('/verify-otp')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="register-card">
        <section className="register-form-panel">
          <div className="register-content">
            <Link to="/" className="register-logo">
              <img src={logo} alt="VoltNest" className="vn-auth-logo-img" />
            </Link>

            <h1>Create an account</h1>
            <p className="register-subtitle">
              Join Voltnest and start exploring the world of electronics.
            </p>

            <form className="register-form" onSubmit={handleSubmit}>
              <div className="register-field">
                <label htmlFor="register-name">Full name</label>
                <input
                  id="register-name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  minLength="2"
                  maxLength="60"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="register-email">Email address</label>
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="register-password">Password</label>
                <PasswordInput
                  id="register-password"
                  name="password"
                  placeholder="Create a password"
                  minLength="8"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="register-confirm-password">
                  Confirm password
                </label>
                <PasswordInput
                  id="register-confirm-password"
                  name="confirmPassword"
                  placeholder="Re-enter your password"
                  minLength="8"
                  autoComplete="new-password"
                  required
                />
              </div>

              {error && (
                <p className="register-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="register-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <p className="register-signin">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </section>

        <AuthBrandPanel />
      </div>
    </main>
  )
}

export default Register
