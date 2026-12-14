import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck, ShieldCheck } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import api from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

export default function VerifyEmail() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [email, setEmail] = useState(() => String(searchParams.get('email') || '').trim().toLowerCase())
  const [expiresAt, setExpiresAt] = useState(() => searchParams.get('expiresAt') || '')
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const [verifiedMessage, setVerifiedMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { user, loading: authLoading, login } = useAuth()
  const { addToast } = useToast()

  useEffect(() => {
    if (!expiresAt) return undefined
    const updateCountdown = () => setRemainingSeconds(Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)))
    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [expiresAt])

  const formattedCountdown = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`

  const verify = async (event) => {
    event.preventDefault()
    if (authLoading) return
    setError('')
    setLoading(true)
    try {
      const response = await api.post('/auth/register/verify', { email, code })
      if (response.data.token && !user) {
        login(response.data)
        addToast('Email verified and account created.', 'success')
        navigate('/', { replace: true })
        return
      }
      setVerifiedMessage(response.data.token
        ? 'Your account is ready. Sign in after signing out of your current account, or use another browser.'
        : response.data.email_changed
        ? 'Email updated. Sign in with the new email address and your existing password.'
        : 'Your email is verified. Sign in with the temporary password in your seller invitation email.')
      setVerified(true)
      addToast('Email verified. You can now sign in.', 'success')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Email verification failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    setError('')
    setLoading(true)
    try {
      const response = await api.post('/auth/register/resend', { email })
      if (response.data.expiresAt) {
        setExpiresAt(response.data.expiresAt)
        const nextParams = new URLSearchParams(searchParams)
        nextParams.set('expiresAt', response.data.expiresAt)
        setSearchParams(nextParams, { replace: true })
      }
      addToast('A new verification code was sent to your email.', 'success')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not resend the verification code.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-5 flex justify-center">
          <span className="rounded-full border border-emerald-100 bg-emerald-50 p-3 text-emerald-700"><MailCheck className="h-6 w-6" /></span>
        </div>
        <h1 className="text-center text-3xl font-bold text-gray-900">Verify your email</h1>
        <p className="mt-2 text-center text-sm text-gray-500">Enter the 6-digit code from your Terrava verification email.</p>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {verified ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-emerald-700" />
            <p className="font-semibold text-emerald-900">Your email is verified.</p>
            <p className="text-sm text-emerald-800">{verifiedMessage}</p>
            {user && <p className="text-sm text-emerald-800">You are still signed in to your current account. To sign in as the seller, sign out first or use another browser.</p>}
            <button onClick={() => navigate(user ? (user.role === 'admin' ? '/admin' : '/') : '/login')} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">{user ? 'Return to dashboard' : 'Continue to sign in'}</button>
          </div>
        ) : (
          <form onSubmit={verify} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-gray-700">Email address
              <input type="email" autoComplete="email" className="input-field mt-1.5 w-full rounded-xl" value={email} onChange={(event) => setEmail(event.target.value.trim().toLowerCase())} required />
            </label>
            <label className="block text-sm font-semibold text-gray-700">Verification code
              <input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" className="input-field mt-1.5 w-full rounded-xl text-center text-xl tracking-[0.5em]" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} required />
            </label>
            <p role="status" aria-live="polite" className={`rounded-lg px-3 py-2 text-sm ${expiresAt && remainingSeconds === 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
              {expiresAt ? remainingSeconds > 0 ? <>Enter the code within <strong className="tabular-nums">{formattedCountdown}</strong>. Codes expire after 3 minutes.</> : <>This code has expired. Request a new code to continue.</> : 'Your 6-digit code is valid for 3 minutes after it is sent.'}
            </p>
            <p className="text-xs text-gray-500">You can resend a code once the 60-second wait has passed.</p>
            <button type="submit" disabled={authLoading || loading || code.length !== 6 || (Boolean(expiresAt) && remainingSeconds === 0)} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{loading ? 'Verifying…' : 'Verify email'}</button>
            <button type="button" onClick={resend} disabled={loading || !email} className="w-full py-2 text-sm font-semibold text-emerald-700 disabled:opacity-60">Resend verification code</button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-500">{user ? <>Already verified? <Link to={user.role === 'admin' ? '/admin' : '/'} className="font-semibold text-emerald-700 hover:underline">Return to dashboard</Link></> : <>Already verified? <Link to="/login" className="font-semibold text-emerald-700 hover:underline">Sign in</Link></>}</p>
      </div>
    </AuthLayout>
  )
}
