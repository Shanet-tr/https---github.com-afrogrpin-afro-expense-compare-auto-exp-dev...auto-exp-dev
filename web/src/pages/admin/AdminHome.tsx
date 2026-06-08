import React, { useEffect, useState } from 'react'
import { adminApi, currencyApi } from '../../services/api'
import { Receipt, Clock, CheckCircle, XCircle, Globe, Save } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { CURRENCIES, CURRENCY_SYMBOLS, CURRENCY_NAMES, currencyFlag } from '../../services/currency'
import toast from 'react-hot-toast'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

export default function AdminHome() {
  const [stats, setStats] = useState<any>(null)
  const [trend, setTrend] = useState<any[]>([])
  const { currentTheme } = useTheme()
  const { colors, isDark } = currentTheme

  const [companyCurrency, setCompanyCurrency] = useState('INR')
  const [selectedCurrency, setSelectedCurrency] = useState('INR')
  const [savingCurrency, setSavingCurrency] = useState(false)

  useEffect(() => {
    adminApi.getStats().then(r => setStats(r.data))
    adminApi.getExpenseTrend().then(r => setTrend(r.data)).catch(() => {})
    currencyApi.getCompanyCurrency()
      .then(r => {
        const c = r.data.currency ?? 'INR'
        setCompanyCurrency(c)
        setSelectedCurrency(c)
      })
      .catch(() => {})
  }, [])

  const saveCompanyCurrency = async () => {
    setSavingCurrency(true)
    try {
      await currencyApi.setCompanyCurrency(selectedCurrency)
      setCompanyCurrency(selectedCurrency)
      toast.success('Company base currency updated!')
    } catch {
      toast.error('Failed to update company currency')
    } finally {
      setSavingCurrency(false)
    }
  }

  if (!stats) return <p className="text-gray-400">Loading...</p>

  const compSym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  const tooltipStyle = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    color: colors.text,
    borderRadius: 8,
    boxShadow: `0 4px 16px ${isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.1)'}`,
    border: `1px solid ${colors.border}`,
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      {/* Company Base Currency */}
      <div className="bg-white rounded-xl border border-blue-200 p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Globe size={18} className="text-blue-600" />
          <h2 className="font-semibold text-gray-900">Company Base Currency</h2>
          <span className="text-xs text-gray-400 font-normal">— used for all employee expense reporting</span>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-500 min-w-[160px]">
            <span className="text-lg">{currencyFlag(companyCurrency)}</span>
            <span>Current: <strong className="text-gray-800">{companyCurrency}</strong> — {CURRENCY_NAMES[companyCurrency]}</span>
          </div>
          <select
            value={selectedCurrency}
            onChange={e => setSelectedCurrency(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            {CURRENCIES.map(c => (
              <option key={c} value={c}>{CURRENCY_SYMBOLS[c]} {c} — {CURRENCY_NAMES[c]}</option>
            ))}
          </select>
          <button
            onClick={saveCompanyCurrency}
            disabled={savingCurrency || selectedCurrency === companyCurrency}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
          >
            <Save size={14} /> {savingCurrency ? 'Saving…' : 'Set Currency'}
          </button>
        </div>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {trend.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Expense Trend (Last 30 Days)</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.border} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: colors.textMuted }}
                  axisLine={{ stroke: colors.border }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: colors.textMuted }}
                  tickFormatter={v => `${compSym}${(v / 1000).toFixed(0)}k`}
                  width={60}
                  axisLine={{ stroke: colors.border }}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: any) => [`${compSym}${Number(v).toFixed(2)} ${companyCurrency}`, 'Amount']}
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: colors.text }}
                  itemStyle={{ color: colors.primary }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke={colors.primary}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: colors.primary }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {stats.amountByCategory && Object.keys(stats.amountByCategory).length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Spending by Category</h2>
            <div className="space-y-3">
              {Object.entries(stats.amountByCategory).map(([cat, amount]: any) => {
                const total = Object.values(stats.amountByCategory as Record<string, number>)
                  .reduce((a: number, b: any) => a + Number(b), 0)
                const pct = total > 0 ? (Number(amount) / total) * 100 : 0
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-600">{cat.replace(/_/g, ' ')}</span>
                      <span className="font-semibold text-gray-900 text-sm">{compSym}{Number(amount).toFixed(2)} {companyCurrency}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: colors.primary }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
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
