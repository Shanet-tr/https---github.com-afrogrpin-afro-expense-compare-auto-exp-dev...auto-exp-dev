import React, { useEffect, useRef, useState } from 'react'
import { settlementApi, currencyApi } from '../../services/api'
import toast from 'react-hot-toast'
import {
  CheckCircle, XCircle, Clock, ArrowDownCircle, ArrowUpCircle,
  AlertTriangle, History, X, Printer, Upload, RefreshCw, Plus, Download,
} from 'lucide-react'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import { downloadFromUrl } from '../../utils/download'

const PAYMENT_MODES = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'SALARY_DEDUCTION']
const STATUS_COLORS: Record<string, string> = {
  PENDING:  'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
}

// ── Receipt print helper ────────────────────────────────────────────────────
function printReceipt(s: any, sym: string) {
  const w = window.open('', '_blank', 'width=600,height=700')
  if (!w) return
  w.document.write(`
    <html><head><title>Settlement Receipt #${s.id}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:32px;color:#111}
      h1{font-size:20px;margin-bottom:4px}
      .sub{color:#555;font-size:13px;margin-bottom:24px}
      table{width:100%;border-collapse:collapse}
      td{padding:8px 0;border-bottom:1px solid #eee;font-size:14px}
      td:first-child{color:#666;width:45%}
      td:last-child{font-weight:600}
      .badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:12px}
      .APPROVED{background:#dcfce7;color:#16a34a}
      .PENDING{background:#fef9c3;color:#a16207}
      .REJECTED{background:#fee2e2;color:#dc2626}
      .footer{margin-top:32px;font-size:12px;color:#888;text-align:center}
    </style>
    </head><body>
    <h1>Settlement Receipt</h1>
    <div class="sub">Receipt #${s.id} &bull; Generated ${new Date().toLocaleString()}</div>
    <table>
      <tr><td>Employee</td><td>${s.employeeName}</td></tr>
      <tr><td>Email</td><td>${s.employeeEmail}</td></tr>
      <tr><td>Department</td><td>${s.department || '—'}</td></tr>
      <tr><td>Settlement Type</td><td>${s.type === 'EMPLOYEE_RETURN' ? 'Employee Return' : 'Company Reimbursement'}</td></tr>
      <tr><td>Amount</td><td>${sym}${Number(s.amount).toFixed(2)} ${s.currency}</td></tr>
      <tr><td>Payment Mode</td><td>${s.paymentMode?.replace('_', ' ')}</td></tr>
      <tr><td>Transaction Ref</td><td>${s.transactionReference || '—'}</td></tr>
      <tr><td>Settlement Date</td><td>${s.settlementDate}</td></tr>
      <tr><td>Status</td><td><span class="badge ${s.status}">${s.status}</span></td></tr>
      <tr><td>Notes</td><td>${s.notes || '—'}</td></tr>
      <tr><td>Review Note</td><td>${s.reviewNote || '—'}</td></tr>
      <tr><td>Created By</td><td>${s.createdByName || '—'}</td></tr>
      <tr><td>Reviewed By</td><td>${s.reviewedByName || '—'}</td></tr>
      <tr><td>Created At</td><td>${s.createdAt?.slice(0, 16).replace('T', ' ')}</td></tr>
    </table>
    <div class="footer">This is a system-generated receipt. - Afro Expense</div>
    </body></html>`)
  w.document.close()
  w.print()
}

