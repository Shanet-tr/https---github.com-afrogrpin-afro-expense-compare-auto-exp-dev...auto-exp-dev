import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, Receipt, Wallet, BarChart3, Users, Building2, LogOut, Menu, X, Bell } from 'lucide-react'
import clsx from 'clsx'
import BrandLogo from './BrandLogo'

interface LayoutProps {
  children: React.ReactNode
  notifications?: number
}

export default function Layout({ children, notifications = 0 }: LayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const isAdmin = user?.role === 'ADMIN'

  const navItems = isAdmin
    ? [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/admin/expenses', icon: Receipt, label: 'Expenses' },
        { to: '/admin/advance', icon: Wallet, label: 'Advance Payments' },
        { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
        { to: '/admin/employees', icon: Users, label: 'Employees' },
        { to: '/admin/departments', icon: Building2, label: 'Departments' },
      ]
    : [
        { to: '/employee', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/employee/expenses', icon: Receipt, label: 'My Expenses' },
        { to: '/employee/new', icon: Receipt, label: 'New Expense' },
        { to: '/employee/advances', icon: Wallet, label: 'Cash in Hand' },
      ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0 lg:static lg:inset-auto'
      )}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <BrandLogo markSize={34} />
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X size={20} />
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition',
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role?.toLowerCase()}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 transition w-full">
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-4 ml-auto">
            {!isAdmin && (
              <div className="text-sm text-gray-600">
                Balance: <span className="font-semibold text-green-600">
                  ₹{user?.advanceBalance?.toFixed(2) ?? '0.00'}
                </span>
              </div>
            )}
            {notifications > 0 && (
              <div className="relative">
                <Bell size={20} className="text-gray-600" />
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {notifications}
                </span>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
