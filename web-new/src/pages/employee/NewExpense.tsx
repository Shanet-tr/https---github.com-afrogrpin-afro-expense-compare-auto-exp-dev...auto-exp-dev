import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { expenseApi } from '../../services/api'
import { Upload, Camera, FileText } from 'lucide-react'

const CATEGORIES = [
  'TRAVEL', 'MEALS', 'ACCOMMODATION', 'OFFICE_SUPPLIES',
  'UTILITIES', 'ENTERTAINMENT', 'MEDICAL', 'TRAINING', 'EQUIPMENT', 'OTHER'
]

export default function NewExpense() {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null)
  const [invoicePreview, setInvoicePreview] = useState<string | null>(null)
  const [mode, setMode] = useState<'manual' | 'invoice'>('manual')
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const handleFileSelect = async (file: File) => {
    setInvoiceFile(file)
    if (file.type.startsWith('image/')) {
      setInvoicePreview(URL.createObjectURL(file))
    }
    // Auto-OCR
    setOcrLoading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await expenseApi.uploadInvoice(file)
      const data = res.data
      if (data.vendorName) setValue('title', data.vendorName)
      if (data.amount) setValue('amount', data.amount)
      if (data.expenseDate) setValue('expenseDate', data.expenseDate)
      toast.success('Invoice data extracted automatically!')
    } catch {
      toast('Could not auto-extract. Fill in manually.', { icon: 'ℹ️' })
    } finally {
      setOcrLoading(false)
    }
  }

  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      if (invoiceFile) {
        await expenseApi.uploadInvoice(invoiceFile, data)
      } else {
        await expenseApi.create(data)
      }
      toast.success('Expense submitted!')
      navigate('/employee/expenses')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">New Expense</h1>

      {/* Mode toggle */}
      <div className="flex gap-3 mb-6">
        {[
          { value: 'manual', icon: FileText, label: 'Manual Entry' },
          { value: 'invoice', icon: Upload, label: 'Upload Invoice' },
        ].map(({ value, icon: Icon, label }) => (
          <button key={value} type="button"
            onClick={() => setMode(value as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition ${
              mode === value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}>
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {mode === 'invoice' && (
        <div className="mb-6">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
            {invoicePreview ? (
              <img src={invoicePreview} alt="Invoice preview" className="max-h-48 mx-auto rounded-lg" />
            ) : (
              <>
                <Upload className="mx-auto text-gray-400 mb-3" size={40} />
                <p className="text-gray-600 font-medium">Drop invoice here or click to upload</p>
                <p className="text-gray-400 text-sm mt-1">JPG, PNG, or PDF · Max 10MB</p>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden"
            onChange={e => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
          {ocrLoading && <p className="text-blue-600 text-sm mt-2 animate-pulse">Extracting invoice data...</p>}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input {...register('title', { required: true })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="e.g. Taxi to client meeting" />
            {errors.title && <p className="text-red-500 text-xs mt-1">Required</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹) *</label>
            <input {...register('amount', { required: true, min: 0.01 })}
              type="number" step="0.01"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="0.00" />
            {errors.amount && <p className="text-red-500 text-xs mt-1">Valid amount required</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input {...register('expenseDate', { required: true })}
              type="date"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <select {...register('category', { required: true })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">Select category</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea {...register('description')} rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              placeholder="Additional notes..." />
          </div>
        </div>
        <button type="submit" disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition disabled:opacity-60">
          {loading ? 'Submitting...' : 'Submit Expense'}
        </button>
      </form>
    </div>
  )
}
