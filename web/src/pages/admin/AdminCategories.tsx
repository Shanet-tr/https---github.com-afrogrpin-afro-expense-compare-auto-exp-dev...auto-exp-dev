import React, { useEffect, useState } from 'react'
import { categoryApi } from '../../services/api'
import { Plus, Trash2, Tag } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AdminCategories() {
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([])
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<number | null>(null)

  const load = () => categoryApi.getAll().then(r => setCategories(r.data)).catch(() => {})

  useEffect(() => { load() }, [])

  const handleAdd = async () => {
    const name = newName.trim().toUpperCase().replace(/\s+/g, '_')
    if (!name) return toast.error('Enter a category name')
    setAdding(true)
    try {
      await categoryApi.create(name)
      toast.success(`Category "${name}" created`)
      setNewName('')
      load()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create category')
    } finally {
      setAdding(false)
    }
  }

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete category "${name}"? Existing expenses with this category will keep the label.`)) return
    setDeleting(id)
    try {
      await categoryApi.remove(id)
      toast.success('Category deleted')
      load()
    } catch {
      toast.error('Delete failed')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Expense Categories</h1>

      {/* Add new */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <h2 className="font-semibold text-gray-800 mb-3">Add New Category</h2>
        <div className="flex gap-3">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="e.g. Client Entertainment"
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
          />
          <button
            onClick={handleAdd}
            disabled={adding || !newName.trim()}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60"
          >
            <Plus size={16} /> {adding ? 'Adding...' : 'Add'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">Name will be saved in UPPER_SNAKE_CASE automatically.</p>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-700">{categories.length} categories</p>
        </div>
        {categories.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Tag size={32} className="mx-auto mb-2 opacity-30" />
            <p>No categories yet</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {categories.map(cat => (
              <li key={cat.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Tag size={14} className="text-blue-600" />
                  </span>
                  <span className="font-medium text-gray-800">{cat.name.replace(/_/g, ' ')}</span>
                  <span className="text-xs text-gray-400 font-mono">{cat.name}</span>
                </div>
                <button
                  onClick={() => handleDelete(cat.id, cat.name)}
                  disabled={deleting === cat.id}
                  className="p-2 text-gray-400 hover:text-red-500 transition rounded-lg hover:bg-red-50 disabled:opacity-40"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
