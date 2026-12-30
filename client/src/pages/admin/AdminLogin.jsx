
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, setAuth } from '../../services/api'
import logo from '../../assets/VoltnestLogo.png'

function AdminLogin() {
  const navigate = useNavigate()

  const [showForgot, setShowForgot] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const email = event.target.elements.email.value.trim().toLowerCase()
    const password = event.target.elements.password.value

    try {
      setLoading(true)

      const data = await apiRequest('/users/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })

      if (data.user?.role !== 'admin') {
        setError('Access denied. Admin credentials are required.')
        return
      }

      setAuth(data.token, data.user, rememberMe)
      navigate('/admin/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const email = event.target.elements.email.value.trim().toLowerCase()

    try {
      setLoading(true)

      const data = await apiRequest('/users/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      })

      setMessage(data.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function switchToLogin() {
    setShowForgot(false)
    setError('')
    setMessage('')
  }

  return (
    <main className="admin-auth-page">
      <div className="admin-auth-topbar" />

      <div className="admin-login-wrapper">
        <div className="admin-login-brand">
          <Link to="/" className="admin-login-logo">
            <img src={logo} alt="VoltNest" className="vn-auth-logo-img" />
          </Link>
          <span className="admin-brand-badge">Admin</span>
        </div>

        <section className="admin-login-card">
          <div className="admin-login-heading">
            <h1>
              {showForgot ? 'Forgot your password?' : 'Admin Sign In'}
            </h1>

            <p>
              {showForgot
                ? 'Enter your registered email to receive a password reset link.'
                : 'Sign in to manage VoltNest products, orders, and inventory.'}
            </p>
          </div>

          {message && (
            <p className="admin-login-success" role="status">
              {message}
            </p>
          )}

          {showForgot ? (
            <form
              className="admin-login-form"
              onSubmit={handleForgotPassword}
            >
              <div className="admin-login-field">
                <label htmlFor="admin-forgot-email">Admin email</label>
                <input
                  id="admin-forgot-email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>

              {error && (
                <p className="admin-login-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="admin-login-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send reset link'}
              </button>

              <button
                className="admin-login-back-button"
                type="button"
                onClick={switchToLogin}
              >
                Back to Admin Sign In
              </button>
            </form>
          ) : (
            <form className="admin-login-form" onSubmit={handleLogin}>
              <div className="admin-login-field">
                <label htmlFor="admin-email">Admin email</label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  placeholder="admin@voltnest.in"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="admin-login-field">
                <div className="admin-password-label-row">
                  <label htmlFor="admin-password">Password</label>

                  <button
                    type="button"
                    className="admin-forgot-button"
                    onClick={() => {
                      setShowForgot(true)
                      setError('')
                      setMessage('')
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="admin-password-input">
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <label className="admin-remember-row">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Keep this workstation signed in</span>
              </label>

              {error && (
                <p className="admin-login-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="admin-login-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign in to Admin Panel'}
              </button>
            </form>
          )}

          <div className="admin-login-footer">
            <Link to="/">
              <span aria-hidden="true">←</span> Back to Storefront
            </Link>

            <span>Authorized staff only</span>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AdminLogin
