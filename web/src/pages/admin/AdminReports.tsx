import React, { useEffect, useMemo, useState } from 'react'
import { adminApi, currencyApi, departmentApi } from '../../services/api'
import { Users } from 'lucide-react'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer, Legend,
} from 'recharts'
import {
  BarChart3, BriefcaseBusiness, CalendarDays, CheckCircle2, Clock3,
  CreditCard, Download, FileSpreadsheet, FileText, Flag, Hash,
  Landmark, Plane, Printer, RefreshCw, Search, ShieldCheck, User, Wallet,
} from 'lucide-react'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

const makeMoney = (currency: string) => (v: unknown) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(v || 0))

const formatLabel = (v: string) =>
  v.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())

const getMonthRange = () => {
  const now = new Date()
  return {
    from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10),
    to: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10),
  }
}

type Filters = {
  fromDate: string
  toDate: string
  employeeId: string
  department: string
  category: string
  status: string
  event: string
}

const DEFAULT_FILTERS = (): Filters => {
  const { from, to } = getMonthRange()
  return { fromDate: from, toDate: to, employeeId: '', department: '', category: '', status: '', event: '' }
}

function applyFilters(expenses: any[], f: Filters): any[] {
  return expenses.filter(e => {
    if (f.fromDate && e.expenseDate < f.fromDate) return false
    if (f.toDate && e.expenseDate > f.toDate) return false
    if (f.employeeId && f.employeeId !== 'ALL' && String(e.employeeId) !== f.employeeId) return false
    if (f.department && f.department !== 'ALL' && e.department !== f.department) return false
    if (f.category && f.category !== 'ALL' && e.category !== f.category) return false
    if (f.status && f.status !== 'ALL' && e.status !== f.status) return false
    if (f.event && f.event !== 'ALL' && (e.eventName ?? '') !== f.event) return false
    return true
  })
}

function SelectField({
  label, value, onChange, options, icon: Icon, placeholder, disabled,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: { label: string; value: string }[]; icon?: React.ElementType
  placeholder: string; disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label className="text-xs font-semibold text-slate-700">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" size={14} />}
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 shadow-sm outline-none transition disabled:bg-slate-50 disabled:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">{placeholder}</option>
          {options.length > 0 && <option value="ALL">All</option>}
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">⌄</span>
      </div>
    </div>
  )
}

function DateField({ label, value, onChange, required }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean
}) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label className="text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  )
}

type BalanceReport = {
  employeeId: number
  name: string
  email: string
  department: string
  phone: string
  active: boolean
  totalAdvancePaid: number
  totalSpent: number
  cashInHand: number
  returnedAmount?: number
  reimbursedAmount?: number
  netBalance?: number
}

