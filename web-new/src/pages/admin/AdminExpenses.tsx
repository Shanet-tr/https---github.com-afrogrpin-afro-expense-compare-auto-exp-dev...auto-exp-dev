import React, { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import toast from 'react-hot-toast'
import { CheckCircle, XCircle, ExternalLink } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
}

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState<Record<number, string>>({})
  const [reviewing, setReviewing] = useState<number | null>(null)

  const load = () => {
    setLoading(true)
    adminApi.getAllExpenses(filter === 'ALL' ? undefined : filter)
      .then(r => setExpenses(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filter])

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

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Expenses</h1>

      <div className="flex gap-2 mb-5">
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
            }`}>
            {s}
          </button>
        ))}
      </div>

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
                  {exp.vendorName && <p className="text-sm text-gray-400">Vendor: {exp.vendorName}</p>}
                  {exp.invoiceNumber && <p className="text-sm text-gray-400">Invoice #: {exp.invoiceNumber}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-gray-900">₹{exp.amount}</p>
                  {exp.invoiceUrl && (
                    <a href={exp.invoiceUrl} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1">
                      Invoice <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              {exp.status === 'PENDING' && (
                <div className="border-t border-gray-100 pt-3 space-y-2">
                  <input
                    value={comment[exp.id] || ''}
                    onChange={e => setComment(prev => ({ ...prev, [exp.id]: e.target.value }))}
                    placeholder="Add comment (optional)..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <div className="flex gap-2">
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
                  </div>
                </div>
              )}
              {exp.adminComment && exp.status !== 'PENDING' && (
                <p className="text-sm text-gray-500 border-t border-gray-100 pt-2 mt-2 italic">
                  Comment: "{exp.adminComment}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
