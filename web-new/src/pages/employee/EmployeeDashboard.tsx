import React, { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket'
import { useAuth } from '../../context/AuthContext'
import EmployeeHome from './EmployeeHome'
import MyExpenses from './MyExpenses'
import NewExpense from './NewExpense'
import CashInHand from './CashInHand'

export default function EmployeeDashboard() {
  const { user, updateBalance } = useAuth()
  const [notifications, setNotifications] = useState(0)

  useEffect(() => {
    if (!user) return
    const client = connectWebSocket(
      () => {},
      (update) => {
        toast.success(`Expense "${update.title}" has been ${update.status.toLowerCase()}`)
        setNotifications(n => n + 1)
      },
      (adv) => {
        toast.success(`Advance of ₹${adv.amount} added to your account!`)
        updateBalance(adv.balance)
      },
      user.email,
      user.role
    )
    return () => disconnectWebSocket()
  }, [user?.email])

  return (
    <Layout notifications={notifications}>
      <Routes>
        <Route index element={<EmployeeHome />} />
        <Route path="expenses" element={<MyExpenses />} />
        <Route path="new" element={<NewExpense />} />
        <Route path="advances" element={<CashInHand />} />
      </Routes>
    </Layout>
  )
}
