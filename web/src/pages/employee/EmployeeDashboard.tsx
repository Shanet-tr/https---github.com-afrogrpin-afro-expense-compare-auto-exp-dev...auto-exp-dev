import React, { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'
import EmployeeHome from './EmployeeHome'
import MyExpenses from './MyExpenses'
import NewExpense from './NewExpense'
import CashInHand from './CashInHand'
import Documents from './Documents'
import Profile from './Profile'
import Notifications from '../Notifications'

export default function EmployeeDashboard() {
  const { user, updateBalance } = useAuth()
  const { addNotification } = useNotifications()

  useEffect(() => {
    if (!user) return
    const client = connectWebSocket(
      () => {},
      (update) => {
        const msg = `Expense "${update.title}" has been ${update.status.toLowerCase()}`
        toast.success(msg)
        addNotification({ title: 'Expense Update', message: msg, type: 'expense' })
      },
      (adv) => {
        if (adv.type === 'OVERSPEND') {
          const msg = `You have exceeded your advance by ₹${adv.amount}. Please settle with admin.`
          toast.error(msg, { duration: 8000 })
          if (adv.balance !== undefined) updateBalance(adv.balance)
          addNotification({ title: 'Overspend Alert', message: msg, type: 'advance' })
        } else if (adv.type === 'DEBT_SETTLED') {
          const msg = `Your outstanding debt of ₹${adv.amount} has been written off by admin.`
          toast.success(msg, { duration: 6000 })
          addNotification({ title: 'Debt Written Off', message: msg, type: 'advance' })
        } else if (adv.type === 'SETTLEMENT') {
          const msg = `Your advance balance of ₹${adv.amount} has been settled by admin.`
          toast.success(msg, { duration: 6000 })
          if (adv.balance !== undefined) updateBalance(adv.balance)
          addNotification({ title: 'Balance Settled', message: msg, type: 'advance' })
        } else if (adv.type === 'PENDING_ACK') {
          const msg = `You have received an advance of ₹${adv.amount}. Please go to Cash in Hand and submit your acknowledgement proof.`
          toast.success(msg, { duration: 8000 })
          addNotification({ title: 'Advance Received – Action Required', message: msg, type: 'advance' })
        } else if (adv.type === 'ACK_APPROVED') {
          const msg = `Your acknowledgement was approved! ₹${adv.amount} has been added to your cash in hand.`
          toast.success(msg, { duration: 6000 })
          if (adv.balance !== undefined) updateBalance(adv.balance)
          addNotification({ title: 'Acknowledgement Approved', message: msg, type: 'advance' })
        } else if (adv.type === 'ACK_REJECTED') {
          const msg = `Your acknowledgement was rejected by admin. Reason: ${adv.reason || 'No reason provided'}. Please re-submit with correct proof.`
          toast.error(msg, { duration: 10000 })
          addNotification({ title: 'Acknowledgement Rejected', message: msg, type: 'advance' })
        } else {
          const msg = `Advance of ₹${adv.amount} added to your account!`
          toast.success(msg)
          if (adv.balance !== undefined) updateBalance(adv.balance)
          addNotification({ title: 'Advance Received', message: msg, type: 'advance' })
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
        <Route index element={<EmployeeHome />} />
        <Route path="expenses" element={<MyExpenses />} />
        <Route path="new" element={<NewExpense />} />
        <Route path="advances" element={<CashInHand />} />
        <Route path="documents" element={<Documents />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Routes>
    </Layout>
  )
}
