import React, { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

export default function AdminAdvance() {
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    adminApi.getEmployees().then(r => setEmployees(r.data))
  }, [])

  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      await adminApi.addAdvance(data)
      toast.success('Advance payment added!')
      reset()
      adminApi.getEmployees().then(r => setEmployees(r.data))
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add advance')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Advance Payments</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Add Advance to Employee</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
            <select {...register('employeeId', { required: true })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">Select employee</option>
              {employees.map(e => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.email}) — Balance: ₹{e.advanceBalance?.toFixed(2)}
                </option>
              ))}
            </select>
            {errors.employeeId && <p className="text-red-500 text-xs mt-1">Required</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹) *</label>
            <input {...register('amount', { required: true, min: 1 })}
              type="number" step="0.01"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="e.g. 5000" />
            {errors.amount && <p className="text-red-500 text-xs mt-1">Valid amount required</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
            <input {...register('note')}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Reason for advance..." />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition disabled:opacity-60">
            {loading ? 'Adding...' : 'Add Advance'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Employee Balances</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {employees.map(emp => (
            <div key={emp.id} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="font-medium text-gray-800">{emp.name}</p>
                <p className="text-sm text-gray-400">{emp.department || emp.email}</p>
              </div>
              <p className="font-semibold text-green-600">₹{emp.advanceBalance?.toFixed(2) ?? '0.00'}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
