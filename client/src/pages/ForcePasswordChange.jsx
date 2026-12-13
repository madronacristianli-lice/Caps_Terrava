import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../api/api.js'
import { Lock, ShieldCheck } from 'lucide-react'

export default function ForcePasswordChange() {
  const { user, login } = useAuth()
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.new_password !== form.confirm) return setError('The new passwords do not match.')
    setLoading(true)
    try {
      const response = await api.put('/auth/password', form)
      login(response.data)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not change the password. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-emerald-50/60 p-4"><section className="w-full max-w-md rounded-2xl border border-emerald-100 bg-white p-7 shadow-xl"><div className="mb-5 flex justify-center"><span className="rounded-full bg-emerald-50 p-3 text-emerald-700"><ShieldCheck className="h-6 w-6" /></span></div><h1 className="text-center text-2xl font-bold text-gray-900">Change your temporary password</h1><p className="mt-2 text-center text-sm text-gray-600">For security, set a new password before continuing, {user?.first_name || 'seller'}.</p>{error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-gray-700">Temporary password<input className="input-field mt-1.5 w-full rounded-xl" type="password" autoComplete="current-password" value={form.current_password} onChange={(event) => setForm({ ...form, current_password: event.target.value })} required /></label>{[['new_password', 'New password'], ['confirm', 'Confirm new password']].map(([key, label]) => <label key={key} className="block text-sm font-semibold text-gray-700">{label}<span className="relative mt-1.5 block"><Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" /><input className="input-field w-full rounded-xl pl-11" type="password" autoComplete="new-password" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required /></span></label>)}<p className="text-xs text-gray-500">Use at least 8 characters, including an uppercase letter and a number or symbol.</p><button disabled={loading} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{loading ? 'Changing password…' : 'Set new password'}</button></form></section></main>
}
