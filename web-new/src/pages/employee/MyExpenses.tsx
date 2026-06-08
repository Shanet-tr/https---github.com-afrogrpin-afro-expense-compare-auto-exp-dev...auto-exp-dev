import React, { useEffect, useState } from 'react'
import { expenseApi } from '../../services/api'
import { FileText } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
}

export default function MyExpenses() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')

  useEffect(() => {
    expenseApi.getMyExpenses()
      .then(r => setExpenses(r.data))
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'ALL' ? expenses : expenses.filter(e => e.status === filter)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Expenses</h1>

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
                <div>
                  <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {exp.category?.replace('_', ' ')} · {exp.expenseDate}
                  </p>
                  {exp.vendorName && <p className="text-sm text-gray-400">Vendor: {exp.vendorName}</p>}
                  {exp.adminComment && (
                    <p className="text-sm text-gray-500 mt-1 italic">"{exp.adminComment}"</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">₹{exp.amount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[exp.status]}`}>
                    {exp.status}
                  </span>
                </div>
              </div>
              {exp.invoiceUrl && (
                <a href={exp.invoiceUrl} target="_blank" rel="noreferrer"
                  className="inline-block mt-3 text-xs text-blue-600 hover:underline">
                  View Invoice
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
