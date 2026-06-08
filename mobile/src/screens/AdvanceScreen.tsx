import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { expenseApi } from '../services/api'

export default function AdvanceScreen() {
  const [user, setUser] = useState<any>(null)
  const [advances, setAdvances] = useState<any[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const load = async () => {
    const u = await AsyncStorage.getItem('user')
    if (u) setUser(JSON.parse(u))
    const res = await expenseApi.getAdvances()
    setAdvances(res.data)
  }

  useEffect(() => { load() }, [])

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }} />}>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceAmount}>₹{user?.advanceBalance?.toFixed(2) ?? '0.00'}</Text>
      </View>

      <Text style={styles.sectionTitle}>Transaction History</Text>
      {advances.map((adv: any) => (
        <View key={adv.id} style={styles.txRow}>
          <View>
            <Text style={styles.txTitle}>{adv.type === 'CREDIT' ? '↑ Advance Added' : '↓ Expense Deducted'}</Text>
            <Text style={styles.txNote}>{adv.note || 'No note'} · {adv.createdAt?.slice(0, 10)}</Text>
          </View>
          <Text style={[styles.txAmount, { color: adv.type === 'CREDIT' ? '#059669' : '#dc2626' }]}>
            {adv.type === 'CREDIT' ? '+' : '-'}₹{adv.amount}
          </Text>
        </View>
      ))}
      {advances.length === 0 && <Text style={styles.empty}>No transactions yet</Text>}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  balanceCard: { margin: 16, backgroundColor: '#2563eb', borderRadius: 16, padding: 24 },
  balanceLabel: { color: '#bfdbfe', fontSize: 14 },
  balanceAmount: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', paddingHorizontal: 16, marginBottom: 12 },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 8, padding: 14, borderRadius: 12, elevation: 1 },
  txTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  txNote: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: '700' },
  empty: { textAlign: 'center', color: '#9ca3af', marginTop: 32 },
})
