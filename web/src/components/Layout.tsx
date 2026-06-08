import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import {
  LayoutDashboard, Receipt, Wallet, BarChart3, Users, Building2,
  LogOut, Menu, X, Bell, FolderOpen, CalendarDays, User, Palette, Settings,
  ArrowLeftRight, Tag,
} from 'lucide-react'
import ThemeCustomizer from './ThemeCustomizer'
import BrandLogo from './BrandLogo'

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout }         = useAuth()
  const { unreadCount }          = useNotifications()
  const navigate                 = useNavigate()
  const [sidebarOpen, setSidebarOpen]       = useState(false)
  const [customizerOpen, setCustomizerOpen] = useState(false)

  const isAdmin   = user?.role === 'ADMIN'
  const isManager = user?.role === 'MANAGER'

  const navItems = isAdmin
    ? [
        { to: '/admin',              icon: LayoutDashboard, label: 'Dashboard',       end: true },
        { to: '/admin/expenses',     icon: Receipt,         label: 'Expenses' },
        { to: '/admin/advance',      icon: Wallet,          label: 'Advance Payments' },
        { to: '/admin/settlements',  icon: ArrowLeftRight,  label: 'Settlements' },
        { to: '/admin/reports',      icon: BarChart3,       label: 'Reports' },
        { to: '/admin/employees',    icon: Users,           label: 'Employees' },
        { to: '/admin/departments',  icon: Building2,       label: 'Departments' },
        { to: '/admin/categories',   icon: Tag,             label: 'Categories' },
        { to: '/admin/events',       icon: CalendarDays,    label: 'Events' },
        { to: '/admin/profile',      icon: User,            label: 'Profile' },
      ]
    : isManager
    ? [
        { to: '/manager',               icon: LayoutDashboard, label: 'Dashboard',     end: true },
        { to: '/manager/expenses',      icon: Receipt,         label: 'Expenses' },
        { to: '/manager/profile',       icon: User,            label: 'Profile' },
        { to: '/manager/notifications', icon: Bell,            label: 'Notifications' },
      ]
    : [
        { to: '/employee',          icon: LayoutDashboard, label: 'Dashboard',   end: true },
        { to: '/employee/expenses', icon: Receipt,         label: 'My Expenses' },
        { to: '/employee/new',      icon: Receipt,         label: 'New Expense' },
        { to: '/employee/advances', icon: Wallet,          label: 'Cash in Hand' },
        { to: '/employee/profile',  icon: User,            label: 'Profile' },
      ]

  const notifPath = isAdmin
    ? '/admin/notifications'
    : isManager
    ? '/manager/notifications'
    : '/employee/notifications'

  return (
    <div className="flex h-screen" style={{ backgroundColor: 'var(--theme-bg)' }}>

      {/* ── Sidebar ───────────────────────────────────── */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 w-64 border-r flex flex-col',
          'transform transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0 lg:static lg:inset-auto',
        ].join(' ')}
        style={{
          backgroundColor: 'var(--theme-sidebar)',
          borderRightColor: 'var(--theme-border)',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center justify-between h-16 px-5 shrink-0 border-b"
          style={{ borderBottomColor: 'var(--theme-border)' }}
        >
          <BrandLogo markSize={34} />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded p-1 transition-opacity hover:opacity-70"
            style={{ color: 'var(--theme-sidebar-text-muted)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="themed-nav-item"
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div
          className="shrink-0 p-4 border-t"
          style={{
            backgroundColor: 'var(--theme-sidebar)',
            borderTopColor: 'var(--theme-border)',
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))',
                color: '#fff',
              }}
            >
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--theme-sidebar-text)' }}>
                {user?.name}
              </p>
              <p className="text-xs capitalize" style={{ color: 'var(--theme-sidebar-text-muted)' }}>
                {user?.role?.toLowerCase()}
              </p>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="flex items-center gap-2 text-xs w-full rounded-lg px-2 py-1.5 transition-colors"
            style={{ color: 'var(--theme-sidebar-text-muted)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.1)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--theme-sidebar-text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = '' }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ backgroundColor: 'var(--theme-overlay)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main content ──────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header
          className="h-16 border-b flex items-center justify-between px-5 shrink-0"
          style={{
            backgroundColor: 'var(--theme-header)',
            borderBottomColor: 'var(--theme-border)',
          }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden rounded-lg p-1.5 transition-opacity hover:opacity-70"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-3 ml-auto">
            {!isAdmin && (
              <div className="text-sm hidden sm:block" style={{ color: 'var(--theme-text-muted)' }}>
                Balance:{' '}
                <span className="font-bold" style={{ color: 'var(--theme-success)' }}>
                  ₹{user?.advanceBalance?.toFixed(2) ?? '0.00'}
                </span>
              </div>
            )}

            {/* Palette — theme customizer toggle */}
            <button
              onClick={() => setCustomizerOpen(v => !v)}
              title="Theme Customizer"
              className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
              style={{
                backgroundColor: customizerOpen ? `rgba(var(--theme-primary-rgb),0.15)` : 'transparent',
                color: customizerOpen ? 'var(--theme-primary)' : 'var(--theme-text-muted)',
                border: customizerOpen ? `1px solid rgba(var(--theme-primary-rgb),0.3)` : '1px solid transparent',
              }}
            >
              <Palette size={18} />
            </button>

            {/* Notifications bell */}
            <NavLink
              to={notifPath}
              className="relative w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 text-white rounded-full flex items-center justify-center font-bold"
                  style={{
                    backgroundColor: 'var(--theme-danger)',
                    minWidth: 16, height: 16, fontSize: 9,
                    padding: '0 3px',
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        {/* Page content */}
        <main
          className="flex-1 overflow-auto p-5 lg:p-6"
          style={{ backgroundColor: 'var(--theme-bg)' }}
        >
          {children}
        </main>
      </div>

      {/* Theme Customizer panel */}
      <ThemeCustomizer isOpen={customizerOpen} onClose={() => setCustomizerOpen(false)} />
    </div>
  )
}
