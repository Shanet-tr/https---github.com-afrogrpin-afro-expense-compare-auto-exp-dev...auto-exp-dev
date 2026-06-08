import React, { useEffect, useState } from 'react'
import { adminApi, authApi, currencyApi, departmentApi } from '../../services/api'
import { Users, Plus, X, Eye, EyeOff, ToggleLeft, ToggleRight, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { CURRENCIES, CURRENCY_SYMBOLS } from '../../services/currency'

type Department = { id: number; name: string }

const COUNTRY_CODES = [
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+7', label: 'RU (+7)' },
  { code: '+33', label: 'FR (+33)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+49', label: 'DE (+49)' },
  { code: '+61', label: 'AU (+61)' },
  { code: '+81', label: 'JP (+81)' },
  { code: '+86', label: 'CN (+86)' },
  { code: '+91', label: 'IN (+91)' },
  { code: '+92', label: 'PK (+92)' },
  { code: '+971', label: 'AE (+971)' },
  { code: '+880', label: 'BD (+880)' },
]

const emptyForm = { name: '', email: '', password: '', countryCode: '+91', phone: '', department: '' }

type FormErrors = Partial<Record<keyof typeof emptyForm, string>>

export default function AdminEmployees() {
  const [employees, setEmployees] = useState<any[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [editEmp, setEditEmp] = useState<any | null>(null)
  const [editForm, setEditForm] = useState({ name: '', phone: '', department: '', currency: 'INR', employeeCode: '' })
  const [editSubmitting, setEditSubmitting] = useState(false)

  const [companyCurrency, setCompanyCurrency] = useState('INR')

  const load = () => {
    Promise.all([adminApi.getEmployees(), departmentApi.getAll(), currencyApi.getCompanyCurrency()])
      .then(([empRes, deptRes, curRes]) => {
        setEmployees(empRes.data)
        setDepartments(deptRes.data)
        setCompanyCurrency(curRes.data?.currency ?? 'INR')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const validate = (): boolean => {
    const errs: FormErrors = {}
    if (!form.name.trim()) errs.name = 'Full name is required'
    else if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters'

    if (!form.email.trim()) errs.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(form.email)) errs.email = 'Enter a valid email address'

    if (!form.password) errs.password = 'Password is required'
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d])/.test(form.password))
      errs.password = 'Must include uppercase, lowercase, number, and special character'

    if (form.phone && !/^\d{6,14}$/.test(form.phone))
      errs.phone = 'Enter 6–14 digits (no spaces or dashes)'

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name as keyof FormErrors]) setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const { countryCode, phone, ...rest } = form
      const payload = { ...rest, phone: phone ? `${countryCode}${phone}` : '', role: 'EMPLOYEE' }
      await authApi.register(payload)
      toast.success(`Employee ${form.name} registered successfully!`)
      setForm(emptyForm)
      setErrors({})
      setShowForm(false)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (emp: any) => {
    setEditEmp(emp)
    setEditForm({ name: emp.name, phone: emp.phone || '', department: emp.department || '', currency: emp.currency || 'INR', employeeCode: emp.employeeCode || '' })
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editEmp) return
    setEditSubmitting(true)
    try {
      await adminApi.updateEmployee(editEmp.id, { name: editForm.name, phone: editForm.phone, department: editForm.department, employeeCode: editForm.employeeCode || undefined })
      if (editForm.currency) await adminApi.setEmployeeCurrency(editEmp.id, editForm.currency)
      toast.success('Employee updated')
      setEditEmp(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed')
    } finally {
      setEditSubmitting(false)
    }
  }

  const inputStyle = (hasError: boolean): React.CSSProperties => ({
    width: '100%', padding: '10px 14px', border: `1px solid ${hasError ? '#f87171' : '#d1d5db'}`,
    borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box',
    color: '#111827', background: hasError ? '#fef2f2' : '#fff',
  })

  const errText = (msg?: string) =>
    msg ? <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{msg}</p> : null

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Employees</h1>
        <button
          onClick={() => { setForm(emptyForm); setErrors({}); setShowPassword(false); setShowForm(true) }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px',
            background: '#2563eb', color: '#fff', border: 'none', borderRadius: 10,
            fontSize: 14, fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Registration Modal */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 32, width: '100%',
            maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', margin: 16,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>Register New Employee</h2>
              <button onClick={() => { setShowForm(false); setShowPassword(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>

              {/* Full Name */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Full Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input name="name" value={form.name} onChange={handleChange}
                  placeholder="John Smith" style={inputStyle(!!errors.name)} />
                {errText(errors.name)}
              </div>

              {/* Email */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Email <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input name="email" type="email" value={form.email} onChange={handleChange}
                  placeholder="john@company.com" style={inputStyle(!!errors.email)} />
                {errText(errors.email)}
              </div>

              {/* Password */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange}
                    placeholder="Min 8 chars, mixed case + number + symbol"
                    style={{ ...inputStyle(!!errors.password), paddingRight: 40 }} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    style={{
                      position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 2,
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errText(errors.password)}
              </div>

              {/* Mobile with Country Code */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Mobile Number
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select name="countryCode" value={form.countryCode} onChange={handleChange}
                    style={{ border: '1px solid #d1d5db', borderRadius: 8, padding: '10px 8px', fontSize: 13, background: '#fff', outline: 'none' }}>
                    {COUNTRY_CODES.map(c => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                  <input name="phone" type="tel" value={form.phone} onChange={handleChange}
                    placeholder="9876543210" style={{ ...inputStyle(!!errors.phone), flex: 1 }} />
                </div>
                {errText(errors.phone)}
              </div>

              {/* Department Dropdown */}
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Department
                </label>
                <select name="department" value={form.department} onChange={handleChange}
                  style={{ ...inputStyle(false), color: form.department ? '#111827' : '#9ca3af' }}>
                  <option value="">— Select department —</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
                {departments.length === 0 && (
                  <p style={{ fontSize: 12, color: '#f59e0b', marginTop: 4 }}>
                    No departments found. <a href="/admin/departments" style={{ color: '#2563eb' }}>Add departments</a> first.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setShowForm(false)}
                  style={{
                    flex: 1, padding: '11px', background: '#f3f4f6', color: '#374151',
                    border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer'
                  }}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  style={{
                    flex: 2, padding: '11px', background: submitting ? '#93c5fd' : '#2563eb',
                    color: '#fff', border: 'none', borderRadius: 8, fontSize: 14,
                    fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer'
                  }}>
                  {submitting ? 'Registering...' : 'Register Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employee Table */}
      {loading ? (
        <p style={{ textAlign: 'center', color: '#9ca3af', padding: '40px 0' }}>Loading...</p>
      ) : employees.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>
          <Users size={48} style={{ margin: '0 auto 12px', opacity: 0.3, display: 'block' }} />
          <p>No employees yet. Click "Add Employee" to register one.</p>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: '#f9fafb' }}>
              <tr>
                {['Emp ID', 'Name', 'Email', 'Phone', 'Department', 'Balance', 'Status', 'Action'].map(h => (
                  <th key={h} style={{
                    padding: '12px 20px', textAlign: 'left', fontSize: 12,
                    fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em'
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, i) => (
                <tr key={emp.id} style={{ borderTop: i > 0 ? '1px solid #f3f4f6' : 'none' }}>
                  <td style={{ padding: '14px 20px', color: '#6b7280', fontSize: 13, fontFamily: 'monospace' }}>{emp.employeeCode || '—'}</td>
                  <td style={{ padding: '14px 20px', fontWeight: 600, color: '#111827' }}>{emp.name}</td>
                  <td style={{ padding: '14px 20px', color: '#6b7280', fontSize: 14 }}>{emp.email}</td>
                  <td style={{ padding: '14px 20px', color: '#6b7280', fontSize: 14 }}>{emp.phone || '—'}</td>
                  <td style={{ padding: '14px 20px', color: '#6b7280', fontSize: 14 }}>{emp.department || '—'}</td>
                  <td style={{ padding: '14px 20px' }}>
                    {(() => {
                      const bal     = Number(emp.advanceBalance ?? 0)
                      const sym     = CURRENCY_SYMBOLS[companyCurrency] ?? companyCurrency
                      const empOwes = bal > 0
                      const compOwes = bal < 0
                      return (
                        <div>
                          <span style={{ fontWeight: 700, color: empOwes ? '#d97706' : compOwes ? '#dc2626' : '#059669' }}>
                            {compOwes ? '-' : ''}{sym}{Math.abs(bal).toFixed(2)}
                          </span>
                          {' '}
                          <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 500, background: '#f3f4f6', borderRadius: 4, padding: '1px 5px' }}>
                            {companyCurrency}
                          </span>
                          <div style={{ fontSize: 11, marginTop: 2,
                            color: empOwes ? '#d97706' : compOwes ? '#dc2626' : '#059669', fontWeight: 500 }}>
                            {empOwes ? 'Employee owes company' : compOwes ? 'Company owes employee' : '✓ Settled'}
                          </div>
                        </div>
                      )
                    })()}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <span style={{
                      fontSize: 12, padding: '3px 10px', borderRadius: 99,
                      background: emp.active ? '#d1fae5' : '#f3f4f6',
                      color: emp.active ? '#065f46' : '#6b7280', fontWeight: 600
                    }}>
                      {emp.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => openEdit(emp)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 4,
                          padding: '5px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                          background: '#eff6ff', color: '#2563eb',
                        }}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            await adminApi.toggleEmployeeStatus(emp.id)
                            toast.success(`${emp.name} is now ${emp.active ? 'inactive' : 'active'}`)
                            load()
                          } catch {
                            toast.error('Failed to update status')
                          }
                        }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5,
                          padding: '5px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                          background: emp.active ? '#fef2f2' : '#f0fdf4',
                          color: emp.active ? '#dc2626' : '#16a34a',
                        }}
                      >
                        {emp.active ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        {emp.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editEmp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', margin: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>Edit Employee</h2>
              <button onClick={() => setEditEmp(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Full Name *</label>
                <input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))}
                  style={inputStyle(false)} required />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Phone</label>
                <input value={editForm.phone} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))}
                  placeholder="e.g. +91 9876543210" style={inputStyle(false)} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Department</label>
                <select value={editForm.department} onChange={e => setEditForm(p => ({ ...p, department: e.target.value }))}
                  style={{ ...inputStyle(false), color: editForm.department ? '#111827' : '#9ca3af' }}>
                  <option value="">— Select department —</option>
                  {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Employee ID / Code
                </label>
                <input value={editForm.employeeCode} onChange={e => setEditForm(p => ({ ...p, employeeCode: e.target.value }))}
                  placeholder="e.g. EMP-001"
                  style={{ ...inputStyle(false), fontFamily: 'monospace' }} />
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Currency</label>
                <select value={editForm.currency} onChange={e => setEditForm(p => ({ ...p, currency: e.target.value }))}
                  style={inputStyle(false)}>
                  {CURRENCIES.map(c => (
                    <option key={c} value={c}>{CURRENCY_SYMBOLS[c]} {c}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setEditEmp(null)}
                  style={{ flex: 1, padding: '11px', background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={editSubmitting}
                  style={{ flex: 2, padding: '11px', background: editSubmitting ? '#93c5fd' : '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: editSubmitting ? 'not-allowed' : 'pointer' }}>
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
