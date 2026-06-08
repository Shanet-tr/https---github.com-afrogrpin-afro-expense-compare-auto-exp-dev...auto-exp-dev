import React from 'react'
import { useNotifications } from '../context/NotificationContext'
import { Bell, CheckCheck, Receipt, Wallet, Info } from 'lucide-react'

const TYPE_ICONS: Record<string, React.ReactNode> = {
  expense: <Receipt size={16} className="text-blue-600" />,
  advance: <Wallet size={16} className="text-green-600" />,
  info: <Info size={16} className="text-gray-500" />,
}

export default function Notifications() {
  const { notifications, markAllRead, markRead, unreadCount } = useNotifications()

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline font-medium">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Bell size={48} className="mx-auto mb-3 opacity-30" />
          <p>No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                n.read ? 'bg-white border-gray-200' : 'bg-blue-50 border-blue-100'
              }`}
            >
              <div className="mt-0.5 w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center shrink-0">
                {TYPE_ICONS[n.type]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-semibold ${n.read ? 'text-gray-800' : 'text-gray-900'}`}>{n.title}</p>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
                </div>
                <p className="text-sm text-gray-500 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.time).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
