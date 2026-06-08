import React, { useEffect, useRef, useState } from 'react'
import { adminApi, currencyApi, settlementApi } from '../../services/api'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { CheckCircle, XCircle, History, X, ArrowDownCircle, ArrowUpCircle, AlertTriangle, Upload, RefreshCw, ArrowRight, Download, ShieldCheck, ExternalLink } from 'lucide-react'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import { downloadFromUrl } from '../../utils/download'

const PAYMENT_MODES = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'SALARY_CREDIT', 'OTHER']

export default function AdminAdvance() {
  const [tab, setTab] = useState<'add' | 'requests' | 'acks' | 'debts'>('add')
  const [employees, setEmployees] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [acks, setAcks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [ackReviewing, setAckReviewing] = useState<number | null>(null)
  const [rejectModal, setRejectModal] = useState<any | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [historyEmp, setHistoryEmp] = useState<any | null>(null)
  const [history, setHistory] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [reviewing, setReviewing] = useState<number | null>(null)
  const [settling, setSettling] = useState<number | null>(null)
  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm()
  const watchedAmount = watch('amount')
  const watchedEmpId  = watch('employeeId')

  // Proof upload state
  const [disbProof, setDisbProof]       = useState<{ url: string; key: string; name: string } | null>(null)
  const [recvProof, setRecvProof]       = useState<{ url: string; key: string; name: string } | null>(null)
  const [disbUploading, setDisbUploading] = useState(false)
  const [recvUploading, setRecvUploading] = useState(false)
  const disbRef = useRef<HTMLInputElement>(null)
  const recvRef = useRef<HTMLInputElement>(null)

  const [companyCurrency, setCompanyCurrency] = useState('INR')
  const compSym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  // Conversion state for the add-advance form
  const [selectedEmpCurrency, setSelectedEmpCurrency] = useState<string | null>(null)
  const [liveRate, setLiveRate]           = useState<number | null>(null)
  const [manualRate, setManualRate]       = useState<string>('')   // admin can override
  const [rateLoading, setRateLoading]     = useState(false)

  const loadEmployees = () => adminApi.getEmployees().then(r => setEmployees(r.data))
  const loadRequests  = () => adminApi.getAdvanceRequests().then(r => setRequests(r.data)).catch(() => setRequests([]))
  const loadAcks      = () => adminApi.getAcknowledgements().then(r => setAcks(r.data)).catch(() => setAcks([]))

  const fetchLiveRate = (empCur: string, compCur: string) => {
    if (empCur === compCur) { setLiveRate(1); return }
    setRateLoading(true)
    currencyApi.getRate(compCur, empCur)   // 1 companyCurrency = X employeeCurrency
      .then(r => { setLiveRate(Number(r.data.rate)); setManualRate('') })
      .catch(() => setLiveRate(null))
      .finally(() => setRateLoading(false))
  }

  const reviewAck = async (id: number, status: 'APPROVED' | 'REJECTED', reason?: string) => {
    setAckReviewing(id)
    try {
      await adminApi.reviewAcknowledgement(id, { status, reason })
      toast.success(`Acknowledgement ${status === 'APPROVED' ? 'approved — balance credited' : 'rejected'}`)
      loadAcks()
      loadEmployees()
    } catch {
      toast.error('Review failed')
    } finally {
      setAckReviewing(null)
    }
  }

  useEffect(() => {
    loadEmployees()
    loadRequests()
    loadAcks()
    currencyApi.getCompanyCurrency().then(r => setCompanyCurrency(r.data.currency ?? 'INR')).catch(() => {})
  }, [])

  // When the employee selection changes, load their currency and fetch the live rate
  useEffect(() => {
    if (!watchedEmpId) { setSelectedEmpCurrency(null); setLiveRate(null); return }
    const emp = employees.find(e => String(e.id) === String(watchedEmpId))
    if (!emp) return
    const empCur = emp.currency || companyCurrency
    setSelectedEmpCurrency(empCur)
    fetchLiveRate(empCur, companyCurrency)
  }, [watchedEmpId, employees, companyCurrency])

  const openHistory = async (emp: any) => {
    setHistoryEmp(emp)
    setHistoryLoading(true)
    try {
      const r = await adminApi.getEmployeeAdvanceHistory(emp.id)
      setHistory(r.data)
    } catch {
      setHistory([])
    } finally {
      setHistoryLoading(false)
    }
  }

  const onSubmit = async (data: any) => {
    setLoading(true)
    const effectiveRate = manualRate ? Number(manualRate) : liveRate
    try {
      await adminApi.addAdvance({
        ...data,
        exchangeRate:     effectiveRate ?? undefined,
        attachmentUrl:    disbProof?.url,
        attachmentKey:    disbProof?.key,
        receivedProofUrl: recvProof?.url,
        receivedProofKey: recvProof?.key,
      })
      toast.success('Advance payment added!')
      reset()
      setDisbProof(null)
      setRecvProof(null)
      setSelectedEmpCurrency(null)
      setLiveRate(null)
      setManualRate('')
      loadEmployees()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add advance')
    } finally {
      setLoading(false)
    }
  }

  const reviewRequest = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    setReviewing(id)
    try {
      await adminApi.reviewAdvanceRequest(id, { status })
      toast.success(`Request ${status.toLowerCase()}`)
      loadRequests()
      loadEmployees()
    } catch {
      toast.error('Review failed')
    } finally {
      setReviewing(null)
    }
  }

  const settleBalance = async (emp: any) => {
    const bal = Number(emp.advanceBalance ?? 0)
    if (!window.confirm(`Settle ${compSym}${bal.toFixed(2)} ${companyCurrency} balance for ${emp.name}?`)) return
    setSettling(emp.id)
    try {
      await adminApi.settleBalance(emp.id)
      toast.success(`Balance settled for ${emp.name}`)
      loadEmployees()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Settlement failed')
    } finally {
      setSettling(null)
    }
  }

  // settleDebt removed — company reimbursements are handled via the Settlements page

  const uploadProof = async (
    file: File,
    setSaving: (v: boolean) => void,
    setResult: (v: { url: string; key: string; name: string } | null) => void,
  ) => {
    setSaving(true)
    try {
      const r = await settlementApi.uploadAttachment(file)
      setResult({ url: r.data.url, key: r.data.key, name: file.name })
      toast.success('File uploaded')
    } catch { toast.error('Upload failed') }
    finally { setSaving(false) }
  }

  const pendingCount      = requests.filter(r => r.status === 'PENDING').length
  const acksCount         = acks.length
  const empOwesCount      = employees.filter(e => Number(e.advanceBalance ?? 0) > 0).length
  const compOwesCount     = employees.filter(e => Number(e.advanceBalance ?? 0) < 0).length
  const debtCount         = empOwesCount + compOwesCount

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Advance Payments</h1>

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab('add')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${tab === 'add' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
          Add Advance
        </button>
        <button onClick={() => setTab('requests')}
          className={`relative px-4 py-2 rounded-lg text-sm font-medium transition border ${tab === 'requests' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
          Requests
          {pendingCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {pendingCount}
            </span>
          )}
        </button>
        <button onClick={() => { setTab('acks'); loadAcks() }}
          className={`relative px-4 py-2 rounded-lg text-sm font-medium transition border ${tab === 'acks' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-gray-600 border-gray-200 hover:border-amber-300'}`}>
          Acknowledgements
          {acksCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {acksCount}
            </span>
          )}
        </button>
        <button onClick={() => setTab('debts')}
          className={`relative px-4 py-2 rounded-lg text-sm font-medium transition border ${tab === 'debts' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-600 border-gray-200 hover:border-red-300'}`}>
          Employees in Debt
          {debtCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {debtCount}
            </span>
          )}
        </button>
      </div>

      {tab === 'add' && (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="font-semibold text-gray-900 mb-4">Add Advance to Employee</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
                <select {...register('employeeId', { required: true })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">Select employee</option>
                  {employees.map(e => {
                    const bal = Number(e.advanceBalance ?? 0)
                    return (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.email}) — Balance: {bal < 0 ? '-' : ''}{compSym}{Math.abs(bal).toFixed(2)} {companyCurrency}
                      </option>
                    )
                  })}
                </select>
                {errors.employeeId && <p className="text-red-500 text-xs mt-1">Required</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount ({companyCurrency}) *</label>
                <input {...register('amount', { required: true, min: 1 })}
                  type="number" step="0.01"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 5000" />
                {errors.amount && <p className="text-red-500 text-xs mt-1">Valid amount required</p>}
              </div>
              {/* Currency Conversion Card */}
              {selectedEmpCurrency && (
                <div className={`rounded-xl border overflow-hidden ${selectedEmpCurrency === companyCurrency ? 'border-gray-200' : 'border-blue-200'}`}>
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
                    <span className="text-xs font-bold uppercase tracking-wide text-gray-500">Currency Conversion</span>
                    <button type="button" onClick={() => fetchLiveRate(selectedEmpCurrency, companyCurrency)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition">
                      <RefreshCw size={11} className={rateLoading ? 'animate-spin' : ''} /> Refresh Rate
                    </button>
                  </div>
                  {selectedEmpCurrency === companyCurrency ? (
                    <p className="text-xs text-gray-500 text-center py-3">Same currency — no conversion needed</p>
                  ) : (
                    <div className="p-4 space-y-3">
                      {/* Company → Employee conversion */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">Company Gives ({companyCurrency})</p>
                          <p className="font-bold text-gray-800">
                            {compSym}{Number(watchedAmount || 0).toFixed(2)}
                          </p>
                        </div>
                        <div className="bg-blue-50 rounded-lg px-3 py-2">
                          <p className="text-[10px] font-bold uppercase text-blue-400 mb-1">Employee Receives ({selectedEmpCurrency})</p>
                          {(() => {
                            const r = manualRate ? Number(manualRate) : liveRate
                            const empAmt = r ? Number(watchedAmount || 0) * r : null
                            return (
                              <p className="font-bold text-blue-700">
                                {empAmt != null
                                  ? `${CURRENCY_SYMBOLS[selectedEmpCurrency] ?? selectedEmpCurrency}${empAmt.toFixed(2)}`
                                  : '—'}
                              </p>
                            )
                          })()}
                        </div>
                      </div>

                      {/* Exchange rate row */}
                      <div className="bg-gray-50 rounded-lg px-3 py-2 flex items-center gap-3">
                        <ArrowRight size={13} className="text-gray-400 shrink-0" />
                        <div className="flex-1">
                          <p className="text-xs text-gray-500">
                            Live rate: <span className="font-semibold text-gray-700">
                              1 {companyCurrency} = {liveRate ? liveRate.toFixed(4) : '…'} {selectedEmpCurrency}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Manual rate override */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          Override Exchange Rate
                          <span className="ml-1 text-gray-400 font-normal">(1 {companyCurrency} = ? {selectedEmpCurrency})</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number" step="0.0001" value={manualRate}
                            onChange={e => setManualRate(e.target.value)}
                            placeholder={liveRate ? liveRate.toFixed(4) : 'Enter rate…'}
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          {manualRate && (
                            <button type="button" onClick={() => setManualRate('')}
                              className="text-xs text-gray-400 hover:text-red-500 px-2 py-2 border border-gray-200 rounded-lg">
                              <X size={13} />
                            </button>
                          )}
                        </div>
                        {manualRate && (
                          <p className="text-xs text-amber-600 mt-1">Using manual rate: {manualRate}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Payment Mode */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
                <select {...register('paymentMode')}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">Select payment mode…</option>
                  {PAYMENT_MODES.map(m => (
                    <option key={m} value={m}>{m.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              {/* Reference Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reference Number</label>
                <input {...register('referenceNumber')}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Bank ref / UTR / cheque no. / UPI ID…" />
              </div>

              {/* Note */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
                <input {...register('note')}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Reason for advance..." />
              </div>

              {/* Disbursement Proof */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disbursement Proof
                  <span className="ml-1 text-xs text-gray-400 font-normal">(bank receipt, transfer screenshot)</span>
                </label>
                {disbProof ? (
                  <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
                    <span className="text-green-700 text-sm font-medium flex-1 truncate">{disbProof.name}</span>
                    <button type="button" onClick={() => setDisbProof(null)} className="text-gray-400 hover:text-red-500">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => disbRef.current?.click()} disabled={disbUploading}
                    className="flex items-center gap-2 w-full border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition disabled:opacity-50">
                    <Upload size={15} /> {disbUploading ? 'Uploading…' : 'Upload payment proof'}
                  </button>
                )}
                <input ref={disbRef} type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={e => e.target.files?.[0] && uploadProof(e.target.files[0], setDisbUploading, setDisbProof)} />
              </div>

              {/* Received / Acknowledgment Proof */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Advance Received Proof
                  <span className="ml-1 text-xs text-gray-400 font-normal">(employee acknowledgment / signed receipt)</span>
                </label>
                {recvProof ? (
                  <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
                    <span className="text-green-700 text-sm font-medium flex-1 truncate">{recvProof.name}</span>
                    <button type="button" onClick={() => setRecvProof(null)} className="text-gray-400 hover:text-red-500">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => recvRef.current?.click()} disabled={recvUploading}
                    className="flex items-center gap-2 w-full border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition disabled:opacity-50">
                    <Upload size={15} /> {recvUploading ? 'Uploading…' : 'Upload received acknowledgment'}
                  </button>
                )}
                <input ref={recvRef} type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={e => e.target.files?.[0] && uploadProof(e.target.files[0], setRecvUploading, setRecvProof)} />
              </div>

              <button type="submit" disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition disabled:opacity-60">
                {loading ? 'Adding...' : 'Add Advance'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Employee Balances</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {employees.map(emp => {
                const balance    = Number(emp.advanceBalance ?? 0)
                const empOwes    = balance > 0   // employee holds company money
                const compOwes   = balance < 0   // company owes employee
                return (
                  <div key={emp.id} className={`flex items-center justify-between px-6 py-4 ${
                    empOwes ? 'bg-amber-50' : compOwes ? 'bg-red-50' : ''
                  }`}>
                    <div>
                      <p className="font-medium text-gray-800">{emp.name}</p>
                      <p className="text-sm text-gray-400">{emp.department || emp.email}</p>
                      {empOwes && <p className="text-xs text-amber-600 font-medium mt-0.5">Employee owes company</p>}
                      {compOwes && <p className="text-xs text-red-600 font-medium mt-0.5">Company owes employee</p>}
                      {!empOwes && !compOwes && <p className="text-xs text-green-600 font-medium mt-0.5">Settled</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <p className={`font-semibold ${empOwes ? 'text-amber-600' : compOwes ? 'text-red-600' : 'text-green-600'}`}>
                        {compOwes ? '-' : ''}{compSym}{Math.abs(balance).toFixed(2)}
                        <span className="text-xs text-gray-400 font-normal ml-1">{companyCurrency}</span>
                      </p>
                      {empOwes && (
                        <button onClick={() => settleBalance(emp)}
                          disabled={settling === emp.id}
                          className="flex items-center gap-1 text-xs bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1 rounded-lg transition disabled:opacity-60">
                          <ArrowDownCircle size={12} /> {settling === emp.id ? '...' : 'Settle'}
                        </button>
                      )}
                      <button onClick={() => openHistory(emp)}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        <History size={13} /> History
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {tab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <p className="text-gray-400 text-center py-10">No advance requests</p>
          ) : (
            requests.map(req => (
              <div key={req.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-gray-900">{req.employeeName}</p>
                    <p className="text-sm text-gray-500">{req.reason}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{req.createdAt?.slice(0, 10)}</p>
                  </div>
                  <div className="text-right">
                    {/* Requested amount in employee's currency */}
                    <p className="text-xl font-bold text-gray-900">
                      {CURRENCY_SYMBOLS[req.requestedCurrency ?? companyCurrency] ?? (req.requestedCurrency ?? companyCurrency)}
                      {Number(req.amount).toFixed(2)}
                      <span className="text-xs text-gray-400 font-normal ml-1">{req.requestedCurrency ?? companyCurrency}</span>
                    </p>
                    {/* Converted amount in company currency */}
                    {req.convertedAmount && req.companyCurrency && req.companyCurrency !== req.requestedCurrency && (
                      <p className="text-xs text-blue-600 mt-0.5 flex items-center justify-end gap-1">
                        <ArrowRight size={10} />
                        {CURRENCY_SYMBOLS[req.companyCurrency] ?? req.companyCurrency}
                        {Number(req.convertedAmount).toFixed(2)} {req.companyCurrency}
                      </p>
                    )}
                    {req.exchangeRate && req.requestedCurrency && req.requestedCurrency !== req.companyCurrency && (
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        1 {req.requestedCurrency} = {Number(req.exchangeRate).toFixed(4)} {req.companyCurrency}
                      </p>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                      req.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>{req.status}</span>
                  </div>
                </div>
                {req.status === 'PENDING' && (
                  <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                    <button onClick={() => reviewRequest(req.id, 'APPROVED')}
                      disabled={reviewing === req.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition disabled:opacity-60">
                      <CheckCircle size={14} /> Approve
                    </button>
                    <button onClick={() => reviewRequest(req.id, 'REJECTED')}
                      disabled={reviewing === req.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition disabled:opacity-60">
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Acknowledgements Tab ───────────────────── */}
      {tab === 'acks' && (
        <div className="space-y-4">
          {acks.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
              <ShieldCheck size={36} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">No pending acknowledgements</p>
              <p className="text-xs mt-1">Employees haven't submitted any proofs yet.</p>
            </div>
          ) : acks.map((ack: any) => {
            const compCur = ack.companyCurrency ?? ''
            const cSym    = CURRENCY_SYMBOLS[compCur] ?? compCur
            const empCur  = ack.employeeCurrency
            const isSame  = !empCur || empCur === compCur
            const eSym    = empCur ? (CURRENCY_SYMBOLS[empCur] ?? empCur) : cSym
            return (
              <div key={ack.id} className="bg-white rounded-xl border border-amber-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{ack.employeeName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Advance disbursed: {ack.createdAt?.slice(0, 10)}</p>
                    {ack.ackSubmittedAt && (
                      <p className="text-xs text-amber-600 mt-0.5">Proof submitted: {ack.ackSubmittedAt.slice(0, 10)}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{cSym}{Number(ack.amount).toFixed(2)} {compCur}</p>
                    {!isSame && ack.employeeAmount && (
                      <p className="text-xs text-blue-600">{eSym}{Number(ack.employeeAmount).toFixed(2)} {empCur}</p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3 grid grid-cols-2 gap-3 text-xs border-b border-gray-100">
                  {ack.paymentMode && (
                    <div>
                      <p className="font-bold uppercase text-gray-400">Payment Mode</p>
                      <p className="text-gray-700">{ack.paymentMode.replace(/_/g, ' ')}</p>
                    </div>
                  )}
                  {ack.referenceNumber && (
                    <div>
                      <p className="font-bold uppercase text-gray-400">Reference</p>
                      <p className="text-gray-700 font-mono">{ack.referenceNumber}</p>
                    </div>
                  )}
                  {ack.note && (
                    <div className="col-span-2">
                      <p className="font-bold uppercase text-gray-400">Admin Note</p>
                      <p className="text-gray-700">{ack.note}</p>
                    </div>
                  )}
                  {ack.ackNote && (
                    <div className="col-span-2">
                      <p className="font-bold uppercase text-gray-400">Employee Note</p>
                      <p className="text-gray-700 italic">"{ack.ackNote}"</p>
                    </div>
                  )}
                </div>

                {/* Proof links */}
                <div className="px-5 py-3 flex flex-wrap items-center gap-4 border-b border-gray-100">
                  {ack.attachmentUrl && (
                    <a href={ack.attachmentUrl} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                      <ExternalLink size={11} /> Payment Proof (Admin)
                    </a>
                  )}
                  {ack.ackProofUrl && (
                    <a href={ack.ackProofUrl} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-amber-600 hover:underline font-semibold">
                      <ExternalLink size={11} /> Employee Acknowledgement Proof
                    </a>
                  )}
                </div>

                {/* Approve / Reject */}
                <div className="px-5 py-3 flex gap-3">
                  <button
                    onClick={() => reviewAck(ack.id, 'APPROVED')}
                    disabled={ackReviewing === ack.id}
                    className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60"
                  >
                    <CheckCircle size={14} /> Approve & Credit Balance
                  </button>
                  <button
                    onClick={() => { setRejectModal(ack); setRejectReason('') }}
                    disabled={ackReviewing === ack.id}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            )
          })}

          {/* Reject Reason Modal */}
          {rejectModal && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
                <div className="flex items-center justify-between p-5 border-b border-gray-100">
                  <h2 className="font-bold text-gray-900">Reject Acknowledgement</h2>
                  <button onClick={() => setRejectModal(null)}><X size={20} className="text-gray-400" /></button>
                </div>
                <div className="p-5 space-y-4">
                  <p className="text-sm text-gray-600">
                    Provide a reason so the employee can re-submit with correct proof.
                  </p>
                  <textarea
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    rows={3}
                    placeholder="e.g. Proof image is unclear, please upload a clearer photo"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-red-400 outline-none resize-none text-sm"
                  />
                  <div className="flex gap-3">
                    <button onClick={() => setRejectModal(null)}
                      className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        if (!rejectReason.trim()) return toast.error('Please provide a reason')
                        await reviewAck(rejectModal.id, 'REJECTED', rejectReason.trim())
                        setRejectModal(null)
                      }}
                      disabled={ackReviewing === rejectModal.id}
                      className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60"
                    >
                      {ackReviewing === rejectModal.id ? 'Rejecting...' : 'Reject & Notify Employee'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'debts' && (
        <div className="space-y-5">

          {/* ── Employee Owes Company ─────────────────────────────────── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ArrowDownCircle size={16} className="text-amber-500" />
              <h2 className="font-semibold text-gray-900">Employee Owes Company</h2>
              {empOwesCount > 0 && (
                <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">{empOwesCount}</span>
              )}
            </div>

            {empOwesCount === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
                <CheckCircle size={28} className="text-green-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No employees with outstanding advance balance</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-amber-200 overflow-hidden">
                <div className="divide-y divide-gray-50">
                  {employees.filter(e => Number(e.advanceBalance ?? 0) > 0).map(emp => (
                    <div key={emp.id} className="flex items-center justify-between px-6 py-4 bg-amber-50/40">
                      <div>
                        <p className="font-medium text-gray-800">{emp.name}</p>
                        <p className="text-sm text-gray-400">{emp.department || emp.email}</p>
                        <p className="text-xs text-amber-600 font-medium mt-0.5">Holds company advance — needs to return</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-bold text-amber-600 text-lg">{compSym}{Number(emp.advanceBalance).toFixed(2)}</p>
                          <p className="text-xs text-gray-400">{companyCurrency} · employee owes</p>
                        </div>
                        <button onClick={() => openHistory(emp)}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                          <History size={13} /> History
                        </button>
                        <button onClick={() => settleBalance(emp)}
                          disabled={settling === emp.id}
                          className="flex items-center gap-1 text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg transition disabled:opacity-60">
                          <CheckCircle size={12} /> {settling === emp.id ? '...' : 'Settle'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Company Owes Employee ─────────────────────────────────── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ArrowUpCircle size={16} className="text-red-500" />
              <h2 className="font-semibold text-gray-900">Company Owes Employee</h2>
              {compOwesCount > 0 && (
                <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">{compOwesCount}</span>
              )}
            </div>

            {compOwesCount === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
                <CheckCircle size={28} className="text-green-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No pending reimbursements to employees</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
                <div className="bg-red-50 px-6 py-3 border-b border-red-100 flex items-center gap-2">
                  <AlertTriangle size={14} className="text-red-500" />
                  <p className="text-xs text-red-700">These employees spent from their own pocket beyond the advance. Company must reimburse them.</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {employees.filter(e => Number(e.advanceBalance ?? 0) < 0).map(emp => (
                    <div key={emp.id} className="flex items-center justify-between px-6 py-4 bg-red-50/30">
                      <div>
                        <p className="font-medium text-gray-800">{emp.name}</p>
                        <p className="text-sm text-gray-400">{emp.department || emp.email}</p>
                        <p className="text-xs text-red-600 font-medium mt-0.5">Spent beyond advance — company must pay back</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-bold text-red-600 text-lg">
                            -{compSym}{Math.abs(Number(emp.advanceBalance)).toFixed(2)}
                          </p>
                          <p className="text-xs text-gray-400">{companyCurrency} · company owes</p>
                        </div>
                        <button onClick={() => openHistory(emp)}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                          <History size={13} /> History
                        </button>
                        <a href="/admin/settlements"
                          className="flex items-center gap-1 text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg transition">
                          <ArrowUpCircle size={12} /> Settle
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {debtCount === 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
              <CheckCircle size={36} className="text-green-400 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">All balances are settled</p>
            </div>
          )}
        </div>
      )}

      {/* History Modal */}
      {historyEmp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div>
                <h2 className="font-bold text-gray-900">Advance History</h2>
                <p className="text-sm text-gray-500">{historyEmp.name}</p>
              </div>
              <button onClick={() => setHistoryEmp(null)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              {historyLoading ? (
                <p className="text-gray-400 text-center py-8">Loading...</p>
              ) : history.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <p className="font-medium">No transactions found</p>
                  <p className="text-xs mt-1">Transactions appear once advances are given or expenses are approved.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {history.map((h: any) => {
                    const isSettlement = h.source === 'SETTLEMENT'
                    const isCredit     = h.type === 'CREDIT'
                    const isReturn     = h.type === 'SETTLEMENT_EMPLOYEE_RETURN'
                    const isReimburse  = h.type === 'SETTLEMENT_COMPANY_REIMBURSEMENT'

                    const label = h.type === 'CREDIT'                          ? 'Advance Given' :
                                  h.type === 'DEBIT'                           ? 'Expense Deducted' :
                                  h.type === 'OVERSPEND'                       ? 'Overspend' :
                                  h.type === 'SETTLEMENT'                      ? 'Balance Settled' :
                                  h.type === 'EXPENSE'                         ? 'Expense Approved' :
                                  h.type === 'SETTLEMENT_EMPLOYEE_RETURN'      ? 'Settlement — Employee Return' :
                                  h.type === 'SETTLEMENT_COMPANY_REIMBURSEMENT'? 'Settlement — Company Reimbursement' :
                                  h.type

                    const bgClass = isCredit || isReimburse          ? 'bg-green-50'  :
                                    h.type === 'SETTLEMENT' || isReturn ? 'bg-amber-50'  :
                                    h.type === 'OVERSPEND'              ? 'bg-red-50'    :
                                    isSettlement                         ? 'bg-blue-50'   :
                                    h.type === 'EXPENSE' || h.type === 'DEBIT' ? 'bg-orange-50' :
                                    'bg-gray-50'

                    const amtColor = isCredit || isReimburse ? 'text-green-600' :
                                     isReturn || h.type === 'SETTLEMENT' ? 'text-amber-600' :
                                     'text-red-600'

                    const sign = isCredit || isReimburse ? '+' : '-'

                    const statusBadge = isSettlement && h.settlementStatus
                      ? <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                          h.settlementStatus === 'APPROVED' ? 'bg-green-100 text-green-700' :
                          h.settlementStatus === 'REJECTED' ? 'bg-red-100 text-red-600' :
                          'bg-yellow-100 text-yellow-700'}`}>
                          {h.settlementStatus}
                        </span>
                      : null

                    const subline = [
                      h.note || null,
                      h.paymentMode ? h.paymentMode.replace(/_/g, ' ') : null,
                      h.referenceNumber ? `Ref: ${h.referenceNumber}` : null,
                      h.transactionReference ? `Ref: ${h.transactionReference}` : null,
                      h.settlementDate || h.createdAt?.slice(0, 10),
                    ].filter(Boolean).join(' · ')

                    return (
                      <div key={h.id} className={`flex items-start justify-between p-3 rounded-lg ${bgClass}`}>
                        <div className="flex-1 min-w-0 pr-3">
                          <div className="flex items-center gap-1 flex-wrap">
                            <p className="text-sm font-medium text-gray-800">{label}</p>
                            {statusBadge}
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5 truncate">{subline || '—'}</p>
                          {h.reviewNote && (
                            <p className="text-xs text-gray-400 italic mt-0.5">Note: {h.reviewNote}</p>
                          )}
                          <div className="flex flex-wrap gap-3 mt-1">
                            {h.attachmentUrl && (
                              <span className="flex items-center gap-1.5">
                                <a href={h.attachmentUrl} target="_blank" rel="noreferrer"
                                  className="text-xs text-blue-600 hover:underline">Payment Proof</a>
                                {h.attachmentDownloadUrl && (
                                  <button onClick={() => downloadFromUrl(h.attachmentDownloadUrl)}
                                    className="flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1 py-0.5 transition">
                                    <Download size={9} /> Save
                                  </button>
                                )}
                              </span>
                            )}
                            {h.receivedProofUrl && (
                              <span className="flex items-center gap-1.5">
                                <a href={h.receivedProofUrl} target="_blank" rel="noreferrer"
                                  className="text-xs text-blue-600 hover:underline">Received Proof</a>
                                {h.receivedProofDownloadUrl && (
                                  <button onClick={() => downloadFromUrl(h.receivedProofDownloadUrl)}
                                    className="flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-blue-600 border border-gray-200 rounded px-1 py-0.5 transition">
                                    <Download size={9} /> Save
                                  </button>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className={`font-semibold text-sm shrink-0 ${amtColor}`}>
                          {sign}{compSym}{Number(h.amount).toFixed(2)}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
              <p className="text-sm text-gray-600">
                Current balance:{' '}
                <span className={`font-bold ${Number(historyEmp.advanceBalance) < 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {Number(historyEmp.advanceBalance) < 0 ? '-' : ''}{compSym}{Math.abs(Number(historyEmp.advanceBalance ?? 0)).toFixed(2)} {companyCurrency}
                  {Number(historyEmp.advanceBalance) < 0 && <span className="text-xs ml-1">(company owes)</span>}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
