import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { expenseApi } from '../services/api'

const STATUS_COLORS: Record<string, object> = {
  PENDING: { backgroundColor: '#fef3c7', color: '#92400e' },
  APPROVED: { backgroundColor: '#d1fae5', color: '#065f46' },
  REJECTED: { backgroundColor: '#fee2e2', color: '#991b1b' },
}

export default function HomeScreen({ navigation }: any) {
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState<any>(null)
  const [recent, setRecent] = useState<any[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const load = async () => {
    const u = await AsyncStorage.getItem('user')
    if (u) setUser(JSON.parse(u))
    const [statsRes, expRes] = await Promise.all([expenseApi.getMyStats(), expenseApi.getMyExpenses()])
    setStats(statsRes.data)
    setRecent(expRes.data.slice(0, 5))
  }

  useEffect(() => { load() }, [])

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0]} 👋</Text>
        <View style={styles.balanceBadge}>
          <Text style={styles.balanceLabel}>Cash in Hand</Text>
          <Text style={styles.balanceValue}>₹{stats?.advanceBalance?.toFixed(2) ?? '0.00'}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <StatCard label="Approved" value={`₹${stats?.approvedAmount?.toFixed(2) ?? '0'}`} color="#10b981" />
        <StatCard label="Pending" value={`₹${stats?.pendingAmount?.toFixed(2) ?? '0'}`} color="#f59e0b" />
      </View>

      <TouchableOpacity style={styles.newBtn} onPress={() => navigation.navigate('NewExpense')}>
        <Text style={styles.newBtnText}>+ New Expense</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Recent Expenses</Text>
      {recent.map(exp => (
        <View key={exp.id} style={styles.expenseCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.expenseTitle}>{exp.title}</Text>
            <Text style={styles.expenseMeta}>{exp.category?.replace('_', ' ')} · {exp.expenseDate}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.expenseAmount}>₹{exp.amount}</Text>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[exp.status]?.backgroundColor as string }]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[exp.status]?.color as string }]}>{exp.status}</Text>
            </View>
          </View>
        </View>
      ))}
    </ScrollView>
  )
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { backgroundColor: '#2563eb', padding: 20, paddingTop: 48 },
  greeting: { color: '#bfdbfe', fontSize: 15 },
  balanceBadge: { marginTop: 4 },
  balanceLabel: { color: '#93c5fd', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 32, fontWeight: '700' },
  statsRow: { flexDirection: 'row', padding: 16, gap: 12 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  statLabel: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '700' },
  newBtn: { marginHorizontal: 16, backgroundColor: '#2563eb', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 20 },
  newBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', paddingHorizontal: 16, marginBottom: 12 },
  expenseCard: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 8, borderRadius: 12, padding: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
  expenseTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  expenseMeta: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  expenseAmount: { fontSize: 15, fontWeight: '700', color: '#111827' },
  statusBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  statusText: { fontSize: 10, fontWeight: '600' },
})
