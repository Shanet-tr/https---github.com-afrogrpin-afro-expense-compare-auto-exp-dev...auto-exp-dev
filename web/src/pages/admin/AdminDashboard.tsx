import React, { useEffect } from 'react'
import { CURRENCY_SYMBOLS } from '../../services/currency'
import { Routes, Route } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'
import AdminHome from './AdminHome'
import AdminExpenses from './AdminExpenses'
import AdminAdvance from './AdminAdvance'
import AdminReports from './AdminReports'
import AdminEmployees from './AdminEmployees'
import AdminDepartments from './AdminDepartments'
import AdminDocuments from './AdminDocuments'
import AdminEvents from './AdminEvents'
import AdminSettlement from './AdminSettlement'
import AdminCategories from './AdminCategories'
import Notifications from '../Notifications'
import Profile from '../employee/Profile'

export default function AdminDashboard() {
  const { user } = useAuth()
  const { addNotification } = useNotifications()

  useEffect(() => {
    if (!user) return
    connectWebSocket(
      (newExp) => {
        const cur = newExp.companyCurrency ?? ''
        const sym = cur ? (CURRENCY_SYMBOLS[cur] ?? cur) : ''
        const msg = `New expense: ${newExp.title} (${sym}${newExp.amount}${cur ? ' ' + cur : ''})`
        toast(msg, { icon: '📋' })
        addNotification({ title: 'New Expense', message: msg, type: 'expense' })
      },
      (update) => {
        addNotification({ title: 'Expense Reviewed', message: `Expense ${update.title} was ${update.status?.toLowerCase()}`, type: 'expense' })
      },
      (adv: any) => {
        if (adv.type === 'ACK_SUBMITTED') {
          const cur = adv.currency ?? ''
          const sym = cur ? (CURRENCY_SYMBOLS[cur] ?? cur) : ''
          const msg = `${adv.employeeName} submitted acknowledgement proof for ${sym}${adv.amount}${cur ? ' ' + cur : ''} advance`
          toast(msg, { icon: '📎' })
          addNotification({ title: 'Acknowledgement Submitted', message: msg, type: 'advance' })
        } else {
          const cur = adv.currency ?? ''
          const sym = cur ? (CURRENCY_SYMBOLS[cur] ?? cur) : ''
          const msg = `${adv.employeeName} requested ${sym}${adv.amount}${cur ? ' ' + cur : ''} advance`
          toast(msg, { icon: '💰' })
          addNotification({ title: 'Advance Request', message: msg, type: 'advance' })
        }
      },
      user.email,
      user.role
    )
    return () => disconnectWebSocket()
  }, [user?.email])

  return (
    <Layout>
      <Routes>
        <Route index element={<AdminHome />} />
        <Route path="expenses"    element={<AdminExpenses />} />
        <Route path="advance"     element={<AdminAdvance />} />
        <Route path="reports"     element={<AdminReports />} />
        <Route path="employees"   element={<AdminEmployees />} />
        <Route path="departments" element={<AdminDepartments />} />
        <Route path="documents"   element={<AdminDocuments />} />
        <Route path="events"      element={<AdminEvents />} />
        <Route path="settlements" element={<AdminSettlement />} />
        <Route path="categories"  element={<AdminCategories />} />
        <Route path="profile"     element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Routes>
    </Layout>
  )
}
