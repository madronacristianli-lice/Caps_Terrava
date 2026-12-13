import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import api from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [completed, setCompleted] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const token = params.get('token') || ''

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!token) return setError('This reset link is missing its token. Request a new link.')
    if (password !== confirm) return setError('The passwords do not match.')
    setLoading(true)
    try {
      await api.post('/auth/password/reset', { token, new_password: password })
      if (user) setCompleted(true)
      else navigate('/login', { replace: true, state: { passwordReset: true } })
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Password reset failed. Request a new reset link.')
    } finally {
      setLoading(false)
    }
  }

  return <AuthLayout mode="login"><div className="mx-auto w-full max-w-md">
    <div className="mb-5 flex justify-center"><span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><ShieldCheck className="h-4 w-4" />Secure password reset</span></div>
    <div className="mb-6 text-center"><h1 className="mb-2 text-3xl font-bold text-gray-900">Create a new password</h1><p className="text-gray-500">Choose a strong password for your Terrava account.</p></div>
    {completed ? <div role="status" className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">Password reset successfully. <Link to="/" className="font-semibold underline">Return to Terrava</Link></div> : <>
    {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold text-gray-700">New password<div className="relative mt-1.5"><Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" /><input className="input-field w-full rounded-xl bg-white pl-11" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></div></label><p className="-mt-2 text-xs text-gray-500">At least 8 characters, one uppercase letter, and one number or symbol.</p><label className="block text-sm font-semibold text-gray-700">Confirm password<input className="input-field mt-1.5 w-full rounded-xl bg-white" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required /></label><button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{loading ? 'Saving…' : <>Reset password <ArrowRight className="h-4 w-4" /></>}</button></form>
    <p className="mt-6 text-center text-sm text-gray-500"><Link to={user ? "/" : "/login"} className="font-semibold text-emerald-600 hover:underline">{user ? "Back to Terrava" : "Back to sign in"}</Link></p></>}
  </div></AuthLayout>
}
