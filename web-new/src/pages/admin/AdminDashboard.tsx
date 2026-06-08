import React, { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket'
import { useAuth } from '../../context/AuthContext'
import AdminHome from './AdminHome'
import AdminExpenses from './AdminExpenses'
import AdminAdvance from './AdminAdvance'
import AdminReports from './AdminReports'
import AdminEmployees from './AdminEmployees'
import AdminDepartments from './AdminDepartments'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState(0)

  useEffect(() => {
    if (!user) return
    connectWebSocket(
      (newExp) => {
        toast(`New expense: ${newExp.title} (₹${newExp.amount})`, { icon: '📋' })
        setNotifications(n => n + 1)
      },
      () => setNotifications(n => n + 1),
      () => {},
      user.email,
      user.role
    )
    return () => disconnectWebSocket()
  }, [user?.email])

  return (
    <Layout notifications={notifications}>
      <Routes>
        <Route index element={<AdminHome />} />
        <Route path="expenses" element={<AdminExpenses />} />
        <Route path="advance" element={<AdminAdvance />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="employees" element={<AdminEmployees />} />
        <Route path="departments" element={<AdminDepartments />} />
      </Routes>
    </Layout>
  )
}
