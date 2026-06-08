import React, { useEffect, useState } from 'react'
import { expenseApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react'

export default function CashInHand() {
  const { user } = useAuth()
  const [advances, setAdvances] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    expenseApi.getAdvances()
      .then(r => setAdvances(r.data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Cash in Hand</h1>

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Wallet size={24} />
          <span className="text-blue-100">Current Balance</span>
        </div>
        <p className="text-4xl font-bold">₹{user?.advanceBalance?.toFixed(2) ?? '0.00'}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Transaction History</h2>
        </div>
        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : advances.length === 0 ? (
          <p className="text-center text-gray-400 py-8">No transactions yet</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {advances.map((adv: any) => (
              <div key={adv.id} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-3">
                  {adv.type === 'CREDIT'
                    ? <TrendingUp size={18} className="text-green-500" />
                    : <TrendingDown size={18} className="text-red-500" />}
                  <div>
                    <p className="font-medium text-gray-800">
                      {adv.type === 'CREDIT' ? 'Advance Added' : 'Expense Deducted'}
                    </p>
                    <p className="text-sm text-gray-400">{adv.note || 'No note'} · {adv.createdAt?.slice(0,10)}</p>
                  </div>
                </div>
                <p className={`font-semibold ${adv.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                  {adv.type === 'CREDIT' ? '+' : '-'}₹{adv.amount}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
