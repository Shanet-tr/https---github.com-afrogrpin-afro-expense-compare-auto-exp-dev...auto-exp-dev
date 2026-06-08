import React, { useEffect, useRef, useState } from 'react'
import { expenseApi, currencyApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Wallet, PlusCircle, X, Clock, CheckCircle, XCircle, ArrowRight, RefreshCw, Banknote, ExternalLink, Download, TrendingUp, TrendingDown, ChevronDown, ChevronRight, AlertCircle, ReceiptText, Landmark, CreditCard, Upload, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatAmount, loadRates, CURRENCY_SYMBOLS } from '../../services/currency'
import { downloadFromUrl } from '../../utils/download'

const REQUEST_STATUS: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  PENDING:  { label: 'Pending',  color: 'bg-yellow-100 text-yellow-800', icon: <Clock size={11} /> },
  APPROVED: { label: 'Approved', color: 'bg-green-100 text-green-800',   icon: <CheckCircle size={11} /> },
  REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-800',       icon: <XCircle size={11} /> },
}

export default function CashInHand() {
  const { user } = useAuth()
  const [tab, setTab]           = useState<'statement' | 'advances' | 'requests' | 'acknowledge'>('acknowledge')
  const [advances, setAdvances] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [pendingAck, setPendingAck] = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [reqLoading, setReqLoading] = useState(false)
  const [showRequest, setShowRequest] = useState(false)
  const [amount, setAmount]           = useState('')
  const [reason, setReason]           = useState('')
  const [submitting, setSubmitting]   = useState(false)
  const [liveRate, setLiveRate]       = useState<number | null>(null)
  const [rateLoading, setRateLoading] = useState(false)
  const empCurrency = user?.currency ?? 'INR'
  const empSym      = CURRENCY_SYMBOLS[empCurrency] ?? empCurrency
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate]     = useState('')
  const [companyCurrency, setCompanyCurrency] = useState<string>(user?.currency ?? 'INR')
  const [stmtFilter, setStmtFilter] = useState<string>('ALL')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Acknowledgement modal state
  const [ackModal, setAckModal] = useState<any | null>(null)
  const [ackNote, setAckNote]   = useState('')
  const [ackProof, setAckProof] = useState<{ url: string; key: string; name: string } | null>(null)
  const [ackUploading, setAckUploading] = useState(false)
  const [ackSubmitting, setAckSubmitting] = useState(false)
  const ackFileRef = useRef<HTMLInputElement>(null)

  const fetchPendingAck = () => {
    expenseApi.getPendingAck()
      .then(r => setPendingAck(r.data))
      .catch(() => {})
  }

  const fetchHistory = (from?: string, to?: string) => {
    setLoading(true)
    const params: any = {}
    if (from) params.from = from
    if (to) params.to = to
    expenseApi.getAdvances(params)
      .then(r => setAdvances(r.data))
      .catch(() => toast.error('Failed to load history'))
      .finally(() => setLoading(false))
  }

  const fetchRequests = () => {
    setReqLoading(true)
    expenseApi.getMyAdvanceRequests()
      .then(r => setRequests(r.data))
      .catch(() => {})
      .finally(() => setReqLoading(false))
  }

  const fetchRate = (empCur: string, compCur: string) => {
    if (empCur === compCur) { setLiveRate(1); return }
    setRateLoading(true)
    currencyApi.getRate(empCur, compCur)
      .then(r => setLiveRate(Number(r.data.rate)))
      .catch(() => setLiveRate(null))
      .finally(() => setRateLoading(false))
  }

  const handleAckFileUpload = async (file: File) => {
    setAckUploading(true)
    try {
      const r = await expenseApi.uploadAckProof(file)
      setAckProof({ url: r.data.url, key: r.data.key, name: file.name })
    } catch {
      toast.error('File upload failed')
    } finally {
      setAckUploading(false)
    }
  }

  const handleAckSubmit = async () => {
    if (!ackModal) return
    if (!ackProof) return toast.error('Please upload proof of receipt')
    setAckSubmitting(true)
    try {
      await expenseApi.submitAcknowledgement(ackModal.id, {
        ackProofUrl: ackProof.url,
        ackProofKey: ackProof.key,
        ackNote: ackNote.trim(),
      })
      toast.success('Acknowledgement submitted! Admin will review and credit your cash in hand.')
      setAckModal(null)
      setAckNote('')
      setAckProof(null)
      fetchPendingAck()
      fetchHistory()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Submission failed')
    } finally {
      setAckSubmitting(false)
    }
  }

  useEffect(() => {
    fetchHistory()
    fetchRequests()
    fetchPendingAck()
    Promise.all([
      currencyApi.getCompanyCurrency(),
      loadRates(),
    ]).then(([ccRes]) => {
      const comp = ccRes.data.currency ?? 'INR'
      setCompanyCurrency(comp)
      fetchRate(empCurrency, comp)
    }).catch(() => {})
  }, [])

  const handleFilter = () => fetchHistory(fromDate || undefined, toDate || undefined)
  const handleClear = () => { setFromDate(''); setToDate(''); fetchHistory() }

  const handleRequest = async () => {
    if (!amount || Number(amount) <= 0) return toast.error('Enter a valid amount')
    if (!reason.trim()) return toast.error('Please enter a reason')
    setSubmitting(true)
    try {
      await expenseApi.requestAdvance({ amount: Number(amount), reason: reason.trim() })
      toast.success('Advance request submitted!')
      setShowRequest(false)
      setAmount('')
      setReason('')
      fetchRequests()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Request failed')
    } finally {
      setSubmitting(false)
    }
  }

  const bal = user?.advanceBalance ?? 0
  const currency = companyCurrency
  const isNegative = bal < 0

  // Build rows oldest-first to compute running balance (only balance-affecting rows), then reverse
  const sortedOldFirst = [...advances].reverse()
  let runningBalance = 0
  const rows = sortedOldFirst.map(adv => {
    const isBalanceAffecting = adv.source !== 'EXPENSE' || adv.status === 'APPROVED'
    const isCredit = adv.type === 'CREDIT' || adv.type === 'SETTLEMENT'
    const amt = Number(adv.amount)
    let credit: number | null = null
    let debit: number | null = null
    if (isBalanceAffecting) {
      if (isCredit) { runningBalance += amt; credit = amt }
      else { runningBalance -= amt; debit = amt }
    }
    return { ...adv, credit, debit, runningBalance: isBalanceAffecting ? runningBalance : null }
  }).reverse()

  // Summary stats
  const totalAdvance   = advances.filter(a => a.source === 'ADVANCE' && a.type === 'CREDIT').reduce((s, a) => s + Number(a.amount), 0)
  const approvedExp    = advances.filter(a => a.source === 'EXPENSE' && a.status === 'APPROVED').reduce((s, a) => s + Number(a.amount), 0)
  const pendingExp     = advances.filter(a => a.source === 'EXPENSE' && a.status === 'PENDING').reduce((s, a) => s + Number(a.amount), 0)
  const rejectedExp    = advances.filter(a => a.source === 'EXPENSE' && a.status === 'REJECTED').reduce((s, a) => s + Number(a.amount), 0)

  const STMT_FILTERS = ['ALL', 'APPROVED', 'PENDING', 'REJECTED', 'ADVANCE', 'SETTLEMENT'] as const
  const filteredRows = rows.filter(row => {
    if (stmtFilter === 'ALL') return true
    if (stmtFilter === 'ADVANCE') return row.source === 'ADVANCE' && row.type !== 'SETTLEMENT'
    if (stmtFilter === 'SETTLEMENT') return row.type === 'SETTLEMENT' || row.source === 'SETTLEMENT'
    if (stmtFilter === 'APPROVED') return row.source === 'EXPENSE' && row.status === 'APPROVED'
    if (stmtFilter === 'PENDING') return row.source === 'EXPENSE' && row.status === 'PENDING'
    if (stmtFilter === 'REJECTED') return row.source === 'EXPENSE' && row.status === 'REJECTED'
    return true
  })

  const toggleRow = (id: string) => setExpandedRows(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Cash in Hand</h1>
        <button
          onClick={() => setShowRequest(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition"
        >
          <PlusCircle size={16} /> Request Advance
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={() => setTab('acknowledge')}
          className={`relative px-4 py-2 rounded-lg text-sm font-medium transition border ${
            tab === 'acknowledge' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-gray-600 border-gray-200 hover:border-amber-400'
          }`}>
          Acknowledge Receipt
          {pendingAck.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
              {pendingAck.length}
            </span>
          )}
        </button>
        {[
          { key: 'advances',  label: 'Advances Received' },
          { key: 'statement', label: 'Account Statement' },
          { key: 'requests',  label: `My Requests${requests.length ? ` (${requests.length})` : ''}` },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${
              tab === t.key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Acknowledge Receipt tab ──────────────────── */}
      {tab === 'acknowledge' && (
        <div className="space-y-4">

          {/* Info banner */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex gap-3">
            <ShieldCheck size={20} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">How acknowledgement works</p>
              <p className="text-xs text-amber-700 mt-0.5">
                When admin sends you an advance, you must upload proof of receipt (photo, signed slip, or screenshot).
                Admin reviews and approves — only then is the amount credited to your cash in hand balance.
              </p>
            </div>
          </div>

          {/* Pending / Rejected advances */}
          {pendingAck.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
              <ShieldCheck size={36} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">No advances pending acknowledgement</p>
              <p className="text-xs mt-1">When admin disburses an advance, it will appear here for you to acknowledge.</p>
            </div>
          ) : pendingAck.map((adv: any) => {
            const compCur  = adv.companyCurrency ?? companyCurrency
            const cSym     = CURRENCY_SYMBOLS[compCur] ?? compCur
            const empCur   = adv.employeeCurrency
            const empAmt   = adv.employeeAmount
            const isSame   = !empCur || empCur === compCur
            const eSym     = empCur ? (CURRENCY_SYMBOLS[empCur] ?? empCur) : cSym
            const isRejected = adv.acknowledgementStatus === 'REJECTED'
            const isActive = ackModal?.id === adv.id

            return (
              <div key={adv.id} className={`bg-white rounded-xl border-2 overflow-hidden ${isRejected ? 'border-red-300' : 'border-amber-400'}`}>

                {/* Card header */}
                <div className={`px-5 py-3 flex items-center gap-2 ${isRejected ? 'bg-red-50 border-b border-red-200' : 'bg-amber-50 border-b border-amber-200'}`}>
                  {isRejected
                    ? <XCircle size={15} className="text-red-500 shrink-0" />
                    : <AlertCircle size={15} className="text-amber-500 shrink-0" />}
                  <span className={`text-sm font-semibold ${isRejected ? 'text-red-700' : 'text-amber-700'}`}>
                    {isRejected ? 'Proof Rejected — Please Re-submit' : 'Acknowledgement Required'}
                  </span>
                </div>

                {/* Advance details */}
                <div className="px-5 py-4 flex items-start justify-between gap-4 flex-wrap border-b border-gray-100">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{cSym}{Number(adv.amount).toFixed(2)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{compCur} · disbursed {adv.createdAt?.slice(0, 10)}</p>
                    {!isSame && empAmt && (
                      <p className="text-xs text-blue-700 mt-1">You receive: {eSym}{Number(empAmt).toFixed(2)} {empCur}</p>
                    )}
                    {adv.paymentMode && <p className="text-xs text-gray-500 mt-0.5">Mode: {adv.paymentMode.replace(/_/g, ' ')}</p>}
                    {adv.note && <p className="text-xs text-gray-500 mt-0.5">Note: {adv.note}</p>}
                    {isRejected && adv.ackRejectionReason && (
                      <p className="text-xs text-red-600 mt-2 font-medium">Rejection reason: "{adv.ackRejectionReason}"</p>
                    )}
                  </div>
                  <button
                    onClick={() => setAckModal(isActive ? null : adv)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition shrink-0 ${
                      isActive
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : isRejected
                          ? 'bg-red-500 hover:bg-red-600 text-white'
                          : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                  >
                    <ShieldCheck size={14} />
                    {isActive ? 'Cancel' : isRejected ? 'Re-submit Proof' : 'Submit Acknowledgement'}
                  </button>
                </div>

                {/* Inline acknowledgement form */}
                {isActive && (
                  <div className="px-5 py-5 bg-gray-50 space-y-4">
                    <p className="text-sm text-gray-700 font-medium">Upload proof that you have received this advance:</p>

                    {/* File upload */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Proof of Receipt *</label>
                      <input
                        type="file"
                        ref={ackFileRef}
                        className="hidden"
                        accept="image/*,application/pdf"
                        onChange={e => { const f = e.target.files?.[0]; if (f) handleAckFileUpload(f) }}
                      />
                      {ackProof ? (
                        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <CheckCircle size={15} className="text-green-600 shrink-0" />
                          <span className="text-sm text-green-800 flex-1 truncate">{ackProof.name}</span>
                          <button onClick={() => { setAckProof(null); if (ackFileRef.current) ackFileRef.current.value = '' }}
                            className="text-gray-400 hover:text-red-500">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => ackFileRef.current?.click()}
                          disabled={ackUploading}
                          className="w-full flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-amber-300 rounded-xl text-sm text-amber-600 hover:border-amber-500 hover:bg-amber-50 transition disabled:opacity-60"
                        >
                          <Upload size={24} className="opacity-60" />
                          {ackUploading ? 'Uploading...' : 'Click to upload proof (photo, PDF, screenshot)'}
                          <span className="text-xs text-gray-400">Supported: JPG, PNG, PDF</span>
                        </button>
                      )}
                    </div>

                    {/* Note */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Note (optional)</label>
                      <textarea
                        value={ackNote}
                        onChange={e => setAckNote(e.target.value)}
                        rows={2}
                        placeholder="Any remarks about the receipt..."
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-amber-400 outline-none resize-none text-sm"
                      />
                    </div>

                    <button
                      onClick={handleAckSubmit}
                      disabled={ackSubmitting || ackUploading || !ackProof}
                      className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-bold transition disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      <ShieldCheck size={16} />
                      {ackSubmitting ? 'Submitting...' : 'Submit Acknowledgement to Admin'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {/* Also show SUBMITTED ones (awaiting admin review) */}
          {(() => {
            const submitted = advances.filter(a => a.source === 'ADVANCE' && a.type === 'CREDIT' && a.acknowledgementStatus === 'SUBMITTED')
            if (!submitted.length) return null
            return (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">Awaiting Admin Review</p>
                {submitted.map((adv: any) => {
                  const compCur = adv.companyCurrency ?? companyCurrency
                  const cSym    = CURRENCY_SYMBOLS[compCur] ?? compCur
                  return (
                    <div key={adv.id} className="bg-white rounded-xl border border-blue-200 px-5 py-4 flex items-center gap-4">
                      <Clock size={18} className="text-blue-500 shrink-0" />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{cSym}{Number(adv.amount).toFixed(2)} {compCur}</p>
                        <p className="text-xs text-blue-600 mt-0.5">Proof submitted — waiting for admin approval</p>
                      </div>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-semibold">Under Review</span>
                    </div>
                  )
                })}
              </div>
            )
          })()}
        </div>
      )}

      {/* ── My Requests tab ─────────────────────────── */}
      {tab === 'requests' && (
        <div className="space-y-3">
          {reqLoading ? (
            <p className="text-center text-gray-400 py-10">Loading...</p>
          ) : requests.length === 0 ? (
            <div className="text-center py-12 text-gray-400 bg-white rounded-xl border border-gray-200">
              <Clock size={36} className="mx-auto mb-3 opacity-30" />
              <p>No advance requests yet</p>
            </div>
          ) : requests.map((req: any) => {
            const st = REQUEST_STATUS[req.status] ?? REQUEST_STATUS.PENDING
            return (
              <div key={req.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900">
                        {CURRENCY_SYMBOLS[req.requestedCurrency ?? empCurrency] ?? (req.requestedCurrency ?? empCurrency)}
                        {Number(req.amount).toFixed(2)} {req.requestedCurrency ?? empCurrency}
                      </p>
                      {req.convertedAmount && req.companyCurrency && req.companyCurrency !== (req.requestedCurrency ?? empCurrency) && (
                        <span className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          <ArrowRight size={10} />
                          {CURRENCY_SYMBOLS[req.companyCurrency] ?? req.companyCurrency}{Number(req.convertedAmount).toFixed(2)} {req.companyCurrency}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">{req.reason}</p>
                    {req.exchangeRate && req.companyCurrency && req.companyCurrency !== (req.requestedCurrency ?? empCurrency) && (
                      <p className="text-xs text-gray-400 mt-0.5">Rate: 1 {req.requestedCurrency} = {Number(req.exchangeRate).toFixed(4)} {req.companyCurrency}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">{req.createdAt?.slice(0, 10)}</p>
                    {req.comment && (
                      <p className="text-xs text-gray-500 mt-1 italic">Admin note: "{req.comment}"</p>
                    )}
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-semibold ${st.color}`}>
                    {st.icon} {st.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Advances Received tab ───────────────────── */}
      {tab === 'advances' && (() => {
        const creditRows = advances.filter(a => a.source === 'ADVANCE' && a.type === 'CREDIT')
        const totalComp  = creditRows.reduce((s, a) => s + Number(a.amount ?? 0), 0)
        const compSym    = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

        return (
          <div className="space-y-4">

            {/* Pending Acknowledgement alerts */}
            {pendingAck.length > 0 && (
              <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-3 bg-amber-400 text-white">
                  <AlertCircle size={16} />
                  <span className="font-bold text-sm">Action Required — Acknowledge Receipt ({pendingAck.length})</span>
                </div>
                <div className="divide-y divide-amber-200">
                  {pendingAck.map((adv: any) => {
                    const isRejected = adv.acknowledgementStatus === 'REJECTED'
                    const compCur  = adv.companyCurrency ?? companyCurrency
                    const cSym     = CURRENCY_SYMBOLS[compCur] ?? compCur
                    const empCur   = adv.employeeCurrency
                    const empAmt   = adv.employeeAmount
                    const isSame   = !empCur || empCur === compCur
                    const eSym     = empCur ? (CURRENCY_SYMBOLS[empCur] ?? empCur) : cSym
                    return (
                      <div key={adv.id} className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-gray-900">{cSym}{Number(adv.amount).toFixed(2)} {compCur}</p>
                            {!isSame && empAmt && (
                              <span className="text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                                You receive: {eSym}{Number(empAmt).toFixed(2)} {empCur}
                              </span>
                            )}
                            {isRejected && (
                              <span className="text-xs text-red-700 bg-red-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <XCircle size={10} /> Rejected — re-submit
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{adv.createdAt?.slice(0, 10)}{adv.paymentMode ? ` · ${adv.paymentMode.replace(/_/g,' ')}` : ''}{adv.note ? ` · ${adv.note}` : ''}</p>
                          {isRejected && adv.ackRejectionReason && (
                            <p className="text-xs text-red-600 mt-1 italic">Rejection reason: "{adv.ackRejectionReason}"</p>
                          )}
                        </div>
                        <button
                          onClick={() => { setAckModal(adv); setAckNote(''); setAckProof(null) }}
                          className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-semibold transition shrink-0"
                        >
                          <ShieldCheck size={14} /> {isRejected ? 'Re-submit Acknowledgement' : 'Acknowledge Receipt'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Summary card */}
            <div className="rounded-2xl p-5 text-white bg-gradient-to-r from-green-600 to-emerald-600 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Banknote size={22} />
                <div>
                  <p className="text-sm opacity-80">Total Advances Received</p>
                  <p className="text-3xl font-bold tracking-tight">{compSym}{totalComp.toFixed(2)}</p>
                  <p className="text-xs opacity-70 mt-0.5">{companyCurrency} · {creditRows.length} payment{creditRows.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
            </div>

            {/* Advance cards */}
            {loading ? (
              <p className="text-center text-gray-400 py-10">Loading...</p>
            ) : creditRows.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
                <Banknote size={36} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium">No advances received yet</p>
                <p className="text-xs mt-1">Advances given by admin will appear here.</p>
              </div>
            ) : creditRows.map((adv: any) => {
              const empCur   = adv.employeeCurrency
              const empAmt   = adv.employeeAmount
              const rate     = adv.exchangeRate
              const compCur  = adv.companyCurrency ?? companyCurrency
              const isSame   = !empCur || empCur === compCur
              const cSym     = CURRENCY_SYMBOLS[compCur] ?? compCur
              const eSym     = empCur ? (CURRENCY_SYMBOLS[empCur] ?? empCur) : cSym

              const ackStatus = adv.acknowledgementStatus
              const needsAck  = ackStatus === 'PENDING_ACK' || ackStatus === 'REJECTED'
              const ackApproved = ackStatus === 'APPROVED'
              const ackSubmitted = ackStatus === 'SUBMITTED'

              return (
                <div key={adv.id} className={`bg-white rounded-xl overflow-hidden border-2 ${needsAck ? 'border-amber-400' : ackApproved ? 'border-green-200' : ackSubmitted ? 'border-blue-200' : 'border-gray-200'}`}>

                  {/* Acknowledgement status bar */}
                  {ackStatus && (
                    <div className={`px-5 py-2.5 flex items-center justify-between gap-3 ${
                      needsAck ? 'bg-amber-50 border-b border-amber-200' :
                      ackApproved ? 'bg-green-50 border-b border-green-100' :
                      ackSubmitted ? 'bg-blue-50 border-b border-blue-100' : ''
                    }`}>
                      <div className="flex items-center gap-2">
                        {needsAck && <AlertCircle size={14} className="text-amber-500 shrink-0" />}
                        {ackApproved && <CheckCircle size={14} className="text-green-600 shrink-0" />}
                        {ackSubmitted && <Clock size={14} className="text-blue-500 shrink-0" />}
                        <span className={`text-xs font-semibold ${needsAck ? 'text-amber-700' : ackApproved ? 'text-green-700' : 'text-blue-700'}`}>
                          {ackStatus === 'PENDING_ACK' && 'Action Required: Acknowledge receipt to credit your balance'}
                          {ackStatus === 'REJECTED' && `Acknowledgement Rejected — re-submit${adv.ackRejectionReason ? `: "${adv.ackRejectionReason}"` : ''}`}
                          {ackStatus === 'SUBMITTED' && 'Proof submitted — waiting for admin approval'}
                          {ackStatus === 'APPROVED' && 'Acknowledged & credited to your cash in hand'}
                        </span>
                      </div>
                      {needsAck && (
                        <button
                          onClick={() => { setAckModal(adv); setAckNote(''); setAckProof(null) }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold transition shrink-0"
                        >
                          <ShieldCheck size={12} />
                          {ackStatus === 'REJECTED' ? 'Re-submit Proof' : 'Acknowledge Receipt'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Header row */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                    <div>
                      <p className="font-semibold text-gray-900">Advance Received</p>
                      <p className="text-xs text-gray-400 mt-0.5">{adv.createdAt?.slice(0, 10)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-green-600">+{cSym}{Number(adv.amount).toFixed(2)}</p>
                      <p className="text-xs text-gray-400">{compCur} (company)</p>
                    </div>
                  </div>

                  {/* Currency conversion block */}
                  {!isSame && empAmt && (
                    <div className="px-5 py-3 bg-blue-50 border-b border-blue-100 flex items-center gap-3">
                      <div className="flex-1">
                        <p className="text-[10px] font-bold uppercase text-blue-400 mb-0.5">You Receive ({empCur})</p>
                        <p className="font-bold text-blue-700 text-lg">{eSym}{Number(empAmt).toFixed(2)}</p>
                      </div>
                      <ArrowRight size={16} className="text-blue-300 shrink-0" />
                      <div className="flex-1 text-right">
                        <p className="text-[10px] font-bold uppercase text-gray-400 mb-0.5">Company Paid ({compCur})</p>
                        <p className="font-bold text-gray-700 text-lg">{cSym}{Number(adv.amount).toFixed(2)}</p>
                      </div>
                    </div>
                  )}

                  {/* Details grid */}
                  <div className="px-5 py-3 grid grid-cols-2 gap-x-6 gap-y-2">
                    {rate && !isSame && (
                      <div className="col-span-2">
                        <p className="text-[10px] font-bold uppercase text-gray-400">Exchange Rate</p>
                        <p className="text-sm text-gray-700">1 {compCur} = {Number(rate).toFixed(4)} {empCur}</p>
                      </div>
                    )}
                    {adv.paymentMode && (
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Payment Mode</p>
                        <p className="text-sm text-gray-700">{adv.paymentMode.replace(/_/g, ' ')}</p>
                      </div>
                    )}
                    {adv.referenceNumber && (
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Reference</p>
                        <p className="text-sm font-mono text-gray-700">{adv.referenceNumber}</p>
                      </div>
                    )}
                    {adv.note && (
                      <div className="col-span-2">
                        <p className="text-[10px] font-bold uppercase text-gray-400">Note</p>
                        <p className="text-sm text-gray-600">{adv.note}</p>
                      </div>
                    )}
                  </div>

                  {/* Proof links with download */}
                  {(adv.attachmentUrl || adv.receivedProofUrl) && (
                    <div className="px-5 py-2.5 border-t border-gray-100 flex flex-wrap gap-3">
                      {adv.attachmentUrl && (
                        <div className="flex items-center gap-2">
                          <a href={adv.attachmentUrl} target="_blank" rel="noreferrer"
                            className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                            <ExternalLink size={11} /> Payment Proof
                          </a>
                          <button onClick={() => downloadFromUrl(adv.attachmentUrl, `payment-proof-${adv.id}`)}
                            className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 transition border border-gray-200 rounded px-1.5 py-0.5">
                            <Download size={10} /> Save
                          </button>
                        </div>
                      )}
                      {adv.receivedProofUrl && (
                        <div className="flex items-center gap-2">
                          <a href={adv.receivedProofUrl} target="_blank" rel="noreferrer"
                            className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                            <ExternalLink size={11} /> Received Acknowledgment
                          </a>
                          <button onClick={() => downloadFromUrl(adv.receivedProofUrl, `received-proof-${adv.id}`)}
                            className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 transition border border-gray-200 rounded px-1.5 py-0.5">
                            <Download size={10} /> Save
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      })()}

      {/* ── Statement tab ────────────────────────────── */}
      {tab === 'statement' && <>

        {/* ── Summary Cards ─────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 mb-6">
          {/* Total Advance */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                <Banknote size={15} className="text-green-600" />
              </div>
              <p className="text-xs font-medium text-gray-500">Total Advance</p>
            </div>
            <p className="text-lg font-bold text-gray-900">{formatAmount(totalAdvance, currency)}</p>
          </div>

          {/* Approved Expenses */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                <CheckCircle size={15} className="text-blue-600" />
              </div>
              <p className="text-xs font-medium text-gray-500">Approved Exp.</p>
            </div>
            <p className="text-lg font-bold text-gray-900">{formatAmount(approvedExp, currency)}</p>
          </div>

          {/* Pending Expenses */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock size={15} className="text-yellow-600" />
              </div>
              <p className="text-xs font-medium text-gray-500">Pending Exp.</p>
            </div>
            <p className="text-lg font-bold text-gray-900">{formatAmount(pendingExp, currency)}</p>
          </div>

          {/* Rejected Expenses */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                <XCircle size={15} className="text-red-500" />
              </div>
              <p className="text-xs font-medium text-gray-500">Rejected Exp.</p>
            </div>
            <p className="text-lg font-bold text-gray-900">{formatAmount(rejectedExp, currency)}</p>
          </div>

          {/* Current Balance */}
          <div className={`rounded-xl border p-4 col-span-2 md:col-span-1 ${bal > 0 ? 'bg-orange-50 border-orange-200' : bal < 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${bal > 0 ? 'bg-orange-100' : bal < 0 ? 'bg-green-100' : 'bg-gray-100'}`}>
                <Wallet size={15} className={bal > 0 ? 'text-orange-600' : bal < 0 ? 'text-green-600' : 'text-gray-500'} />
              </div>
              <p className="text-xs font-medium text-gray-500">Current Balance</p>
            </div>
            <p className={`text-lg font-bold ${bal > 0 ? 'text-orange-700' : bal < 0 ? 'text-green-700' : 'text-gray-700'}`}>
              {formatAmount(Math.abs(bal), currency)}
            </p>
            <p className={`text-[10px] font-semibold mt-0.5 ${bal > 0 ? 'text-orange-500' : bal < 0 ? 'text-green-600' : 'text-gray-400'}`}>
              {bal > 0 ? '↑ Employee Owes Company' : bal < 0 ? '↓ Company Owes Employee' : 'Settled'}
            </p>
          </div>
        </div>

        {/* ── Statement Table ────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">

          {/* Header row: title + date filters */}
          <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-gray-900">Account Statement</h2>
              <p className="text-xs text-gray-400 mt-0.5">{filteredRows.length} transaction{filteredRows.length !== 1 ? 's' : ''}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              <span className="text-gray-400 text-sm">–</span>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              <button onClick={handleFilter} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition">Filter</button>
              {(fromDate || toDate) && (
                <button onClick={handleClear} className="px-3 py-1.5 border border-gray-200 text-gray-500 text-sm rounded-lg hover:bg-gray-50 transition">Clear</button>
              )}
            </div>
          </div>

          {/* Filter chips */}
          <div className="px-5 py-3 border-b border-gray-100 flex gap-2 flex-wrap">
            {STMT_FILTERS.map(f => (
              <button key={f} onClick={() => setStmtFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  stmtFilter === f
                    ? f === 'APPROVED' ? 'bg-green-600 text-white'
                    : f === 'PENDING'  ? 'bg-yellow-500 text-white'
                    : f === 'REJECTED' ? 'bg-red-500 text-white'
                    : f === 'ADVANCE'  ? 'bg-emerald-600 text-white'
                    : f === 'SETTLEMENT' ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}>
                {f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide border-b border-gray-100">
                  <th className="px-4 py-3 text-left font-medium w-6"></th>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Transaction Type</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-green-700">Credit</th>
                  <th className="px-4 py-3 text-right font-medium text-red-600">Debit</th>
                  <th className="px-4 py-3 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center text-gray-400 py-12">Loading...</td></tr>
                ) : filteredRows.length === 0 ? (
                  <tr><td colSpan={7} className="text-center text-gray-400 py-12">No transactions found</td></tr>
                ) : filteredRows.map((row: any) => {
                  const expanded = expandedRows.has(row.id)
                  const balNeg = (row.runningBalance ?? 0) < 0
                  const { label: typeLabel, icon: typeIcon, rowBg } = txTypeInfo(row)
                  const statusBadge = txStatusBadge(row)
                  return (
                    <React.Fragment key={row.id}>
                      <tr
                        className={`border-b border-gray-50 cursor-pointer transition ${rowBg} hover:brightness-95`}
                        onClick={() => toggleRow(row.id)}
                      >
                        {/* Expand toggle */}
                        <td className="pl-4 pr-1 py-3.5 text-gray-400">
                          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </td>
                        {/* Date */}
                        <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap text-xs">
                          {(row.expenseDate ?? row.createdAt)?.slice(0, 10)}
                        </td>
                        {/* Transaction Type */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400">{typeIcon}</span>
                            <div>
                              <p className="font-medium text-gray-800 leading-tight">{typeLabel}</p>
                              {row.note && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px]">{row.note}</p>}
                            </div>
                          </div>
                        </td>
                        {/* Status */}
                        <td className="px-4 py-3.5">{statusBadge}</td>
                        {/* Credit */}
                        <td className="px-4 py-3.5 text-right font-semibold text-green-600 whitespace-nowrap">
                          {row.credit != null ? `+${formatAmount(row.credit, currency)}` : <span className="text-gray-300">—</span>}
                        </td>
                        {/* Debit */}
                        <td className="px-4 py-3.5 text-right font-semibold text-red-500 whitespace-nowrap">
                          {row.debit != null ? `−${formatAmount(row.debit, currency)}` : <span className="text-gray-300">—</span>}
                        </td>
                        {/* Balance */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {row.runningBalance != null
                            ? <span className={`font-bold text-sm ${balNeg ? 'text-red-600' : 'text-gray-900'}`}>
                                {balNeg ? `−${formatAmount(Math.abs(row.runningBalance), currency)}` : formatAmount(row.runningBalance, currency)}
                              </span>
                            : <span className="text-gray-300 text-xs">—</span>
                          }
                        </td>
                      </tr>

                      {/* Expanded detail row */}
                      {expanded && (
                        <tr className="border-b border-gray-100">
                          <td colSpan={7} className="px-8 pb-4 pt-1">
                            <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                              {row.source === 'EXPENSE' && <>
                                {row.category && <DetailField label="Category" value={row.category.replace(/_/g, ' ')} />}
                                {row.adminComment && <DetailField label="Admin Comment" value={`"${row.adminComment}"`} />}
                                <DetailField label="Submitted" value={row.createdAt?.slice(0, 10)} />
                              </>}
                              {(row.source === 'ADVANCE' || row.source === 'SETTLEMENT') && <>
                                {row.paymentMode   && <DetailField label="Payment Mode"   value={row.paymentMode.replace(/_/g, ' ')} />}
                                {row.referenceNumber && <DetailField label="Reference"     value={row.referenceNumber} />}
                                {row.employeeCurrency && row.employeeCurrency !== currency && (
                                  <DetailField label="You Received" value={`${CURRENCY_SYMBOLS[row.employeeCurrency] ?? row.employeeCurrency}${Number(row.employeeAmount).toFixed(2)} ${row.employeeCurrency}`} />
                                )}
                                {row.exchangeRate && <DetailField label="Exchange Rate" value={`1 ${currency} = ${Number(row.exchangeRate).toFixed(4)} ${row.employeeCurrency ?? ''}`} />}
                                {row.note && <DetailField label="Note" value={row.note} />}
                              </>}
                              {(row.attachmentUrl || row.receivedProofUrl) && (
                                <div className="col-span-2 sm:col-span-3 flex flex-wrap gap-3 pt-1">
                                  {row.attachmentUrl && (
                                    <span className="flex items-center gap-1.5">
                                      <a href={row.attachmentUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline"><ExternalLink size={11} /> Payment Proof</a>
                                      <button onClick={e => { e.stopPropagation(); downloadFromUrl(row.attachmentUrl) }} className="flex items-center gap-0.5 text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5"><Download size={9} /> Save</button>
                                    </span>
                                  )}
                                  {row.receivedProofUrl && (
                                    <span className="flex items-center gap-1.5">
                                      <a href={row.receivedProofUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline"><ExternalLink size={11} /> Received Proof</a>
                                      <button onClick={e => { e.stopPropagation(); downloadFromUrl(row.receivedProofUrl) }} className="flex items-center gap-0.5 text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1.5 py-0.5"><Download size={9} /> Save</button>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
              {!loading && filteredRows.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-50 border-t-2 border-gray-200">
                    <td colSpan={4} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Totals</td>
                    <td className="px-4 py-3 text-right font-bold text-green-700">
                      +{formatAmount(filteredRows.reduce((s: number, r: any) => s + (r.credit ?? 0), 0), currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">
                      −{formatAmount(filteredRows.reduce((s: number, r: any) => s + (r.debit ?? 0), 0), currency)}
                    </td>
                    <td className={`px-4 py-3 text-right font-bold ${bal > 0 ? 'text-orange-600' : bal < 0 ? 'text-green-700' : 'text-gray-700'}`}>
                      {bal > 0 ? `↑ ${formatAmount(bal, currency)}` : bal < 0 ? `↓ ${formatAmount(Math.abs(bal), currency)}` : formatAmount(0, currency)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

      </>}

      {/* Request Advance Modal */}
      {showRequest && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Request Advance</h2>
              <button onClick={() => setShowRequest(false)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">

              {/* Amount in employee currency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount ({empCurrency}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-sm">{empSym}</span>
                  <input
                    type="number" step="0.01" value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full border border-gray-300 rounded-lg pl-9 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Live conversion display */}
              {empCurrency !== companyCurrency && (
                <div className={`rounded-xl border overflow-hidden ${liveRate ? 'border-blue-200' : 'border-gray-200'}`}>
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Currency Conversion</span>
                    <button type="button" onClick={() => fetchRate(empCurrency, companyCurrency)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition">
                      <RefreshCw size={11} className={rateLoading ? 'animate-spin' : ''} /> Refresh Rate
                    </button>
                  </div>
                  <div className="px-4 py-3 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-gray-400 mb-0.5">Your Request</p>
                      <p className="font-bold text-gray-800">{empSym}{Number(amount || 0).toFixed(2)}</p>
                      <p className="text-xs text-gray-400">{empCurrency}</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg px-3 py-2">
                      <p className="text-[10px] font-bold uppercase text-blue-400 mb-0.5">Admin Sees ({companyCurrency})</p>
                      <p className="font-bold text-blue-700">
                        {liveRate
                          ? `${CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency}${(Number(amount || 0) * liveRate).toFixed(2)}`
                          : '—'}
                      </p>
                      <p className="text-xs text-blue-400">
                        {liveRate ? `1 ${empCurrency} = ${liveRate.toFixed(4)} ${companyCurrency}` : 'Loading rate…'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  rows={3}
                  placeholder="Why do you need this advance?"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowRequest(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={handleRequest} disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60">
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function txTypeInfo(row: any): { label: string; icon: React.ReactNode; rowBg: string } {
  if (row.source === 'EXPENSE') {
    const status = row.status
    return {
      label: 'Expense',
      icon: <ReceiptText size={14} />,
      rowBg: status === 'PENDING' ? 'bg-yellow-50/40' : status === 'REJECTED' ? 'bg-red-50/40' : 'bg-white',
    }
  }
  if (row.type === 'CREDIT') return { label: 'Advance Received',      icon: <TrendingUp size={14} />,  rowBg: 'bg-green-50/30' }
  if (row.type === 'DEBIT')  return { label: 'Advance Deducted',      icon: <TrendingDown size={14} />, rowBg: 'bg-white' }
  if (row.type === 'SETTLEMENT') return { label: 'Balance Settlement', icon: <Landmark size={14} />,    rowBg: 'bg-purple-50/40' }
  if (row.type === 'OVERSPEND')  return { label: 'Overspend Recorded', icon: <AlertCircle size={14} />, rowBg: 'bg-orange-50/30' }
  return { label: row.type ?? '—', icon: <CreditCard size={14} />, rowBg: 'bg-white' }
}

function txStatusBadge(row: any): React.ReactNode {
  if (row.source === 'EXPENSE') {
    const s = row.status
    if (s === 'APPROVED') return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold"><CheckCircle size={10} /> Approved</span>
    if (s === 'PENDING')  return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 font-semibold"><Clock size={10} /> Pending</span>
    if (s === 'REJECTED') return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold"><XCircle size={10} /> Rejected</span>
    if (s === 'HOLD')     return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 font-semibold"><Clock size={10} /> Hold</span>
  }
  if (row.type === 'CREDIT')     return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold"><CheckCircle size={10} /> Credit</span>
  if (row.type === 'DEBIT')      return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold"><TrendingDown size={10} /> Debit</span>
  if (row.type === 'SETTLEMENT') return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-semibold"><Landmark size={10} /> Settlement</span>
  if (row.type === 'OVERSPEND')  return <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 font-semibold"><AlertCircle size={10} /> Overspend</span>
  return null
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div>
      <p className="text-[10px] font-bold uppercase text-gray-400 mb-0.5">{label}</p>
      <p className="text-gray-700 font-medium">{value}</p>
    </div>
  )
}
