import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react'
import api from '../../api/api.js'

const emptyFilters = { q: '', module: '', role: '', status: '', from: '', to: '' }
const formatDate = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
const fieldClass = 'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-emerald-500'

export default function AdminActivityLogs() {
  const [filters, setFilters] = useState(emptyFilters)
  const [draft, setDraft] = useState(filters)
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ logs: [], total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dateError, setDateError] = useState('')

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/admin/activity-logs', { params: { ...filters, page, limit: 25 } })
      setData(response.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load activity logs.')
    } finally {
      setLoading(false)
    }
  }, [filters, page])

  useEffect(() => { void loadLogs() }, [loadLogs])

  const applyFilters = (event) => {
    event.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) {
      setDateError('The start date must be on or before the end date.')
      return
    }
    setDateError('')
    event.currentTarget.querySelector('details')?.removeAttribute('open')
    setPage(1)
    setFilters({ ...draft })
  }

  return (
    <section className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">System activity</h2>
          <p className="mt-1 text-sm text-gray-500">See who did what and when, including notification events.</p>
        </div>
        <button type="button" onClick={() => void loadLogs()} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-emerald-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <form onSubmit={applyFilters} className="space-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Find activity</h3>
          <p className="mt-1 text-xs text-gray-500">Search or choose filters, then select Apply filters.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative sm:col-span-2 xl:col-span-4">
            <span className="sr-only">Search activity</span>
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input className={`${fieldClass} w-full py-2.5 pl-9`} value={draft.q} onChange={(event) => setDraft({ ...draft, q: event.target.value })} placeholder="Search by user, action, or module" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-gray-600">Module
            <select className={`${fieldClass} block w-full`} value={draft.module} onChange={(event) => setDraft({ ...draft, module: event.target.value })}>
              <option value="">All modules</option><option value="authentication">Authentication</option><option value="admin">Admin</option><option value="listings">Listings</option><option value="transactions">Transactions</option><option value="inquiries">Inquiries</option><option value="installments">Installments</option><option value="auth">Profile and password</option><option value="blockchain">Blockchain</option><option value="notifications">Notifications</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-gray-600">User role
            <select className={`${fieldClass} block w-full`} value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })}>
              <option value="">All roles</option><option value="admin">Admin</option><option value="seller">Seller</option><option value="buyer">Buyer</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-gray-600">Result
            <select className={`${fieldClass} block w-full`} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
              <option value="">All results</option><option value="success">Success</option><option value="denied">Denied</option><option value="failure">Failure</option>
            </select>
          </label>
          <div className="space-y-1.5 text-xs font-semibold text-gray-600">
            <span>Date range</span>
            <details className="relative">
              <summary className={`${fieldClass} flex min-h-[38px] cursor-pointer list-none items-center gap-2 font-normal hover:border-emerald-400`}>
                <CalendarDays className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="truncate">{draft.from || draft.to ? `${formatDate(draft.from) || 'Any start'} ? ${formatDate(draft.to) || 'Any end'}` : 'All dates'}</span>
              </summary>
              <div className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-3rem)] space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
                <p className="text-sm font-bold text-gray-900">Choose a date range</p>
                <label className="block space-y-1">From <input className={`${fieldClass} block w-full font-normal`} type="date" value={draft.from} onChange={(event) => { setDateError(''); setDraft({ ...draft, from: event.target.value }) }} /></label>
                <label className="block space-y-1">To <input className={`${fieldClass} block w-full font-normal`} type="date" value={draft.to} onChange={(event) => { setDateError(''); setDraft({ ...draft, to: event.target.value }) }} /></label>
                <button type="button" onClick={() => { setDateError(''); setDraft({ ...draft, from: '', to: '' }) }} className="text-xs font-semibold text-emerald-700 hover:underline">Clear dates</button>
              </div>
            </details>
          </div>
        </div>
        {dateError && <p role="alert" className="text-sm text-red-700">{dateError}</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
          <button className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800" type="submit">Apply filters</button>
          <button type="button" onClick={() => { setDraft(emptyFilters); setFilters(emptyFilters); setDateError(''); setPage(1) }} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100">Clear filters</button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {error && <div role="alert" className="border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 text-sm text-gray-500"><span>{data.total.toLocaleString()} records</span><span>Page {page} of {Math.max(1, data.pages)}</span></div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100 text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Module</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Result</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? <tr><td colSpan="6" className="px-4 py-10 text-center text-gray-500">Loading activity…</td></tr>
                : data.logs.length === 0 ? <tr><td colSpan="6" className="px-4 py-10 text-center text-gray-500">No matching activity found.</td></tr>
                  : data.logs.map((log) => <tr key={log.id} className="align-top hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(log.created_at).toLocaleString('en-PH')}</td>
                    <td className="px-4 py-3"><span className="block font-semibold text-gray-800">{log.user_name || 'System'}</span><span className="block text-xs text-gray-400">{log.user_id ? `ID #${log.user_id}` : ''}</span><span className="capitalize text-xs text-gray-400">{log.user_role || 'system'}</span></td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium capitalize text-gray-700">{String(log.action).replaceAll('_', ' ')}</td>
                    <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-600">{log.module}</td>
                    <td className="max-w-sm px-4 py-3 text-gray-600">{log.description}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-bold capitalize ${log.status === 'success' ? 'bg-emerald-50 text-emerald-700' : log.status === 'denied' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{log.status}</span></td>
                  </tr>)}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-4 py-3">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" disabled={page >= data.pages || loading} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  )
}
