import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowRight, ShieldCheck } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import api from '../api/api.js'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)
    try {
      const response = await api.post('/auth/password/forgot', { email: email.trim().toLowerCase() })
      setMessage(response.data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Password recovery is temporarily unavailable. Try again later.')
    } finally {
      setLoading(false)
    }
  }

  return <AuthLayout mode="login"><div className="mx-auto w-full max-w-md">
    <div className="mb-5 flex justify-center"><span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><ShieldCheck className="h-4 w-4" />Account recovery</span></div>
    <div className="mb-6 text-center"><h1 className="mb-2 text-3xl font-bold text-gray-900">Forgot password?</h1><p className="text-gray-500">Enter your account email and we’ll send a secure reset link.</p></div>
    {message && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
    {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold text-gray-700">Email address<div className="relative mt-1.5"><Mail className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" /><input className="input-field w-full rounded-xl bg-white pl-11" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div></label><button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{loading ? 'Sending…' : <>Send reset link <ArrowRight className="h-4 w-4" /></>}</button></form>
    <p className="mt-6 text-center text-sm text-gray-500"><Link to="/login" className="font-semibold text-emerald-600 hover:underline">Back to sign in</Link></p>
  </div></AuthLayout>
}
