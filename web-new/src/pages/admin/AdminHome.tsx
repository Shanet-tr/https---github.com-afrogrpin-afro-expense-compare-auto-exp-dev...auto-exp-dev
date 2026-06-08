import React, { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { Receipt, Clock, CheckCircle, XCircle } from 'lucide-react'

export default function AdminHome() {
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    adminApi.getStats().then(r => setStats(r.data))
  }, [])

  if (!stats) return <p className="text-gray-400">Loading...</p>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Receipt className="text-blue-600" size={22} />}
          label="Total" value={stats.totalExpenses} bg="bg-blue-50" />
        <StatCard icon={<Clock className="text-yellow-600" size={22} />}
          label="Pending" value={stats.pendingExpenses} bg="bg-yellow-50" />
        <StatCard icon={<CheckCircle className="text-green-600" size={22} />}
          label="Approved" value={stats.approvedExpenses} bg="bg-green-50" />
        <StatCard icon={<XCircle className="text-red-500" size={22} />}
          label="Rejected" value={stats.rejectedExpenses} bg="bg-red-50" />
      </div>

      {stats.amountByCategory && Object.keys(stats.amountByCategory).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Spending by Category</h2>
          <div className="space-y-3">
            {Object.entries(stats.amountByCategory).map(([cat, amount]: any) => (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{cat.replace('_', ' ')}</span>
                <span className="font-semibold text-gray-900">₹{Number(amount).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, bg }: any) {
  return (
    <div className={`${bg} rounded-xl p-5`}>
      <div className="flex items-center gap-3 mb-2">
        {icon}
        <span className="text-sm text-gray-500">{label}</span>
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
    </div>
  )
}
