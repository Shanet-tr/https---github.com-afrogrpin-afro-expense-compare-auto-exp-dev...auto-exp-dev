import React, { useEffect, useState } from 'react'
import { departmentApi } from '../../services/api'
import { Building2, Plus, Pencil, Trash2, X, Check } from 'lucide-react'
import toast from 'react-hot-toast'

type Department = { id: number; name: string; description: string }

const emptyForm = { name: '', description: '' }

export default function AdminDepartments() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<{ name?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    departmentApi.getAll()
      .then(r => setDepartments(r.data))
      .catch(() => toast.error('Failed to load departments'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const validate = () => {
    const errs: { name?: string } = {}
    if (!form.name.trim()) errs.name = 'Department name is required'
    else if (form.name.trim().length > 100) errs.name = 'Name must be at most 100 characters'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const openAdd = () => {
    setEditId(null)
    setForm(emptyForm)
    setErrors({})
    setShowForm(true)
  }

  const openEdit = (dept: Department) => {
    setEditId(dept.id)
    setForm({ name: dept.name, description: dept.description || '' })
    setErrors({})
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      if (editId !== null) {
        await departmentApi.update(editId, form)
        toast.success('Department updated')
      } else {
        await departmentApi.create(form)
        toast.success('Department added')
      }
      setShowForm(false)
      setForm(emptyForm)
      setEditId(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save department')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (dept: Department) => {
    if (!window.confirm(`Delete department "${dept.name}"? Employees in this department will not be removed.`)) return
    try {
      await departmentApi.remove(dept.id)
      toast.success('Department deleted')
      load()
    } catch {
      toast.error('Failed to delete department')
    }
  }

  const inputClass = (hasError: boolean) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${
      hasError ? 'border-red-400 bg-red-50' : 'border-gray-300'
    }`

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Departments</h1>
        <button
          onClick={openAdd}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px',
            background: '#2563eb', color: '#fff', border: 'none', borderRadius: 10,
            fontSize: 14, fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Plus size={16} /> Add Department
        </button>
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 32, width: '100%',
            maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', margin: 16
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>
                {editId !== null ? 'Edit Department' : 'New Department'}
              </h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Department Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  className={inputClass(!!errors.name)}
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Engineering"
                  maxLength={100}
                />
                {errors.name && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.name}</p>}
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Description
                </label>
                <textarea
                  className={inputClass(false)}
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Optional description"
                  rows={3}
                  maxLength={255}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  style={{
                    flex: 1, padding: '10px', background: '#f3f4f6', color: '#374151',
                    border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 2, padding: '10px', background: submitting ? '#93c5fd' : '#2563eb',
                    color: '#fff', border: 'none', borderRadius: 8, fontSize: 14,
                    fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                  }}
                >
                  <Check size={15} />
                  {submitting ? 'Saving...' : editId !== null ? 'Update' : 'Add Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Department List */}
      {loading ? (
        <p style={{ textAlign: 'center', color: '#9ca3af', padding: '40px 0' }}>Loading...</p>
      ) : departments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>
          <Building2 size={48} style={{ margin: '0 auto 12px', opacity: 0.3, display: 'block' }} />
          <p>No departments yet. Click "Add Department" to create one.</p>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: '#f9fafb' }}>
              <tr>
                {['#', 'Name', 'Description', 'Actions'].map(h => (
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
              {departments.map((dept, i) => (
                <tr key={dept.id} style={{ borderTop: i > 0 ? '1px solid #f3f4f6' : 'none' }}>
                  <td style={{ padding: '14px 20px', color: '#9ca3af', fontSize: 13 }}>{i + 1}</td>
                  <td style={{ padding: '14px 20px', fontWeight: 600, color: '#111827' }}>{dept.name}</td>
                  <td style={{ padding: '14px 20px', color: '#6b7280', fontSize: 14 }}>{dept.description || '—'}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => openEdit(dept)}
                        style={{
                          padding: '6px 12px', background: '#eff6ff', color: '#2563eb',
                          border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600,
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4
                        }}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(dept)}
                        style={{
                          padding: '6px 12px', background: '#fef2f2', color: '#dc2626',
                          border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600,
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
