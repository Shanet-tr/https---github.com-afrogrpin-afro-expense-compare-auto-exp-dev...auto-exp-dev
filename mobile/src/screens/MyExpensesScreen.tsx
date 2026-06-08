import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native'
import { expenseApi } from '../services/api'

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING:  { bg: '#fef9c3', text: '#92400e' },
  APPROVED: { bg: '#d1fae5', text: '#065f46' },
  REJECTED: { bg: '#fee2e2', text: '#991b1b' },
}

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED']

export default function MyExpensesScreen({ navigation }: any) {
  const [expenses, setExpenses] = useState<any[]>([])
  const [filter, setFilter]     = useState('ALL')
  const [loading, setLoading]   = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)
    try {
      const res = await expenseApi.getMyExpenses()
      setExpenses(res.data)
    } catch {
      Alert.alert('Error', 'Failed to load expenses')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [])

  const filtered = filter === 'ALL' ? expenses : expenses.filter(e => e.status === filter)

  const handleDelete = (id: number) => {
    Alert.alert('Delete Expense', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await expenseApi.deleteExpense(id)
            setExpenses(prev => prev.filter(e => e.id !== id))
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete')
          }
        },
      },
    ])
  }

  const renderItem = ({ item: exp }: any) => {
    const sc = STATUS_COLORS[exp.status] ?? STATUS_COLORS.PENDING
    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{exp.title}</Text>
            <Text style={styles.sub}>{exp.category?.replace('_', ' ')} · {exp.expenseDate}</Text>
            {exp.eventName && <Text style={styles.event}>📅 {exp.eventName}</Text>}
            {exp.adminComment && (
              <Text style={styles.comment}>"{exp.adminComment}"</Text>
            )}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.amount}>₹{Number(exp.amount).toFixed(2)}</Text>
            {exp.originalCurrency && exp.originalCurrency !== 'INR' && (
              <Text style={styles.origAmount}>
                {exp.originalCurrency} {Number(exp.originalAmount).toFixed(2)}
              </Text>
            )}
            <View style={[styles.badge, { backgroundColor: sc.bg }]}>
              <Text style={[styles.badgeText, { color: sc.text }]}>{exp.status}</Text>
            </View>
          </View>
        </View>
        {exp.status === 'PENDING' && (
          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(exp.id)}>
            <Text style={styles.deleteBtnText}>🗑 Delete</Text>
          </TouchableOpacity>
        )}
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Filter chips */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f)}
            style={[styles.chip, filter === f && styles.chipActive]}>
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#2563eb" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={e => String(e.id)}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <Text style={styles.empty}>No {filter === 'ALL' ? '' : filter.toLowerCase()} expenses</Text>
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f9fafb' },
  filterRow:    { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip:         { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  chipActive:   { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText:     { fontSize: 12, color: '#6b7280', fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  card:         { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardRow:      { flexDirection: 'row', gap: 12 },
  title:        { fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 3 },
  sub:          { fontSize: 12, color: '#6b7280' },
  event:        { fontSize: 11, color: '#7c3aed', marginTop: 3 },
  comment:      { fontSize: 11, color: '#6b7280', fontStyle: 'italic', marginTop: 3 },
  amount:       { fontSize: 16, fontWeight: '700', color: '#111827' },
  origAmount:   { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  badge:        { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText:    { fontSize: 10, fontWeight: '600' },
  deleteBtn:    { marginTop: 10, borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 10, alignItems: 'center' },
  deleteBtnText:{ fontSize: 13, color: '#dc2626', fontWeight: '500' },
  empty:        { textAlign: 'center', color: '#9ca3af', paddingTop: 60, fontSize: 15 },
})