export default function AdminSettlement() {
  const [tab, setTab] = useState<'overview' | 'create' | 'history'>('overview')
  const [employees, setEmployees]           = useState<any[]>([])
  const [balances, setBalances]             = useState<any[]>([])
  const [settlements, setSettlements]       = useState<any[]>([])
  const [selectedEmpId, setSelectedEmpId]   = useState<number | ''>('')
  const [empBalance, setEmpBalance]         = useState<any | null>(null)
  const [empSettlements, setEmpSettlements] = useState<any[]>([])
  const [companyCurrency, setCompanyCurrency] = useState('INR')
  const [loading, setLoading]               = useState(false)
  const [submitting, setSubmitting]         = useState(false)
  const [reviewId, setReviewId]             = useState<number | null>(null)
  const [reviewNote, setReviewNote]         = useState('')
  const [reviewAction, setReviewAction]     = useState<'approve' | 'reject' | null>(null)
  const [attachUploading, setAttachUploading] = useState(false)
  const attachRef                           = useRef<HTMLInputElement>(null)

  // Form state
  const [form, setForm] = useState({
    type: '',
    amount: '',
    paymentMode: '',
    transactionReference: '',
    settlementDate: new Date().toISOString().slice(0, 10),
    notes: '',
    attachmentUrl: '',
    attachmentKey: '',
  })

  const sym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  // ── Load ─────────────────────────────────────────────────────────────────
  const loadAll = () => {
    setLoading(true)
    Promise.all([
      settlementApi.getAllBalances(),
      settlementApi.getAll(),
      currencyApi.getCompanyCurrency(),
    ]).then(([b, s, c]) => {
      setBalances(b.data || [])
      setSettlements(s.data || [])
      setCompanyCurrency(c.data?.currency ?? 'INR')
    }).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { loadAll() }, [])

  // When employee is selected in create form, load their balance
  useEffect(() => {
    if (!selectedEmpId) { setEmpBalance(null); setEmpSettlements([]); setForm(f => ({ ...f, type: '', amount: '' })); return }
    settlementApi.getBalance(Number(selectedEmpId)).then(r => {
      const b = r.data
      setEmpBalance(b)
      // Pre-select type based on balance direction
      if (b.balance > 0) setForm(f => ({ ...f, type: 'EMPLOYEE_RETURN', amount: Number(b.balance).toFixed(2) }))
      else if (b.balance < 0) setForm(f => ({ ...f, type: 'COMPANY_REIMBURSEMENT', amount: Math.abs(Number(b.balance)).toFixed(2) }))
      else setForm(f => ({ ...f, type: '', amount: '' }))
    }).catch(() => setEmpBalance(null))
    settlementApi.getByEmployee(Number(selectedEmpId)).then(r => setEmpSettlements(r.data || [])).catch(() => {})
  }, [selectedEmpId])

  // ── Derived values ────────────────────────────────────────────────────────
  const pendingCount = settlements.filter(s => s.status === 'PENDING').length
  const absBalance   = empBalance ? Math.abs(Number(empBalance.balance)) : 0
  const balanceDir   = empBalance
    ? Number(empBalance.balance) > 0 ? 'positive'
    : Number(empBalance.balance) < 0 ? 'negative'
    : 'zero'
    : null

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleAttach = async (file: File) => {
    setAttachUploading(true)
    try {
      const r = await settlementApi.uploadAttachment(file)
      setForm(f => ({ ...f, attachmentUrl: r.data.url, attachmentKey: r.data.key }))
      toast.success('Proof uploaded')
    } catch { toast.error('Upload failed') }
    finally { setAttachUploading(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmpId || !form.type || !form.paymentMode) return
    if (!form.amount || Number(form.amount) <= 0) { toast.error('Enter a valid amount'); return }
    if (Number(form.amount) > absBalance) { toast.error(`Amount cannot exceed outstanding balance (${sym}${absBalance.toFixed(2)})`); return }

    setSubmitting(true)
    try {
      await settlementApi.create({
        employeeId: Number(selectedEmpId),
        type: form.type,
        amount: Number(form.amount),
        paymentMode: form.paymentMode,
        transactionReference: form.transactionReference || undefined,
        settlementDate: form.settlementDate,
        notes: form.notes || undefined,
        attachmentUrl: form.attachmentUrl || undefined,
        attachmentKey: form.attachmentKey || undefined,
      })
      toast.success('Settlement created — awaiting approval')
      setForm({ type: '', amount: '', paymentMode: '', transactionReference: '', settlementDate: new Date().toISOString().slice(0, 10), notes: '', attachmentUrl: '', attachmentKey: '' })
      setSelectedEmpId('')
      setEmpBalance(null)
      setTab('history')
      loadAll()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create settlement')
    } finally { setSubmitting(false) }
  }

  const handleReview = async () => {
    if (!reviewId || !reviewAction) return
    try {
      if (reviewAction === 'approve') await settlementApi.approve(reviewId, reviewNote)
      else                           await settlementApi.reject(reviewId, reviewNote)
      toast.success(`Settlement ${reviewAction === 'approve' ? 'approved' : 'rejected'}`)
      setReviewId(null); setReviewNote(''); setReviewAction(null)
      loadAll()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed')
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settlements</h1>
        <button onClick={loadAll} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-600 transition">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {([
          { id: 'overview', label: 'Balance Overview' },
          { id: 'create',   label: 'New Settlement' },
          { id: 'history',  label: `History${pendingCount > 0 ? ` (${pendingCount} pending)` : ''}` },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${
              tab === t.id
                ? t.id === 'history' && pendingCount > 0
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ─────────────────────────────────────────────────── */}
      {tab === 'overview' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <p className="text-sm text-gray-500">All amounts in <span className="font-semibold text-gray-700">{companyCurrency}</span></p>
          </div>
          {loading ? <p className="text-gray-400 text-center py-10">Loading...</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-5 py-3 text-right">Advance Given</th>
                    <th className="px-5 py-3 text-right">Expenses</th>
                    <th className="px-5 py-3 text-right">Returned</th>
                    <th className="px-5 py-3 text-right">Reimbursed</th>
                    <th className="px-5 py-3 text-right">Balance</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {balances.map((b: any) => {
                    const bal = Number(b.balance)
                    return (
                      <tr key={b.employeeId} className="hover:bg-gray-50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-900">{b.employeeName}</p>
                          <p className="text-xs text-gray-400">{b.department || b.employeeEmail}</p>
                        </td>
                        <td className="px-5 py-3 text-right text-gray-700">{sym}{Number(b.advanceGiven).toFixed(2)}</td>
                        <td className="px-5 py-3 text-right text-gray-700">{sym}{Number(b.approvedExpenses).toFixed(2)}</td>
                        <td className="px-5 py-3 text-right text-green-600">{sym}{Number(b.returnedAmount).toFixed(2)}</td>
                        <td className="px-5 py-3 text-right text-blue-600">{sym}{Number(b.reimbursedAmount).toFixed(2)}</td>
                        <td className="px-5 py-3 text-right font-bold">
                          <span className={bal > 0 ? 'text-amber-600' : bal < 0 ? 'text-red-600' : 'text-green-600'}>
                            {bal > 0 ? `+${sym}${bal.toFixed(2)}` : bal < 0 ? `-${sym}${Math.abs(bal).toFixed(2)}` : `${sym}0.00`}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {bal === 0
                            ? <span className="text-xs text-green-600 font-semibold">✓ Settled</span>
                            : bal > 0
                            ? <span className="text-xs text-amber-600 font-medium">Employee owes</span>
                            : <span className="text-xs text-red-600 font-medium">Company owes</span>
                          }
                        </td>
                      </tr>
                    )
                  })}
                  {balances.length === 0 && (
                    <tr><td colSpan={7} className="text-center text-gray-400 py-10">No employee data</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── CREATE TAB ───────────────────────────────────────────────────── */}
      {tab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
            <h2 className="font-semibold text-gray-900">Settlement Details</h2>

            {/* Employee */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
              <select value={selectedEmpId} onChange={e => setSelectedEmpId(e.target.value ? Number(e.target.value) : '')}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select employee…</option>
                {balances.map((b: any) => (
                  <option key={b.employeeId} value={b.employeeId}>
                    {b.employeeName} — bal: {Number(b.balance) >= 0 ? '+' : ''}{sym}{Number(b.balance).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            {/* Settlement type — auto-set from balance but shown read-only */}
            {empBalance && (
              <div className={`rounded-xl p-4 border ${
                balanceDir === 'positive' ? 'bg-amber-50 border-amber-200' :
                balanceDir === 'negative' ? 'bg-red-50 border-red-200' :
                'bg-green-50 border-green-200'}`}>
                {balanceDir === 'zero' ? (
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle size={16} /> <span className="font-semibold">Fully Settled — no action needed</span>
                  </div>
                ) : balanceDir === 'positive' ? (
                  <>
                    <div className="flex items-center gap-2 text-amber-700 mb-2">
                      <ArrowDownCircle size={16} />
                      <span className="font-semibold">Employee owes company {sym}{Number(empBalance.balance).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-amber-600">Settlement type: <strong>Employee Return</strong></p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-red-700 mb-2">
                      <ArrowUpCircle size={16} />
                      <span className="font-semibold">Company owes employee {sym}{Math.abs(Number(empBalance.balance)).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-red-600">Settlement type: <strong>Company Reimbursement</strong></p>
                  </>
                )}
              </div>
            )}

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount ({companyCurrency}) * {absBalance > 0 && <span className="text-xs text-gray-400">max {sym}{absBalance.toFixed(2)}</span>}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-sm">{sym}</span>
                <input type="number" step="0.01" min="0.01" max={absBalance || undefined}
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg pl-9 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="0.00" required disabled={balanceDir === 'zero'} />
              </div>
            </div>

            {/* Payment mode */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode *</label>
              <select value={form.paymentMode} onChange={e => setForm(f => ({ ...f, paymentMode: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select mode…</option>
                {PAYMENT_MODES.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
              </select>
            </div>

            {/* Transaction reference */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Reference</label>
              <input value={form.transactionReference} onChange={e => setForm(f => ({ ...f, transactionReference: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="UTR / cheque no. / ref..." />
            </div>

            {/* Settlement date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Settlement Date *</label>
              <input type="date" value={form.settlementDate}
                onChange={e => setForm(f => ({ ...f, settlementDate: e.target.value }))}
                max={new Date().toISOString().slice(0, 10)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder="Additional details..." />
            </div>

            {/* Attachment / Proof */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Attachment / Proof</label>
              {form.attachmentUrl ? (
                <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
                  <span className="text-green-700 text-sm font-medium flex-1">Proof uploaded</span>
                  <button type="button" onClick={() => setForm(f => ({ ...f, attachmentUrl: '', attachmentKey: '' }))}
                    className="text-gray-400 hover:text-red-500"><X size={14} /></button>
                </div>
              ) : (
                <button type="button" onClick={() => attachRef.current?.click()}
                  disabled={attachUploading}
                  className="flex items-center gap-2 w-full border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition disabled:opacity-50">
                  <Upload size={15} /> {attachUploading ? 'Uploading...' : 'Upload payment proof / receipt'}
                </button>
              )}
              <input ref={attachRef} type="file" accept="image/*,application/pdf" className="hidden"
                onChange={e => e.target.files?.[0] && handleAttach(e.target.files[0])} />
            </div>

            <button type="submit" disabled={submitting || balanceDir === 'zero' || !selectedEmpId}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition disabled:opacity-50 flex items-center justify-center gap-2">
              <Plus size={16} /> {submitting ? 'Submitting...' : 'Create Settlement'}
            </button>
          </form>

          {/* Employee balance summary card */}
          <div className="space-y-4">
            {empBalance ? (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">
                  Balance Summary — {empBalance.employeeName}
                </h3>
                <div className="space-y-3">
                  {([
                    { label: 'Advance Given',     value: empBalance.advanceGiven,     color: 'text-blue-600' },
                    { label: 'Approved Expenses', value: empBalance.approvedExpenses,  color: 'text-red-500' },
                    { label: 'Returned Amount',   value: empBalance.returnedAmount,    color: 'text-green-600' },
                    { label: 'Reimbursed Amount', value: empBalance.reimbursedAmount,  color: 'text-purple-600' },
                  ] as any[]).map(row => (
                    <div key={row.label} className="flex justify-between items-center py-2 border-b border-gray-50">
                      <span className="text-sm text-gray-500">{row.label}</span>
                      <span className={`font-semibold text-sm ${row.color}`}>
                        {sym}{Number(row.value).toFixed(2)} {companyCurrency}
                      </span>
                    </div>
                  ))}

                  {/* Formula */}
                  <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-400 mt-1">
                    balance = advance − expenses − returned + reimbursed
                  </div>

                  <div className={`flex justify-between items-center py-3 px-4 rounded-xl mt-1 ${
                    balanceDir === 'positive' ? 'bg-amber-50' :
                    balanceDir === 'negative' ? 'bg-red-50' : 'bg-green-50'
                  }`}>
                    <span className={`font-bold text-sm ${
                      balanceDir === 'positive' ? 'text-amber-700' :
                      balanceDir === 'negative' ? 'text-red-700' : 'text-green-700'
                    }`}>
                      {balanceDir === 'zero' ? 'Fully Settled'
                        : balanceDir === 'positive' ? 'Employee owes company'
                        : 'Company owes employee'}
                    </span>
                    <span className={`font-bold text-lg ${
                      balanceDir === 'positive' ? 'text-amber-700' :
                      balanceDir === 'negative' ? 'text-red-700' : 'text-green-700'
                    }`}>
                      {sym}{Math.abs(Number(empBalance.balance)).toFixed(2)}
                    </span>
                  </div>

                  {Number(empBalance.pendingSettlementAmount) > 0 && (
                    <div className="flex items-center gap-2 text-xs text-yellow-600 bg-yellow-50 rounded-lg px-3 py-2">
                      <Clock size={13} />
                      {sym}{Number(empBalance.pendingSettlementAmount).toFixed(2)} settlement pending approval
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl border border-dashed border-gray-300 p-10 text-center text-gray-400">
                <ArrowDownCircle size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Select an employee to see balance summary</p>
              </div>
            )}

            {/* Recent settlements for this employee */}
            {empSettlements.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-700">Settlement History</h3>
                </div>
                <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                  {empSettlements.map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {s.type === 'EMPLOYEE_RETURN' ? 'Employee Return' : 'Company Reimbursement'}
                        </p>
                        <p className="text-xs text-gray-400">{s.settlementDate} · {s.paymentMode?.replace('_', ' ')}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm text-gray-900">{sym}{Number(s.amount).toFixed(2)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[s.status]}`}>{s.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── HISTORY TAB ──────────────────────────────────────────────────── */}
      {tab === 'history' && (
        <div className="space-y-3">
          {settlements.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
              <History size={36} className="mx-auto mb-3 opacity-30" />
              <p>No settlements yet</p>
            </div>
          ) : (
            settlements.map((s: any) => (
              <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-semibold text-gray-900">{s.employeeName}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status]}`}>{s.status}</span>
                    </div>
                    <p className="text-xs text-gray-400">{s.department || s.employeeEmail} · {s.settlementDate}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      {s.type === 'EMPLOYEE_RETURN'
                        ? <><ArrowDownCircle size={13} className="text-amber-500" /><span className="text-xs text-amber-600 font-medium">Employee Return</span></>
                        : <><ArrowUpCircle size={13} className="text-blue-500" /><span className="text-xs text-blue-600 font-medium">Company Reimbursement</span></>
                      }
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-xl font-bold text-gray-900">{sym}{Number(s.amount).toFixed(2)}</p>
                    <p className="text-xs text-gray-400">{s.currency} · {s.paymentMode?.replace('_', ' ')}</p>
                  </div>
                </div>

                {s.transactionReference && (
                  <p className="text-xs text-gray-500 mb-2">Ref: <span className="font-medium">{s.transactionReference}</span></p>
                )}
                {s.notes && <p className="text-sm text-gray-500 italic mb-2">"{s.notes}"</p>}
                {s.reviewNote && s.status !== 'PENDING' && (
                  <p className="text-xs text-gray-400 mb-2">Review note: {s.reviewNote}</p>
                )}

                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  {/* Approve / Reject for pending */}
                  {s.status === 'PENDING' && (
                    <>
                      <button onClick={() => { setReviewId(s.id); setReviewAction('approve'); setReviewNote('') }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs rounded-lg transition">
                        <CheckCircle size={13} /> Approve
                      </button>
                      <button onClick={() => { setReviewId(s.id); setReviewAction('reject'); setReviewNote('') }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs rounded-lg transition">
                        <XCircle size={13} /> Reject
                      </button>
                    </>
                  )}
                  {/* Print receipt */}
                  <button onClick={() => printReceipt(s, sym)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600 text-xs rounded-lg transition ml-auto">
                    <Printer size={13} /> Receipt
                  </button>
                  {/* Attachment with download */}
                  {s.attachmentUrl && (
                    <span className="flex items-center gap-1.5">
                      <a href={s.attachmentUrl} target="_blank" rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline">Proof</a>
                      {s.attachmentDownloadUrl && (
                        <button onClick={() => downloadFromUrl(s.attachmentDownloadUrl)}
                          className="flex items-center gap-0.5 text-xs text-gray-500 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5 transition">
                          <Download size={10} /> Save
                        </button>
                      )}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Review Modal ─────────────────────────────────────────────────── */}
      {reviewId && reviewAction && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              {reviewAction === 'approve'
                ? <CheckCircle className="text-green-500" size={22} />
                : <AlertTriangle className="text-red-500" size={22} />}
              <h2 className="font-bold text-gray-900">
                {reviewAction === 'approve' ? 'Approve Settlement' : 'Reject Settlement'}
              </h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              {reviewAction === 'approve'
                ? 'Approving will update the employee balance. This action cannot be undone.'
                : 'Rejecting will keep the employee balance unchanged.'}
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Review Note (optional)</label>
              <textarea rows={3} value={reviewNote} onChange={e => setReviewNote(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder="Add a note..." />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setReviewId(null); setReviewAction(null) }}
                className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button onClick={handleReview}
                className={`flex-1 py-2.5 text-white rounded-lg text-sm font-semibold transition ${
                  reviewAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-500 hover:bg-red-600'
                }`}>
                {reviewAction === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