export default function AdminReports() {
  const [stats, setStats] = useState<any>(null)
  const [employees, setEmployees] = useState<any[]>([])
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([])
  const [allExpenses, setAllExpenses] = useState<any[]>([])
  const [balanceReport, setBalanceReport] = useState<BalanceReport[]>([])
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [activeFilters, setActiveFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [loading, setLoading] = useState(true)
  const [balanceSearch, setBalanceSearch] = useState('')
  const [companyCurrency, setCompanyCurrency] = useState('INR')

  const formatMoney = useMemo(() => makeMoney(companyCurrency), [companyCurrency])
  const compSym = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency

  useEffect(() => {
    Promise.all([
      adminApi.getStats(),
      adminApi.getEmployees(),
      adminApi.getAllExpenses(),
      departmentApi.getAll(),
      adminApi.getEmployeeBalanceReport(),
      currencyApi.getCompanyCurrency(),
    ]).then(([s, emp, exp, dept, bal, cur]) => {
      setStats(s.data)
      setEmployees(emp.data || [])
      setAllExpenses(exp.data || [])
      setDepartments(dept.data || [])
      setBalanceReport(bal.data || [])
      setCompanyCurrency(cur.data?.currency ?? 'INR')
    }).finally(() => setLoading(false))
  }, [])

  const filteredExpenses = useMemo(() => applyFilters(allExpenses, activeFilters), [allExpenses, activeFilters])

  const employeeOptions = employees.map(e => ({ label: e.name, value: String(e.id) }))
  const departmentOptions = departments.map(d => ({ label: d.name, value: d.name }))
  const categoryOptions = Array.from(new Set(allExpenses.map(e => e.category).filter(Boolean)))
    .map(c => ({ label: formatLabel(String(c)), value: String(c) }))
  const statusOptions = ['PENDING', 'APPROVED', 'REJECTED'].map(s => ({ label: formatLabel(s), value: s }))
  const eventOptions  = Array.from(new Set(allExpenses.map(e => e.eventName).filter(Boolean)))
    .sort()
    .map(ev => ({ label: String(ev), value: String(ev) }))

  const setField = (key: keyof Filters) => (v: string) => setFilters(p => ({ ...p, [key]: v }))

  const handleSearch = () => setActiveFilters({ ...filters })
  const handleReset = () => {
    const d = DEFAULT_FILTERS()
    setFilters(d)
    setActiveFilters(d)
  }

  const exportCSV = () => {
    const headers = [
      'Employee', 'Title', 'Category', 'Event', 'Date', 'Status',
      `Amount (${companyCurrency})`, 'Employee Currency', 'Employee Amount', 'Exchange Rate',
    ]
    const rows = filteredExpenses.map(e => [
      e.employeeName, e.title, formatLabel(e.category || ''), e.eventName ?? '',
      e.expenseDate, e.status,
      e.convertedAmount ?? e.amount,
      e.originalCurrency ?? companyCurrency,
      e.originalAmount ?? e.amount,
      e.exchangeRate ?? 1,
    ])
    const csv = [headers, ...rows]
      .map(r => r.map((v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    const evtPart = activeFilters.event ? `-${activeFilters.event.replace(/\s+/g, '_')}` : ''
    a.download = `expenses${evtPart}-${activeFilters.fromDate}-${activeFilters.toDate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const approvedTotal = filteredExpenses.filter(e => e.status === 'APPROVED').reduce((s, e) => s + Number(e.amount || 0), 0)
    const pendingTotal  = filteredExpenses.filter(e => e.status === 'PENDING').reduce((s, e) => s + Number(e.amount || 0), 0)
    const fmt = formatMoney

    const rows = filteredExpenses.map(e => `
      <tr>
        <td>${e.employeeName ?? ''}</td>
        <td>${e.title ?? ''}</td>
        <td>${formatLabel(e.category || '')}</td>
        <td>${e.eventName ?? '—'}</td>
        <td>${e.expenseDate ?? ''}</td>
        <td style="color:${e.status === 'APPROVED' ? '#16a34a' : e.status === 'REJECTED' ? '#dc2626' : '#b45309'}">
          ${e.status}
        </td>
        <td style="text-align:right">${fmt(e.convertedAmount ?? e.amount)}</td>
      </tr>`).join('')

    const activeLabels = [
      activeFilters.fromDate && activeFilters.toDate ? `${activeFilters.fromDate} → ${activeFilters.toDate}` : '',
      activeFilters.employeeId && activeFilters.employeeId !== 'ALL'
        ? `Employee: ${employees.find(e => String(e.id) === activeFilters.employeeId)?.name ?? activeFilters.employeeId}` : '',
      activeFilters.department && activeFilters.department !== 'ALL' ? `Dept: ${activeFilters.department}` : '',
      activeFilters.category   && activeFilters.category   !== 'ALL' ? `Category: ${formatLabel(activeFilters.category)}` : '',
      activeFilters.status     && activeFilters.status     !== 'ALL' ? `Status: ${activeFilters.status}` : '',
      activeFilters.event      && activeFilters.event      !== 'ALL' ? `Event: ${activeFilters.event}` : '',
    ].filter(Boolean).join('  ·  ')

    const w = window.open('', '_blank', 'width=900,height=700')
    if (!w) return
    w.document.write(`
      <html><head><title>Expense Report</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:28px}
        h1{font-size:18px;margin-bottom:4px}
        .meta{color:#555;font-size:11px;margin-bottom:20px}
        .summary{display:flex;gap:24px;margin-bottom:20px;flex-wrap:wrap}
        .card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 16px;min-width:140px}
        .card p:first-child{font-size:11px;color:#64748b;margin-bottom:2px}
        .card p:last-child{font-size:15px;font-weight:700}
        table{width:100%;border-collapse:collapse;margin-top:8px}
        th{background:#f1f5f9;padding:8px 10px;text-align:left;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.04em;border-bottom:2px solid #e2e8f0}
        td{padding:7px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top}
        tr:hover td{background:#f8fafc}
        .footer{margin-top:24px;font-size:11px;color:#94a3b8;text-align:center}
        @media print{body{padding:10px}button{display:none}}
      </style></head><body>
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <h1>Expense Report</h1>
          <p class="meta">${activeLabels || 'All records'} &bull; Generated ${new Date().toLocaleString()} &bull; ${filteredExpenses.length} records</p>
        </div>
        <button onclick="window.print()" style="padding:8px 16px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:12px">Print</button>
      </div>

      <div class="summary">
        <div class="card"><p>Total Records</p><p>${filteredExpenses.length}</p></div>
        <div class="card"><p>Approved (${companyCurrency})</p><p style="color:#16a34a">${fmt(approvedTotal)}</p></div>
        <div class="card"><p>Pending (${companyCurrency})</p><p style="color:#b45309">${fmt(pendingTotal)}</p></div>
        <div class="card"><p>Currency</p><p>${companyCurrency}</p></div>
      </div>

      <table>
        <thead><tr>
          <th>Employee</th><th>Title</th><th>Category</th><th>Event</th>
          <th>Date</th><th>Status</th><th style="text-align:right">Amount</th>
        </tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:20px">No records</td></tr>'}</tbody>
        <tfoot>
          <tr style="background:#f1f5f9;font-weight:600">
            <td colspan="6" style="padding:8px 10px">Total Approved</td>
            <td style="text-align:right;padding:8px 10px;color:#16a34a">${fmt(approvedTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <div class="footer">ExpenseFlow — Confidential Report</div>
      </body></html>`)
    w.document.close()
    w.focus()
    setTimeout(() => w.print(), 400)
  }

  const downloadPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

    // Header
    doc.setFontSize(16)
    doc.setTextColor(30, 30, 30)
    doc.text('Expense Report', 14, 16)

    const activeLabels = [
      activeFilters.fromDate && activeFilters.toDate ? `${activeFilters.fromDate} to ${activeFilters.toDate}` : '',
      activeFilters.event    && activeFilters.event    !== 'ALL' ? `Event: ${activeFilters.event}` : '',
      activeFilters.status   && activeFilters.status   !== 'ALL' ? `Status: ${activeFilters.status}` : '',
      activeFilters.department && activeFilters.department !== 'ALL' ? `Dept: ${activeFilters.department}` : '',
    ].filter(Boolean).join('  ·  ')

    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.text(activeLabels || 'All records', 14, 22)
    doc.text(`Generated: ${new Date().toLocaleString()}   |   ${filteredExpenses.length} records   |   Currency: ${companyCurrency}`, 14, 27)

    // Summary row
    const approvedAmt = filteredExpenses.filter(e => e.status === 'APPROVED').reduce((s, e) => s + Number(e.amount || 0), 0)
    const pendingAmt  = filteredExpenses.filter(e => e.status === 'PENDING').reduce((s, e) => s + Number(e.amount || 0), 0)
    doc.setFontSize(9)
    doc.setTextColor(22, 163, 74)
    doc.text(`Approved: ${formatMoney(approvedAmt)}`, 14, 33)
    doc.setTextColor(180, 83, 9)
    doc.text(`Pending: ${formatMoney(pendingAmt)}`, 70, 33)

    // Table
    autoTable(doc, {
      startY: 37,
      head: [['Employee', 'Title', 'Category', 'Event', 'Date', 'Status', `Amount (${companyCurrency})`]],
      body: filteredExpenses.map(e => [
        e.employeeName ?? '',
        e.title ?? '',
        formatLabel(e.category || ''),
        e.eventName ?? '—',
        e.expenseDate ?? '',
        e.status ?? '',
        formatMoney(e.convertedAmount ?? e.amount),
      ]),
      foot: [['', '', '', '', '', 'Total Approved', formatMoney(approvedAmt)]],
      headStyles:  { fillColor: [37, 99, 235], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      footStyles:  { fillColor: [220, 252, 231], textColor: [22, 101, 52], fontStyle: 'bold', fontSize: 8 },
      bodyStyles:  { fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 6: { halign: 'right' } },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 5) {
          const v = data.cell.raw as string
          if (v === 'APPROVED') data.cell.styles.textColor = [22, 163, 74]
          else if (v === 'REJECTED') data.cell.styles.textColor = [220, 38, 38]
          else data.cell.styles.textColor = [180, 83, 9]
        }
      },
    })

    const evtPart = activeFilters.event ? `-${activeFilters.event.replace(/\s+/g, '_')}` : ''
    doc.save(`expense-report${evtPart}-${activeFilters.fromDate}-${activeFilters.toDate}.pdf`)
  }

  if (loading) return <p className="text-gray-400 p-8">Loading...</p>

  // Chart data from filtered expenses
  const categoryData = Object.entries(
    filteredExpenses.reduce((acc: Record<string, number>, e) => {
      const k = formatLabel(e.category || 'Other')
      acc[k] = (acc[k] || 0) + Number(e.amount || 0)
      return acc
    }, {})
  ).map(([name, amount]) => ({ name, amount }))

  const statusData = ['PENDING', 'APPROVED', 'REJECTED']
    .map(s => ({ name: formatLabel(s), value: filteredExpenses.filter(e => e.status === s).length }))
    .filter(d => d.value > 0)

  // Cash in hand filtered by selected employee and/or department
  const filteredEmployees = employees.filter(e => {
    if (activeFilters.employeeId && activeFilters.employeeId !== 'ALL' && String(e.id) !== activeFilters.employeeId) return false
    if (activeFilters.department && activeFilters.department !== 'ALL' && e.department !== activeFilters.department) return false
    return true
  })
  const cashInHand = filteredEmployees.reduce((t, e) => t + Number(e.advanceBalance || 0), 0)
  const filteredApproved = filteredExpenses.filter(e => e.status === 'APPROVED').reduce((t, e) => t + Number(e.amount || 0), 0)
  const filteredPending = filteredExpenses.filter(e => e.status === 'PENDING').reduce((t, e) => t + Number(e.amount || 0), 0)
  // Advance paid = approved expenses spent + remaining balance (for filtered employees)
  const totalAdvancePaid = filteredApproved + cashInHand

  const isFiltered = JSON.stringify(activeFilters) !== JSON.stringify(DEFAULT_FILTERS())

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Reports & Analytics</h1>

      {/* Filter Panel */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Search size={16} className="text-blue-600" />
            <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Filter Reports</h2>
            {isFiltered && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">Active</span>
            )}
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
          >
            <RefreshCw size={13} /> Reset
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {/* Date row */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
            <DateField label="From Date" value={filters.fromDate} onChange={setField('fromDate')} required />
            <DateField label="To Date" value={filters.toDate} onChange={setField('toDate')} required />
          </div>

          {/* Filter row — 5 fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
            <SelectField
              label="Employee" value={filters.employeeId} onChange={setField('employeeId')}
              options={employeeOptions} icon={User} placeholder="All Employees"
            />
            <SelectField
              label="Department" value={filters.department} onChange={setField('department')}
              options={departmentOptions} icon={Landmark} placeholder="All Departments"
            />
            <SelectField
              label="Category" value={filters.category} onChange={setField('category')}
              options={categoryOptions} icon={Flag} placeholder="All Categories"
            />
            <SelectField
              label="Status" value={filters.status} onChange={setField('status')}
              options={statusOptions} icon={ShieldCheck} placeholder="All Statuses"
            />
            <SelectField
              label="Event / Trip" value={filters.event} onChange={setField('event')}
              options={eventOptions} icon={CalendarDays} placeholder="All Events"
            />
          </div>

          {/* Action buttons */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={handleSearch}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition sm:w-auto"
            >
              <Search size={15} /> Search
            </button>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button onClick={exportCSV}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition">
                <FileSpreadsheet size={15} /> Download CSV
              </button>
              <button onClick={downloadPDF}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition">
                <Download size={15} /> Download PDF
              </button>
              <button onClick={handlePrint}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition">
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: activeFilters.employeeId && activeFilters.employeeId !== 'ALL'
              ? `Advance Paid (${employees.find(e => String(e.id) === activeFilters.employeeId)?.name ?? 'Employee'})`
              : activeFilters.department && activeFilters.department !== 'ALL'
              ? `Advance Paid (${activeFilters.department})`
              : 'Total Advance Paid',
            value: formatMoney(totalAdvancePaid), icon: Wallet, bg: 'bg-blue-50', text: 'text-blue-700'
          },
          { label: 'Approved (filtered)', value: formatMoney(filteredApproved), icon: CheckCircle2, bg: 'bg-emerald-50', text: 'text-emerald-700' },
          { label: 'Pending (filtered)', value: formatMoney(filteredPending), icon: Clock3, bg: 'bg-amber-50', text: 'text-amber-700' },
          {
            label: activeFilters.employeeId && activeFilters.employeeId !== 'ALL'
              ? `Cash in Hand (${employees.find(e => String(e.id) === activeFilters.employeeId)?.name ?? 'Employee'})`
              : activeFilters.department && activeFilters.department !== 'ALL'
              ? `Cash in Hand (${activeFilters.department})`
              : 'Cash in Hand (All)',
            value: formatMoney(cashInHand), icon: BriefcaseBusiness, bg: 'bg-violet-50', text: 'text-violet-700'
          },
        ].map(({ label, value, icon: Icon, bg, text }) => (
          <div key={label} className={`flex items-center gap-3 rounded-xl border border-gray-100 ${bg} p-3 sm:p-4`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70 ${text}`}>
              <Icon size={18} />
            </span>
            <div className="min-w-0">
              <p className={`text-base font-bold leading-tight sm:text-lg ${text} truncate`}>{value}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-500 leading-tight">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Expense Count Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: 'Total (filtered)', value: filteredExpenses.length },
          { label: 'Pending', value: filteredExpenses.filter(e => e.status === 'PENDING').length },
          { label: 'Approved', value: filteredExpenses.filter(e => e.status === 'APPROVED').length },
          { label: 'Rejected', value: filteredExpenses.filter(e => e.status === 'REJECTED').length },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-gray-900 sm:text-3xl">{value}</p>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">{label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {categoryData.length > 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-gray-900">Spending by Category</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={categoryData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={70} tickFormatter={v => `${compSym}${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: any) => formatMoney(v)} />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white p-8 text-gray-400 text-sm">
            No category data for selected filters
          </div>
        )}

        {statusData.length > 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-gray-900">Expense Status Distribution</h2>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" outerRadius={90} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white p-8 text-gray-400 text-sm">
            No status data for selected filters
          </div>
        )}
      </div>

      {/* Expense Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
          <h2 className="font-semibold text-gray-900 text-sm sm:text-base">
            Expense Records
            <span className="ml-2 text-xs font-normal text-gray-400">({filteredExpenses.length} results)</span>
            {activeFilters.event && activeFilters.event !== 'ALL' && (
              <span className="ml-2 text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                Event: {activeFilters.event}
              </span>
            )}
          </h2>
          <div className="flex gap-2">
            <button onClick={exportCSV}
              className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 hover:bg-emerald-100 transition">
              <FileSpreadsheet size={13} /> CSV
            </button>
            <button onClick={downloadPDF}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5 hover:bg-rose-100 transition">
              <Download size={13} /> PDF
            </button>
            <button onClick={handlePrint}
              className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-100 transition">
              <Printer size={13} /> Print
            </button>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            No expenses found for the selected filters
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[700px] w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                  <th className="px-4 py-3 hidden md:table-cell">Event</th>
                  <th className="px-4 py-3 hidden md:table-cell">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredExpenses.map(e => (
                  <tr key={e.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-medium text-gray-900">{e.employeeName}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">{e.title}</td>
                    <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{formatLabel(e.category || 'Other')}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {e.eventName
                        ? <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">{e.eventName}</span>
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{e.expenseDate}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                        e.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                        e.status === 'REJECTED' ? 'bg-red-100 text-red-600' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {formatLabel(e.status || '')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatMoney(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Employee Balance Report */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-emerald-600" />
            <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Employee Balance Report</h2>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              {balanceReport.length} employees
            </span>
          </div>
          <input
            type="text"
            value={balanceSearch}
            onChange={e => setBalanceSearch(e.target.value)}
            placeholder="Search by name or department..."
            className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-56"
          />
        </div>

        {/* Totals row */}
        {balanceReport.length > 0 && (() => {
          const filtered = balanceReport.filter(r =>
            !balanceSearch ||
            r.name.toLowerCase().includes(balanceSearch.toLowerCase()) ||
            (r.department || '').toLowerCase().includes(balanceSearch.toLowerCase())
          )
          const totals = filtered.reduce(
            (acc, r) => {
              const net = Number(r.netBalance ?? r.cashInHand ?? 0)
              return {
                paid:      acc.paid  + Number(r.totalAdvancePaid),
                spent:     acc.spent + Number(r.totalSpent),
                empOwes:   acc.empOwes  + (net > 0 ? net : 0),
                compOwes:  acc.compOwes + (net < 0 ? Math.abs(net) : 0),
              }
            },
            { paid: 0, spent: 0, empOwes: 0, compOwes: 0 }
          )
          return (
            <>
              <div className="grid grid-cols-4 gap-0 border-b border-gray-100 bg-emerald-50">
                {[
                  { label: 'Total Advance Given', value: totals.paid,     color: 'text-blue-700' },
                  { label: 'Total Spent',          value: totals.spent,    color: 'text-red-600' },
                  { label: 'Employees Owe Company',value: totals.empOwes,  color: 'text-amber-700' },
                  { label: 'Company Owes Employees',value: totals.compOwes, color: 'text-red-700' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="px-4 py-3 text-center border-r border-gray-100 last:border-r-0">
                    <p className={`text-base font-bold sm:text-lg ${color}`}>{formatMoney(value)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-400">No employees match your search</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-[700px] w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3 hidden sm:table-cell">Department</th>
                        <th className="px-4 py-3 hidden md:table-cell">Phone</th>
                        <th className="px-4 py-3 text-right">Advance Given</th>
                        <th className="px-4 py-3 text-right">Expenses</th>
                        <th className="px-4 py-3 text-right">Net Balance</th>
                        <th className="px-4 py-3 text-right hidden sm:table-cell">Settlement Status</th>
                        <th className="px-4 py-3 hidden sm:table-cell">Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filtered.map((r, i) => {
                        const net = Number(r.netBalance ?? r.cashInHand ?? 0)
                        const empOwes  = net > 0
                        const compOwes = net < 0
                        return (
                        <tr key={r.employeeId} className={`hover:bg-gray-50 transition ${compOwes ? 'bg-red-50/30' : empOwes ? 'bg-amber-50/30' : ''}`}>
                          <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-900">{r.name}</p>
                            <p className="text-xs text-gray-400">{r.email}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{r.department || '—'}</td>
                          <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{r.phone || '—'}</td>
                          <td className="px-4 py-3 text-right font-semibold text-blue-700">{formatMoney(r.totalAdvancePaid)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-red-600">{formatMoney(r.totalSpent)}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={`font-bold ${empOwes ? 'text-amber-600' : compOwes ? 'text-red-600' : 'text-emerald-600'}`}>
                              {compOwes ? '-' : ''}{formatMoney(Math.abs(net))}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right hidden sm:table-cell">
                            {empOwes ? (
                              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700">Employee owes</span>
                            ) : compOwes ? (
                              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700">Company owes</span>
                            ) : (
                              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700">Settled</span>
                            )}
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                              r.active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                            }`}>
                              {r.active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )
        })()}
      </div>
    </div>
  )
}
