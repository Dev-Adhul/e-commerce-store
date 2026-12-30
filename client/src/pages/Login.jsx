
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { apiRequest, setAuth } from '../services/api'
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

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [error, setError] = useState('')
  const [message, setMessage] = useState(location.state?.message || '')
  const [showForgot, setShowForgot] = useState(false)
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

      setAuth(data.token, data.user)
      navigate('/profile')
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
    <main className="auth-page">
      <div className="login-card">
        <section className="login-form-panel">
          <div className="login-content">
            <Link to="/" className="login-logo">
              <img src={logo} alt="VoltNest" className="vn-auth-logo-img" />
            </Link>

            <div className="login-heading">
              <h1>{showForgot ? 'Forgot Password?' : 'Welcome Back!'}</h1>
              <p>
                {showForgot
                  ? 'Enter your registered email to receive a password reset link.'
                  : 'Sign in to your Voltnest account to continue.'}
              </p>
            </div>

            {message && (
              <p className="login-success" role="status">
                {message}
              </p>
            )}

            {showForgot ? (
              <form className="login-form" onSubmit={handleForgotPassword}>
                <div className="login-field">
                  <label htmlFor="forgot-email">Email address</label>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                  />
                </div>

                {error && (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                )}

                <button
                  className="login-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Sending...' : 'Send reset link'}
                </button>

                <button
                  className="login-back-button"
                  type="button"
                  onClick={switchToLogin}
                >
                  Back to Sign in
                </button>
              </form>
            ) : (
              <form className="login-form" onSubmit={handleLogin}>
                <div className="login-field">
                  <label htmlFor="login-email">Email address</label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="login-password">Password</label>
                  <PasswordInput
                    id="login-password"
                    name="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <div className="login-forgot-row">
                  <button
                    type="button"
                    className="login-forgot-button"
                    onClick={() => {
                      setShowForgot(true)
                      setError('')
                      setMessage('')
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                {error && (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                )}

                <button
                  className="login-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            )}

            {!showForgot && (
              <p className="login-signup">
                Don’t have an account? <Link to="/register">Create account</Link>
              </p>
            )}
          </div>
        </section>

        <AuthBrandPanel />
      </div>
    </main>
  )
}

export default Login
