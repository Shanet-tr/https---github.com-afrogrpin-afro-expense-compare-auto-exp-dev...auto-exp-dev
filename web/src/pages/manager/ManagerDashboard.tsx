import React, { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'
import AdminHome from '../admin/AdminHome'
import AdminExpenses from '../admin/AdminExpenses'
import Notifications from '../Notifications'
import Profile from '../employee/Profile'

export default function ManagerDashboard() {
  const { user } = useAuth()
  const { addNotification } = useNotifications()

  useEffect(() => {
    if (!user) return
    connectWebSocket(
      (newExp) => {
        const msg = `New expense: ${newExp.title} (₹${newExp.amount})`
        toast(msg, { icon: '📋' })
        addNotification({ title: 'New Expense', message: msg, type: 'expense' })
      },
      (update) => {
        addNotification({ title: 'Expense Reviewed', message: `Expense ${update.title} was ${update.status?.toLowerCase()}`, type: 'expense' })
      },
      () => {},
      user.email,
      user.role
    )
    return () => disconnectWebSocket()
  }, [user?.email])

  return (
    <Layout>
      <Routes>
        <Route index         element={<AdminHome />} />
        <Route path="expenses"      element={<AdminExpenses />} />
        <Route path="profile"       element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Routes>
    </Layout>
  )
}
