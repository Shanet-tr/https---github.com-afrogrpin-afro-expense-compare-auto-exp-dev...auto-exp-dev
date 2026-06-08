import React, { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import toast from 'react-hot-toast'
import { CalendarDays, Trash2 } from 'lucide-react'

export default function AdminEvents() {
  const [events, setEvents] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    adminApi.getAllEvents()
      .then(r => setEvents(r.data))
      .catch(() => toast.error('Failed to load events'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (name: string) => {
    if (!confirm(`Delete event "${name}"? Expenses linked to this event will not be removed.`)) return
    try {
      await adminApi.deleteEvent(name)
      toast.success('Event deleted')
      load()
    } catch {
      toast.error('Failed to delete event')
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Events / Trips</h1>

      {loading ? (
        <p className="text-gray-400 text-center py-10">Loading...</p>
      ) : events.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <CalendarDays size={48} className="mx-auto mb-3 opacity-30" />
          <p>No events yet. Employees create events when submitting expenses.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{events.length} Events</p>
          </div>
          <div className="divide-y divide-gray-100">
            {events.map(ev => (
              <div key={ev} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <CalendarDays size={16} className="text-purple-500" />
                  <span className="font-medium text-gray-800">{ev}</span>
                </div>
                <button
                  onClick={() => handleDelete(ev)}
                  className="p-1.5 text-gray-400 hover:text-red-500 transition rounded-lg hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
