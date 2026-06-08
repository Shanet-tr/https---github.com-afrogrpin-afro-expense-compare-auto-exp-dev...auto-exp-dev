import React, { useEffect, useState } from 'react'
import { expenseApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Wallet, Clock, CheckCircle, XCircle } from 'lucide-react'

export default function EmployeeHome() {
  const { user } = useAuth()
  const [stats, setStats] = useState<any>(null)
  const [recent, setRecent] = useState<any[]>([])

  useEffect(() => {
    expenseApi.getMyStats().then(r => setStats(r.data))
    expenseApi.getMyExpenses().then(r => setRecent(r.data.slice(0, 5)))
  }, [])

  const statusColor: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-800',
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Welcome back, {user?.name}!</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard icon={<Wallet className="text-green-600" size={24} />}
          label="Cash in Hand" value={`₹${stats?.advanceBalance?.toFixed(2) ?? '0.00'}`}
          bg="bg-green-50" />
        <StatCard icon={<CheckCircle className="text-blue-600" size={24} />}
          label="Approved Expenses" value={`₹${stats?.approvedAmount?.toFixed(2) ?? '0.00'}`}
          bg="bg-blue-50" />
        <StatCard icon={<Clock className="text-yellow-600" size={24} />}
          label="Pending Expenses" value={`₹${stats?.pendingAmount?.toFixed(2) ?? '0.00'}`}
          bg="bg-yellow-50" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Expenses</h2>
        </div>
        {recent.length === 0 ? (
          <p className="text-center text-gray-400 py-8">No expenses yet</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {recent.map(exp => (
              <div key={exp.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="font-medium text-gray-800">{exp.title}</p>
                  <p className="text-sm text-gray-400">{exp.category} · {exp.expenseDate}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">₹{exp.amount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[exp.status]}`}>
                    {exp.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, bg }: any) {
  return (
    <div className={`${bg} rounded-xl p-5 flex items-center gap-4`}>
      <div className="p-2 bg-white rounded-lg shadow-sm">{icon}</div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}
