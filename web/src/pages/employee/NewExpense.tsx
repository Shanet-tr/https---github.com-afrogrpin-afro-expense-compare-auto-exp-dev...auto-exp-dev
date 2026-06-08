import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { expenseApi, currencyApi, categoryApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Upload, FileText, Camera, X, RotateCcw, RefreshCw, ArrowRight } from 'lucide-react'
import { convertCross, getRate, fmt, CURRENCY_SYMBOLS, currencyFlag } from '../../services/currency'
import CurrencyPicker from '../../components/CurrencyPicker'

export default function NewExpense() {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm()
  const { user }       = useAuth()
  const selectedEvent  = watch('eventName')
  const rawAmount      = watch('amount')

  // ── UI state ──────────────────────────────────────────────────────────
  const [loading, setLoading]               = useState(false)
  const [ocrLoading, setOcrLoading]         = useState(false)
  const [invoiceFile, setInvoiceFile]       = useState<File | null>(null)
  const [invoicePreview, setInvoicePreview] = useState<string | null>(null)
  const [mode, setMode]                     = useState<'manual' | 'invoice' | 'attach'>('manual')
  const [events, setEvents]                 = useState<string[]>([])
  const [categories, setCategories]         = useState<{ id: number; name: string }[]>([])
  const [newEvent, setNewEvent]             = useState('')
  const [cameraOpen, setCameraOpen]         = useState(false)
  const [stream, setStream]                 = useState<MediaStream | null>(null)
  const [cameraMode, setCameraMode]         = useState<'invoice' | 'attach'>('invoice')
  const [attachmentUrl, setAttachmentUrl]   = useState<string | null>(null)
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null)
  const [attachUploading, setAttachUploading] = useState(false)

  // ── Currency state ────────────────────────────────────────────────────
  const [employeeCurrency, setEmployeeCurrency] = useState<string>(user?.currency ?? 'INR')
  const [companyCurrency, setCompanyCurrency]   = useState<string>('INR')
  const [rates, setRates]                       = useState<Record<string, number>>({ INR: 1 })
  const [ratesLoaded, setRatesLoaded]           = useState(false)
  const [ratesRefreshing, setRatesRefreshing]   = useState(false)

  const fileRef       = useRef<HTMLInputElement>(null)
  const attachFileRef = useRef<HTMLInputElement>(null)
  const videoRef      = useRef<HTMLVideoElement>(null)
  const canvasRef     = useRef<HTMLCanvasElement>(null)
  const navigate      = useNavigate()

  // ── Load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    expenseApi.getEvents().then(r => setEvents(r.data)).catch(() => {})
    categoryApi.getAll().then(r => setCategories(r.data)).catch(() => {})
    fetchRatesAndCurrency()
  }, [])

  const fetchRatesAndCurrency = (showToast = false) => {
    setRatesRefreshing(true)

    // Fetch company currency independently — don't wait for rates
    currencyApi.getCompanyCurrency()
      .then(r => setCompanyCurrency(r.data.currency ?? 'INR'))
      .catch(() => {})

    // Fetch rates separately — can be slow (external API)
    currencyApi.getRates()
      .then(r => {
        setRates(r.data)
        setRatesLoaded(true)
        if (showToast) toast.success('Exchange rates refreshed')
      })
      .catch(() => {
        setRatesLoaded(true)
        if (showToast) toast.error('Could not refresh exchange rates')
      })
      .finally(() => setRatesRefreshing(false))
  }

  // ── Conversion ────────────────────────────────────────────────────────
  const numAmount    = parseFloat(rawAmount) || 0
  const isSame       = employeeCurrency === companyCurrency
  const exchangeRate = getRate(employeeCurrency, companyCurrency, rates)
  const convertedAmt = convertCross(numAmount, employeeCurrency, companyCurrency, rates)
  const empSym       = CURRENCY_SYMBOLS[employeeCurrency] ?? employeeCurrency
  const compSym      = CURRENCY_SYMBOLS[companyCurrency]  ?? companyCurrency

  // ── Camera ────────────────────────────────────────────────────────────
  const openCamera = async (cm: 'invoice' | 'attach' = 'invoice') => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      setStream(s); setCameraMode(cm); setCameraOpen(true)
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s }, 100)
    } catch { toast.error('Camera access denied or not available') }
  }
  const closeCamera = () => {
    stream?.getTracks().forEach(t => t.stop()); setStream(null); setCameraOpen(false)
  }
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return
    const v = videoRef.current, c = canvasRef.current
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob(blob => {
      if (!blob) return
      const file = new File([blob], `${cameraMode}-${Date.now()}.jpg`, { type: 'image/jpeg' })
      closeCamera()
      cameraMode === 'attach' ? handleAttachFile(file) : handleFileSelect(file)
    }, 'image/jpeg', 0.92)
  }

  const handleFileSelect = async (file: File) => {
    setInvoiceFile(file)
    if (file.type.startsWith('image/')) setInvoicePreview(URL.createObjectURL(file))
    setOcrLoading(true)
    try {
      const res = await expenseApi.uploadInvoice(file)
      const d = res.data
      if (d.vendorName)  setValue('title', d.vendorName)
      if (d.amount)      setValue('amount', d.amount)
      if (d.expenseDate) setValue('expenseDate', d.expenseDate)
      toast.success('Invoice data extracted!')
    } catch { toast('Could not auto-extract. Fill in manually.', { icon: 'ℹ️' }) }
    finally { setOcrLoading(false) }
  }

  const handleAttachFile = async (file: File) => {
    setAttachmentFile(file); setAttachUploading(true)
    try {
      const res = await expenseApi.uploadAttachment(file)
      setAttachmentUrl(res.data.url); toast.success('Document uploaded!')
    } catch { toast.error('Upload failed') }
    finally { setAttachUploading(false) }
  }

  const onSubmit = async (data: any) => {
    setLoading(true)
    const payload = {
      ...data,
      originalCurrency: employeeCurrency,
      eventName: data.eventName === '__new__' ? newEvent.trim() || undefined : data.eventName || undefined,
      attachmentUrl: attachmentUrl || undefined,
    }
    try {
      if (invoiceFile) await expenseApi.uploadInvoice(invoiceFile, payload)
      else             await expenseApi.create(payload)
      toast.success('Expense submitted!')
      navigate('/employee/expenses')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit')
    } finally { setLoading(false) }
  }

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">New Expense</h1>

      {/* Mode toggle */}
      <div className="flex gap-3 mb-6 flex-wrap">
        {[
          { value: 'manual',  icon: FileText, label: 'Manual Entry' },
          { value: 'invoice', icon: Upload,   label: 'Upload Invoice' },
          { value: 'attach',  icon: Camera,   label: 'Attach Document' },
        ].map(({ value, icon: Icon, label }) => (
          <button key={value} type="button" onClick={() => setMode(value as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition ${
              mode === value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}>
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      {/* Invoice upload area */}
      {mode === 'invoice' && (
        <div className="mb-6 space-y-3">
          {invoicePreview ? (
            <div className="relative">
              <img src={invoicePreview} alt="Invoice"
                className="w-full max-h-60 object-contain rounded-xl border border-gray-200 bg-gray-50" />
              <button type="button" onClick={() => { setInvoiceFile(null); setInvoicePreview(null) }}
                className="absolute top-2 right-2 bg-white rounded-full p-1 shadow text-gray-500 hover:text-red-500 transition">
                <X size={16} />
              </button>
              {ocrLoading && (
                <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
                  <p className="text-blue-600 text-sm font-medium animate-pulse">Extracting invoice data...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center bg-gray-50">
              <Upload className="mx-auto text-gray-300 mb-2" size={36} />
              <p className="text-gray-400 text-sm">No invoice selected</p>
            </div>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={() => openCamera('invoice')}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition">
              <Camera size={18} /> Scan Invoice
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-gray-200 bg-white text-gray-600 text-sm font-medium hover:border-blue-300 transition">
              <Upload size={18} /> Upload File
            </button>
            {invoiceFile && (
              <button type="button" onClick={() => { setInvoiceFile(null); setInvoicePreview(null) }}
                className="px-3 py-2.5 rounded-xl border-2 border-gray-200 text-gray-500 hover:border-red-300 hover:text-red-500 transition">
                <RotateCcw size={16} />
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden"
            onChange={e => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
          {invoiceFile && !ocrLoading && <p className="text-xs text-gray-500 text-center">{invoiceFile.name}</p>}
        </div>
      )}

      {/* Camera modal */}
      {cameraOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col">
          <div className="flex items-center justify-between p-4">
            <span className="text-white font-semibold">Scan Invoice</span>
            <button onClick={closeCamera} className="text-white"><X size={24} /></button>
          </div>
          <div className="flex-1 relative overflow-hidden">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute inset-8 border-2 border-white/60 rounded-xl pointer-events-none">
              {['tl','tr','bl','br'].map(pos => (
                <div key={pos} className={`absolute w-6 h-6 border-white ${
                  pos === 'tl' ? 'top-0 left-0 border-t-4 border-l-4 rounded-tl-lg' :
                  pos === 'tr' ? 'top-0 right-0 border-t-4 border-r-4 rounded-tr-lg' :
                  pos === 'bl' ? 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg' :
                                 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-lg'
                }`} />
              ))}
            </div>
          </div>
          <div className="p-6 flex justify-center">
            <button onClick={capturePhoto}
              className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-lg">
              <Camera size={28} className="text-blue-600" />
            </button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {/* ── Main form ─────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input {...register('title', { required: true })}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="e.g. Taxi to client meeting" />
          {errors.title && <p className="text-red-500 text-xs mt-1">Required</p>}
        </div>

        {/* ── Currency section ──────────────────────────────────────── */}
        <div className="rounded-xl border border-gray-200 overflow-hidden">

          {/* Section header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Currency &amp; Conversion</p>
            <button type="button" onClick={() => fetchRatesAndCurrency(true)}
              disabled={ratesRefreshing}
              className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 transition disabled:opacity-40">
              <RefreshCw size={11} className={ratesRefreshing ? 'animate-spin' : ''} />
              Refresh Rates
            </button>
          </div>

          <div className="p-4 space-y-4">

            {/* Two currency pickers side by side */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Your Currency
                </p>
                <CurrencyPicker
                  value={employeeCurrency}
                  onChange={setEmployeeCurrency}
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                  Company Currency
                  <span className="text-[10px] text-gray-400 font-normal normal-case">(set by admin)</span>
                </p>
                <CurrencyPicker
                  value={companyCurrency}
                  onChange={() => {}}
                  readonly
                />
              </div>
            </div>

            {/* Amount input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Amount in {employeeCurrency} *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-sm select-none">
                  {empSym}
                </span>
                <input
                  {...register('amount', { required: true, min: 0.01 })}
                  type="number" step="0.01"
                  className="w-full border border-gray-300 rounded-xl pl-9 pr-4 py-3 text-base font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="0.00"
                />
              </div>
              {errors.amount && <p className="text-red-500 text-xs mt-1">Valid amount required</p>}
            </div>

            {/* Conversion result card */}
            {ratesLoaded && (
              <div className={`rounded-xl border overflow-hidden ${isSame ? 'border-gray-200' : 'border-blue-200'}`}>

                {/* Same currency banner */}
                {isSame ? (
                  <div className="px-4 py-3 bg-gray-50 text-center">
                    <p className="text-sm text-gray-500">
                      Same currency — <span className="font-semibold text-gray-700">no conversion needed</span>
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Summary grid */}
                    <div className="grid grid-cols-2 divide-x divide-gray-100">

                      {/* Employee side */}
                      <div className="p-3.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-base leading-none">{currencyFlag(employeeCurrency)}</span>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            Employee Amount
                          </p>
                        </div>
                        <p className="text-xl font-bold text-gray-800">
                          {numAmount > 0 ? fmt(numAmount, employeeCurrency) : `${empSym}—`}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{employeeCurrency}</p>
                      </div>

                      {/* Admin side */}
                      <div className="p-3.5 bg-blue-50">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-base leading-none">{currencyFlag(companyCurrency)}</span>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                            Admin Amount
                          </p>
                        </div>
                        <p className="text-xl font-bold text-blue-700">
                          {numAmount > 0 ? fmt(convertedAmt, companyCurrency) : `${compSym}—`}
                        </p>
                        <p className="text-xs text-blue-400 mt-0.5">{companyCurrency}</p>
                      </div>
                    </div>

                    {/* Exchange rate row */}
                    <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <ArrowRight size={13} className="text-gray-400 shrink-0" />
                        <span>
                          <span className="font-semibold">Exchange Rate:</span>{' '}
                          1 {employeeCurrency} ={' '}
                          <span className="font-bold text-gray-700">
                            {compSym}{exchangeRate.toFixed(4)} {companyCurrency}
                          </span>
                        </span>
                      </div>
                      {numAmount > 0 && (
                        <span className="text-xs text-gray-400 shrink-0">
                          {empSym}{numAmount.toFixed(2)} × {exchangeRate.toFixed(4)} = {compSym}{convertedAmt.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

          </div>
        </div>
        {/* ── End currency section ──────────────────────────────────── */}

        {/* Date + Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input {...register('expenseDate', { required: true })} type="date"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <select {...register('category', { required: true })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.name.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>

        {/* Event */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Event / Trip</label>
          <select {...register('eventName')}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="">No event</option>
            {events.map(e => <option key={e} value={e}>{e}</option>)}
            <option value="__new__">+ Create new event…</option>
          </select>
          {selectedEvent === '__new__' && (
            <input value={newEvent} onChange={e => setNewEvent(e.target.value)}
              placeholder="Type new event name"
              className="mt-2 w-full border border-blue-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} rows={3}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            placeholder="Additional notes..." />
        </div>

        {/* Attach Document */}
        {(mode === 'attach' || mode === 'manual') && (
          <div className="border-t border-gray-100 pt-4">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {mode === 'attach' ? 'Attach Document' : 'Attach Document (optional)'}
            </p>
            {attachmentUrl ? (
              <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
                <span className="text-green-700 text-sm font-medium truncate flex-1">
                  {attachmentFile?.name ?? 'Document attached'}
                </span>
                <button type="button"
                  onClick={() => { setAttachmentUrl(null); setAttachmentFile(null) }}
                  className="text-gray-400 hover:text-red-500 transition"><X size={16} /></button>
              </div>
            ) : attachUploading ? (
              <p className="text-sm text-blue-600 animate-pulse">Uploading...</p>
            ) : (
              <div className="flex gap-3">
                <button type="button" onClick={() => openCamera('attach')}
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border-2 border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition">
                  <Camera size={16} /> Camera
                </button>
                <button type="button" onClick={() => attachFileRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border-2 border-gray-200 bg-white text-gray-600 text-sm font-medium hover:border-blue-300 transition">
                  <Upload size={16} /> Upload File
                </button>
              </div>
            )}
            <input ref={attachFileRef} type="file" accept="image/*,application/pdf" className="hidden"
              onChange={e => e.target.files?.[0] && handleAttachFile(e.target.files[0])} />
          </div>
        )}

        <button type="submit" disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition disabled:opacity-60">
          {loading ? 'Submitting…' : 'Submit Expense'}
        </button>
      </form>
    </div>
  )
}
