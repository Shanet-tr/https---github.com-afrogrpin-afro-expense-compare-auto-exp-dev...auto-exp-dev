import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, RefreshControl } from 'react-native'
import { adminApi } from '../services/api'

export default function AdminHomeScreen() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [filter, setFilter] = useState('PENDING')
  const [comments, setComments] = useState<Record<number, string>>({})
  const [refreshing, setRefreshing] = useState(false)

  const load = async () => {
    const [expRes, statsRes] = await Promise.all([
      adminApi.getAllExpenses(filter),
      adminApi.getStats()
    ])
    setExpenses(expRes.data)
    setStats(statsRes.data)
  }

  useEffect(() => { load() }, [filter])

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const review = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    try {
      await adminApi.reviewExpense(id, { status, comment: comments[id] })
      Alert.alert('Done', `Expense ${status.toLowerCase()}`)
      setExpenses(prev => prev.filter(e => e.id !== id))
    } catch {
      Alert.alert('Error', 'Review failed')
    }
  }

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      {stats && (
        <View style={styles.statsRow}>
          {[
            { label: 'Pending', value: stats.pendingExpenses, color: '#f59e0b' },
            { label: 'Approved', value: stats.approvedExpenses, color: '#10b981' },
            { label: 'Rejected', value: stats.rejectedExpenses, color: '#ef4444' },
          ].map(({ label, value, color }) => (
            <View key={label} style={[styles.statCard, { borderTopColor: color, borderTopWidth: 3 }]}>
              <Text style={[styles.statNum, { color }]}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map(s => (
          <TouchableOpacity key={s} onPress={() => setFilter(s)}
            style={[styles.chip, filter === s && styles.chipActive]}>
            <Text style={[styles.chipText, filter === s && styles.chipTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {expenses.map(exp => (
        <View key={exp.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{exp.title}</Text>
              <Text style={styles.cardSub}>{exp.employeeName} · {exp.category?.replace('_', ' ')} · {exp.expenseDate}</Text>
              {exp.vendorName && <Text style={styles.cardMeta}>Vendor: {exp.vendorName}</Text>}
            </View>
            <Text style={styles.cardAmount}>₹{exp.amount}</Text>
          </View>

          {exp.status === 'PENDING' && (
            <View>
              <TextInput
                style={styles.commentInput}
                placeholder="Comment (optional)..."
                value={comments[exp.id] || ''}
                onChangeText={t => setComments(prev => ({ ...prev, [exp.id]: t }))}
              />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.approveBtn} onPress={() => review(exp.id, 'APPROVED')}>
                  <Text style={styles.actionText}>✓ Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => review(exp.id, 'REJECTED')}>
                  <Text style={styles.actionText}>✕ Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  statsRow: { flexDirection: 'row', padding: 16, gap: 10 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 10, padding: 12, alignItems: 'center', elevation: 2 },
  statNum: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  chip: { marginRight: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { fontSize: 12, color: '#6b7280' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  card: { marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff', borderRadius: 14, padding: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  cardSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  cardMeta: { fontSize: 12, color: '#9ca3af', marginTop: 1 },
  cardAmount: { fontSize: 18, fontWeight: '800', color: '#111827', marginLeft: 8 },
  commentInput: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, marginBottom: 10, color: '#374151' },
  actionRow: { flexDirection: 'row', gap: 10 },
  approveBtn: { flex: 1, backgroundColor: '#059669', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: '#dc2626', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
