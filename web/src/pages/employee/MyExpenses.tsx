import React, { useEffect, useState } from 'react'
import { expenseApi, currencyApi, categoryApi } from '../../services/api'
import { FileText, CalendarDays, Eye, Pencil, Trash2, X, Save, Download, PauseCircle, Send, Paperclip } from 'lucide-react'
import toast from 'react-hot-toast'
import ExpenseDetailModal from '../../components/ExpenseDetailModal'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import { downloadFromUrl } from '../../utils/download'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  HOLD: 'bg-orange-100 text-orange-700',
}

export default function MyExpenses() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [events, setEvents] = useState<string[]>([])
  const [eventFilter, setEventFilter] = useState('ALL')
  const [detail, setDetail] = useState<any | null>(null)
  const [editExp, setEditExp] = useState<any | null>(null)
  const [saving, setSaving] = useState(false)
  const [companyCurrency, setCompanyCurrency] = useState<string>('INR')
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([])
  const [respondingTo, setRespondingTo] = useState<any | null>(null)
  const [holdResponse, setHoldResponse] = useState('')
  const [holdFile, setHoldFile] = useState<File | null>(null)
  const [submittingResponse, setSubmittingResponse] = useState(false)

  const load = () => {
    expenseApi.getMyExpenses()
      .then(r => setExpenses(r.data))
      .finally(() => setLoading(false))
    expenseApi.getEvents().then(r => setEvents(r.data)).catch(() => {})
    currencyApi.getCompanyCurrency().then(r => setCompanyCurrency(r.data.currency ?? 'INR')).catch(() => {})
    categoryApi.getAll().then(r => setCategories(r.data)).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const filtered = expenses
    .filter(e => statusFilter === 'ALL' || e.status === statusFilter)
    .filter(e => eventFilter === 'ALL' || e.eventName === eventFilter)

  const eventTotal = eventFilter !== 'ALL'
    ? filtered.reduce((sum, e) => sum + (e.amount ?? 0), 0)
    : null

  const compSym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this expense?')) return
    try {
      await expenseApi.deleteExpense(id)
      setExpenses(prev => prev.filter(e => e.id !== id))
      toast.success('Expense deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handleSaveEdit = async () => {
    if (!editExp) return
    setSaving(true)
    try {
      const res = await expenseApi.updateExpense(editExp.id, {
        title: editExp.title,
        amount: editExp.amount,
        expenseDate: editExp.expenseDate,
        category: editExp.category,
        description: editExp.description,
        eventName: editExp.eventName,
      })
      setExpenses(prev => prev.map(e => e.id === editExp.id ? res.data : e))
      setEditExp(null)
      toast.success('Expense updated')
    } catch {
      toast.error('Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const handleRespondToHold = async () => {
    if (!respondingTo) return
    setSubmittingResponse(true)
    try {
      const res = await expenseApi.respondToHold(respondingTo.id, holdResponse, holdFile ?? undefined)
      setExpenses(prev => prev.map(e => e.id === respondingTo.id ? res.data : e))
      setRespondingTo(null)
      setHoldResponse('')
      setHoldFile(null)
      toast.success('Response submitted')
    } catch {
      toast.error('Failed to submit response')
    } finally {
      setSubmittingResponse(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Expenses</h1>

      <div className="flex gap-2 mb-3 flex-wrap">
        {['ALL', 'PENDING', 'HOLD', 'APPROVED', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              statusFilter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
            }`}>
            {s}
          </button>
        ))}
      </div>

      {events.length > 0 && (
        <div className="flex gap-2 mb-5 flex-wrap items-center">
          <CalendarDays size={15} className="text-gray-400" />
          {['ALL', ...events].map(ev => (
            <button key={ev} onClick={() => setEventFilter(ev)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                eventFilter === ev ? 'bg-purple-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-purple-300'
              }`}>
              {ev === 'ALL' ? 'All Events' : ev}
            </button>
          ))}
        </div>
      )}

      {eventTotal !== null && (
        <div className="bg-purple-50 border border-purple-100 rounded-xl px-5 py-3 mb-5 flex items-center justify-between">
          <span className="text-sm text-purple-700 font-medium">{eventFilter}</span>
          <span className="text-lg font-bold text-purple-800">{compSym}{eventTotal.toFixed(2)}</span>
        </div>
      )}

      {loading ? (
        <p className="text-gray-400 text-center py-10">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <FileText size={48} className="mx-auto mb-3 opacity-30" />
          <p>No expenses found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(exp => (
            <div key={exp.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                  {exp.category && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 text-xs font-semibold tracking-wide">
                      {exp.category.replace(/_/g, ' ')}
                    </span>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">{exp.expenseDate}</p>
                  {exp.eventName && (
                    <span className="inline-block mt-1 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                      {exp.eventName}
                    </span>
                  )}
                  {exp.adminComment && exp.status !== 'HOLD' && (
                    <p className="text-sm text-gray-500 mt-1 italic">"{exp.adminComment}"</p>
                  )}
                  {exp.status === 'HOLD' && exp.holdComment && (
                    <div className="mt-2 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                      <p className="text-xs font-semibold text-orange-700 flex items-center gap-1 mb-0.5">
                        <PauseCircle size={11} /> Admin Request
                      </p>
                      <p className="text-xs text-gray-700">"{exp.holdComment}"</p>
                    </div>
                  )}
                </div>
                <div className="text-right ml-3 shrink-0">
                  <p className="text-lg font-bold text-gray-900">
                    {compSym}{Number(exp.amount).toFixed(2)}
                  </p>
                  {exp.originalCurrency && exp.originalCurrency !== companyCurrency && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      {(CURRENCY_SYMBOLS[exp.originalCurrency] ?? exp.originalCurrency)}
                      {Number(exp.originalAmount).toFixed(2)} · @{Number(exp.exchangeRate).toFixed(2)}
                    </p>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[exp.status]}`}>
                    {exp.status}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                <button onClick={() => setDetail(exp)}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 transition px-2 py-1 rounded hover:bg-blue-50">
                  <Eye size={13} /> View
                </button>
                {exp.status === 'PENDING' && (
                  <>
                    <button onClick={() => setEditExp({ ...exp })}
                      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-amber-600 transition px-2 py-1 rounded hover:bg-amber-50">
                      <Pencil size={13} /> Edit
                    </button>
                    <button onClick={() => handleDelete(exp.id)}
                      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-600 transition px-2 py-1 rounded hover:bg-red-50">
                      <Trash2 size={13} /> Delete
                    </button>
                  </>
                )}
                {exp.status === 'HOLD' && (
                  <button onClick={() => { setRespondingTo(exp); setHoldResponse(''); setHoldFile(null) }}
                    className="flex items-center gap-1.5 text-xs text-white bg-orange-400 hover:bg-orange-500 transition px-3 py-1.5 rounded-lg font-medium">
                    <Send size={12} /> Respond
                  </button>
                )}
                {(exp.invoiceUrl || exp.attachmentUrl) && (
                  <div className="flex items-center gap-3 ml-auto flex-wrap">
                    {exp.invoiceUrl && (
                      <span className="flex items-center gap-1.5">
                        <a href={exp.invoiceUrl} target="_blank" rel="noreferrer"
                          className="text-xs text-blue-600 hover:underline">
                          View Invoice
                        </a>
                        {exp.invoiceDownloadUrl && (
                          <button onClick={() => downloadFromUrl(exp.invoiceDownloadUrl)}
                            className="flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                            <Download size={10} /> Save
                          </button>
                        )}
                      </span>
                    )}
                    {exp.attachmentUrl && (
                      <span className="flex items-center gap-1.5">
                        <a href={exp.attachmentUrl} target="_blank" rel="noreferrer"
                          className="text-xs text-green-600 hover:underline">
                          View Attachment
                        </a>
                        {exp.attachmentDownloadUrl && (
                          <button onClick={() => downloadFromUrl(exp.attachmentDownloadUrl)}
                            className="flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-green-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                            <Download size={10} /> Save
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {detail && <ExpenseDetailModal expense={detail} onClose={() => setDetail(null)} currentCompanyCurrency={companyCurrency} />}

      {/* Respond to Hold Modal */}
      {respondingTo && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div>
                <h2 className="font-bold text-gray-900">Respond to Hold</h2>
                <p className="text-xs text-gray-500 mt-0.5">{respondingTo.title}</p>
              </div>
              <button onClick={() => setRespondingTo(null)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              {respondingTo.holdComment && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
                  <p className="text-xs font-semibold text-orange-700 mb-1">Admin Request:</p>
                  <p className="text-sm text-gray-700">"{respondingTo.holdComment}"</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Your Response</label>
                <textarea
                  value={holdResponse}
                  onChange={e => setHoldResponse(e.target.value)}
                  placeholder="Explain or provide the requested information..."
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-400 outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Attach Document <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer border border-dashed border-gray-300 rounded-lg px-4 py-3 hover:border-orange-400 transition">
                  <Paperclip size={15} className="text-gray-400" />
                  <span className="text-sm text-gray-500">
                    {holdFile ? holdFile.name : 'Click to attach a file'}
                  </span>
                  <input type="file" className="hidden" onChange={e => setHoldFile(e.target.files?.[0] ?? null)} />
                </label>
                {holdFile && (
                  <button onClick={() => setHoldFile(null)} className="text-xs text-red-500 hover:underline mt-1">
                    Remove file
                  </button>
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setRespondingTo(null)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={handleRespondToHold} disabled={!holdResponse.trim() || submittingResponse}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-orange-400 hover:bg-orange-500 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60">
                  <Send size={14} /> {submittingResponse ? 'Submitting...' : 'Submit Response'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editExp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Edit Expense</h2>
              <button onClick={() => setEditExp(null)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input value={editExp.title} onChange={e => setEditExp((p: any) => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ({companyCurrency})</label>
                  <input type="number" step="0.01" value={editExp.amount}
                    onChange={e => setEditExp((p: any) => ({ ...p, amount: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" value={editExp.expenseDate}
                    onChange={e => setEditExp((p: any) => ({ ...p, expenseDate: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={editExp.category}
                  onChange={e => setEditExp((p: any) => ({ ...p, category: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={editExp.description || ''}
                  onChange={e => setEditExp((p: any) => ({ ...p, description: e.target.value }))}
                  rows={3} className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setEditExp(null)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={handleSaveEdit} disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60">
                  <Save size={14} /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
