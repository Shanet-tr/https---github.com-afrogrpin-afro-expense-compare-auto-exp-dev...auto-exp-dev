import React, { useEffect, useState } from 'react'
import { adminApi, currencyApi } from '../../services/api'
import toast from 'react-hot-toast'
import { CheckCircle, XCircle, ExternalLink, CalendarDays, Eye, Download, PauseCircle, X, MessageSquare } from 'lucide-react'
import ExpenseDetailModal from '../../components/ExpenseDetailModal'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import { downloadFromUrl } from '../../utils/download'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  HOLD: 'bg-orange-100 text-orange-700',
}

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [filter, setFilter] = useState('ALL')
  const [eventFilter, setEventFilter] = useState('ALL')
  const [events, setEvents] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState<Record<number, string>>({})
  const [reviewing, setReviewing] = useState<number | null>(null)
  const [holdModal, setHoldModal] = useState<any | null>(null)
  const [holdComment, setHoldComment] = useState('')
  const [detail, setDetail] = useState<any | null>(null)
  const [companyCurrency, setCompanyCurrency] = useState('INR')
  const [currencyReady, setCurrencyReady] = useState(false)

  const compSym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  const load = () => {
    setLoading(true)
    adminApi.getAllExpenses(filter === 'ALL' ? undefined : filter, eventFilter === 'ALL' ? undefined : eventFilter)
      .then(r => setExpenses(r.data))
      .finally(() => setLoading(false))
  }

  // Load company currency first; then fetch expenses so responses always reflect current currency.
  useEffect(() => {
    adminApi.getAllEvents().then(r => setEvents(r.data)).catch(() => {})
    currencyApi.getCompanyCurrency()
      .then(r => setCompanyCurrency(r.data.currency ?? 'INR'))
      .catch(() => {})
      .finally(() => setCurrencyReady(true))
  }, [])

  // Re-fetch whenever filters change OR after currency is resolved on first load.
  useEffect(() => { if (currencyReady) load() }, [filter, eventFilter, currencyReady])

  const review = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    setReviewing(id)
    try {
      const updated = await adminApi.reviewExpense(id, { status, comment: comment[id] })
      setExpenses(prev => prev.map(e => e.id === id ? updated.data : e))
      toast.success(`Expense ${status.toLowerCase()}`)
    } catch {
      toast.error('Review failed')
    } finally {
      setReviewing(null)
    }
  }

  const submitHold = async () => {
    if (!holdModal) return
    setReviewing(holdModal.id)
    try {
      const updated = await adminApi.reviewExpense(holdModal.id, { status: 'HOLD', comment: holdComment })
      setExpenses(prev => prev.map(e => e.id === holdModal.id ? updated.data : e))
      toast.success('Expense placed on hold')
      setHoldModal(null)
      setHoldComment('')
    } catch {
      toast.error('Failed to hold expense')
    } finally {
      setReviewing(null)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Expenses</h1>

      <div className="flex gap-2 mb-3 flex-wrap">
        {['ALL', 'PENDING', 'HOLD', 'APPROVED', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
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

      {eventFilter !== 'ALL' && (
        <div className="bg-purple-50 border border-purple-100 rounded-xl px-5 py-3 mb-5 flex items-center justify-between">
          <span className="text-sm text-purple-700 font-medium">{eventFilter}</span>
          <span className="text-lg font-bold text-purple-800">
            {compSym}{expenses.reduce((s, e) => s + (e.amount ?? 0), 0).toFixed(2)} {companyCurrency}
          </span>
        </div>
      )}

      {loading ? (
        <p className="text-gray-400 text-center py-10">Loading...</p>
      ) : (
        <div className="space-y-3">
          {expenses.map(exp => (
            <div key={exp.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[exp.status]}`}>
                      {exp.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    <span className="font-medium">{exp.employeeName}</span> · {exp.category?.replace('_', ' ')} · {exp.expenseDate}
                  </p>
                  {exp.eventName && (
                    <span className="inline-block mt-1 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                      {exp.eventName}
                    </span>
                  )}
                  {exp.vendorName && <p className="text-sm text-gray-400">Vendor: {exp.vendorName}</p>}
                  {exp.invoiceNumber && <p className="text-sm text-gray-400">Invoice #: {exp.invoiceNumber}</p>}
                  <button onClick={() => setDetail(exp)}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1">
                    <Eye size={12} /> View Details
                  </button>
                </div>
                <div className="text-right shrink-0 ml-2">
                  {/* Converted amount in company currency */}
                  {(() => {
                    const expCompCur = exp.companyCurrency ?? companyCurrency
                    const expCompSym = CURRENCY_SYMBOLS[expCompCur] ?? expCompCur
                    const expOrigCur = exp.originalCurrency
                    const expOrigSym = expOrigCur ? (CURRENCY_SYMBOLS[expOrigCur] ?? expOrigCur) : expCompSym
                    const isDiff = expOrigCur && expOrigCur !== expCompCur
                    return (
                      <>
                        <p className="text-xl font-bold text-gray-900">
                          {expCompSym}{Number(exp.convertedAmount ?? exp.amount).toFixed(2)}
                          <span className="text-xs text-gray-400 ml-1 font-normal">{expCompCur}</span>
                        </p>
                        {isDiff ? (
                          <p className="text-xs text-gray-500 mt-0.5">
                            <span className="font-medium">
                              {expOrigSym}{Number(exp.originalAmount).toFixed(2)} {expOrigCur}
                            </span>
                            {' '}·{' '}
                            <span className="text-gray-400">
                              1 {expOrigCur} = {expCompSym}{Number(exp.exchangeRate).toFixed(4)}
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-gray-400 mt-0.5">No conversion required</p>
                        )}
                      </>
                    )
                  })()}
                  {exp.invoiceUrl && (
                    <span className="inline-flex items-center gap-1.5 mt-1">
                      <a href={exp.invoiceUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        Invoice <ExternalLink size={12} />
                      </a>
                      {exp.invoiceDownloadUrl && (
                        <button onClick={() => downloadFromUrl(exp.invoiceDownloadUrl)}
                          className="inline-flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                          <Download size={10} /> Save
                        </button>
                      )}
                    </span>
                  )}
                  {exp.attachmentUrl && (
                    <span className="inline-flex items-center gap-1.5 mt-1">
                      <a href={exp.attachmentUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-green-600 hover:underline">
                        Attachment <ExternalLink size={12} />
                      </a>
                      {exp.attachmentDownloadUrl && (
                        <button onClick={() => downloadFromUrl(exp.attachmentDownloadUrl)}
                          className="inline-flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-green-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                          <Download size={10} /> Save
                        </button>
                      )}
                    </span>
                  )}
                </div>
              </div>

              {/* Employee's hold response — shown to admin when expense comes back to PENDING */}
              {exp.employeeResponse && (
                <div className="border-t border-orange-100 pt-3 mt-2 bg-orange-50 rounded-xl px-3 pb-3">
                  <p className="text-xs font-semibold text-orange-700 mb-1 flex items-center gap-1">
                    <MessageSquare size={12} /> Employee Response
                  </p>
                  <p className="text-sm text-gray-700 italic">"{exp.employeeResponse}"</p>
                  {exp.responseAttachmentUrl && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <a href={exp.responseAttachmentUrl} target="_blank" rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                        <ExternalLink size={11} /> View Document
                      </a>
                      {exp.responseAttachmentDownloadUrl && (
                        <button onClick={() => downloadFromUrl(exp.responseAttachmentDownloadUrl)}
                          className="inline-flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                          <Download size={10} /> Save
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {exp.status === 'PENDING' && (
                <div className="border-t border-gray-100 pt-3 space-y-2">
                  <input
                    value={comment[exp.id] || ''}
                    onChange={e => setComment(prev => ({ ...prev, [exp.id]: e.target.value }))}
                    placeholder="Add comment (optional)..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => review(exp.id, 'APPROVED')}
                      disabled={reviewing === exp.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition disabled:opacity-60">
                      <CheckCircle size={15} /> Approve
                    </button>
                    <button onClick={() => review(exp.id, 'REJECTED')}
                      disabled={reviewing === exp.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition disabled:opacity-60">
                      <XCircle size={15} /> Reject
                    </button>
                    <button onClick={() => { setHoldModal(exp); setHoldComment('') }}
                      disabled={reviewing === exp.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-orange-400 hover:bg-orange-500 text-white text-sm rounded-lg transition disabled:opacity-60">
                      <PauseCircle size={15} /> Hold
                    </button>
                  </div>
                </div>
              )}
              {exp.adminComment && exp.status !== 'PENDING' && exp.status !== 'HOLD' && (
                <p className="text-sm text-gray-500 border-t border-gray-100 pt-2 mt-2 italic">
                  Comment: "{exp.adminComment}"
                </p>
              )}
              {exp.holdComment && exp.status === 'HOLD' && (
                <div className="border-t border-orange-100 pt-2 mt-2">
                  <p className="text-xs text-orange-600 font-semibold mb-0.5">Hold Reason / Request:</p>
                  <p className="text-sm text-gray-600 italic">"{exp.holdComment}"</p>
                  <p className="text-xs text-gray-400 mt-1">Waiting for employee response...</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {detail && <ExpenseDetailModal expense={detail} onClose={() => setDetail(null)} currentCompanyCurrency={companyCurrency} />}

      {/* Hold Modal */}
      {holdModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div>
                <h2 className="font-bold text-gray-900">Place on Hold</h2>
                <p className="text-xs text-gray-500 mt-0.5">{holdModal.title} · {holdModal.employeeName}</p>
              </div>
              <button onClick={() => setHoldModal(null)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Request / Comment to Employee <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={holdComment}
                  onChange={e => setHoldComment(e.target.value)}
                  placeholder="e.g. Please attach the original receipt or provide invoice number..."
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-400 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setHoldModal(null)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={submitHold} disabled={!holdComment.trim() || reviewing === holdModal.id}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-orange-400 hover:bg-orange-500 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60">
                  <PauseCircle size={15} /> {reviewing === holdModal.id ? 'Holding...' : 'Place on Hold'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
