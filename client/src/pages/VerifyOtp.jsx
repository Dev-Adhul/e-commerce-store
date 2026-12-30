
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, setAuth } from '../services/api'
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

function VerifyOtp() {
  const navigate = useNavigate()
  const inputRefs = useRef([])

  const [email] = useState(
    () => sessionStorage.getItem('pendingRegistrationEmail') || ''
  )

  const [expiresAt, setExpiresAt] = useState(
    () => Number(sessionStorage.getItem('pendingRegistrationExpiry')) || 0
  )

  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timeLeft, setTimeLeft] = useState(0)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!email) {
      navigate('/register')
      return
    }

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000)
      )

      setTimeLeft(remaining)
    }

    updateTimer()

    const interval = setInterval(updateTimer, 1000)

    return () => clearInterval(interval)
  }, [email, expiresAt, navigate])

  function handleOtpChange(index, value) {
    const digits = value.replace(/\D/g, '')

    if (!digits) {
      setOtp((previous) => {
        const updated = [...previous]
        updated[index] = ''
        return updated
      })
      return
    }

    // Support pasting the complete OTP into any box.
    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6).split('')

      setOtp((previous) => {
        const updated = [...previous]

        pastedDigits.forEach((digit, digitIndex) => {
          updated[digitIndex] = digit
        })

        return updated
      })

      inputRefs.current[Math.min(pastedDigits.length, 5)]?.focus()
      return
    }

    setOtp((previous) => {
      const updated = [...previous]
      updated[index] = digits
      return updated
    })

    if (index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }

    if (event.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  function handlePaste(event) {
    event.preventDefault()

    const pastedDigits = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6)
      .split('')

    if (pastedDigits.length === 0) return

    setOtp((previous) => {
      const updated = [...previous]

      pastedDigits.forEach((digit, index) => {
        updated[index] = digit
      })

      return updated
    })

    inputRefs.current[Math.min(pastedDigits.length, 5)]?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    const enteredOtp = otp.join('')

    if (enteredOtp.length !== 6) {
      setMessageType('error')
      setMessage('Please enter all six digits of the verification code.')
      return
    }

    try {
      setLoading(true)

      const data = await apiRequest('/users/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: enteredOtp })
      })

      setAuth(data.token, data.user)

      sessionStorage.removeItem('pendingRegistrationEmail')
      sessionStorage.removeItem('pendingRegistrationExpiry')

      navigate('/', {
        state: {
          message: 'Your account has been verified successfully.'
        }
      })
    } catch (err) {
      setMessageType('error')
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!email) {
      navigate('/register')
      return
    }

    setMessage('')

    try {
      setResending(true)

      await apiRequest('/users/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email })
      })

      const newExpiry = Date.now() + 5 * 60 * 1000

      sessionStorage.setItem(
        'pendingRegistrationExpiry',
        String(newExpiry)
      )

      setExpiresAt(newExpiry)
      setOtp(['', '', '', '', '', ''])
      setMessageType('success')
      setMessage('A new verification code has been sent to your email.')

      inputRefs.current[0]?.focus()
    } catch (err) {
      setMessageType('error')
      setMessage(err.message)
    } finally {
      setResending(false)
    }
  }

  const formattedTime = `${Math.floor(timeLeft / 60)}:${String(
    timeLeft % 60
  ).padStart(2, '0')}`

  if (!email) return null

  return (
    <main className="auth-page">
      <div className="account-card otp-card">
        <section className="account-form-panel">
          <div className="account-content">
            <Link to="/" className="account-logo">
              <img src={logo} alt="VoltNest" className="vn-auth-logo-img" />
            </Link>

            <div className="account-heading">
              <h1>Verify your email</h1>
              <p>
                We've sent a verification code to your email address.
                Enter the code below to verify your account.
              </p>
            </div>

            <form className="account-form" onSubmit={handleSubmit}>
              <div className="otp-field">
                <label>Verification code</label>

                <div className="otp-input-row">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        inputRefs.current[index] = element
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength="1"
                      value={digit}
                      aria-label={`Verification code digit ${index + 1}`}
                      onChange={(event) =>
                        handleOtpChange(index, event.target.value)
                      }
                      onKeyDown={(event) => handleKeyDown(index, event)}
                      onPaste={handlePaste}
                    />
                  ))}
                </div>
              </div>

              <div className="otp-resend-row">
                <span>
                  {timeLeft > 0
                    ? `Code expires in ${formattedTime}`
                    : "Didn't receive the code?"}
                </span>

                <button
                  type="button"
                  className="otp-resend-button"
                  onClick={handleResend}
                  disabled={timeLeft > 0 || resending}
                >
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </div>

              {message && (
                <p
                  className={
                    messageType === 'success'
                      ? 'account-success'
                      : 'account-error'
                  }
                  role="status"
                >
                  {message}
                </p>
              )}

              <button
                className="account-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Verifying...' : 'Verify email'}
              </button>
            </form>

            <p className="account-back">
              <Link to="/register">← Back to Registration</Link>
            </p>
          </div>
        </section>

        <AuthBrandPanel />
      </div>
    </main>
  )
}

export default VerifyOtp
