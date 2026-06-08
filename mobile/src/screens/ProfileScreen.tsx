import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { profileApi } from '../services/api'

const CURRENCIES = ['INR','USD','EUR','GBP','AED','SAR','SGD','JPY','CAD','AUD','CHF','CNY','HKD','MXN']
const CURRENCY_SYMBOLS: Record<string,string> = {
  INR:'₹',USD:'$',EUR:'€',GBP:'£',AED:'د.إ',SAR:'﷼',SGD:'S$',JPY:'¥',CAD:'C$',AUD:'A$',CHF:'Fr',CNY:'¥',HKD:'HK$',MXN:'$',
}

export default function ProfileScreen() {
  const [user, setUser]     = useState<any>(null)
  const [tab, setTab]       = useState<'profile'|'password'|'currency'>('profile')
  const [name, setName]     = useState('')
  const [phone, setPhone]   = useState('')
  const [currency, setCurrency] = useState('INR')
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw]   = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  React.useEffect(() => {
    AsyncStorage.getItem('user').then(u => {
      if (u) {
        const parsed = JSON.parse(u)
        setUser(parsed)
        setName(parsed.name ?? '')
        setPhone(parsed.phone ?? '')
        setCurrency(parsed.currency ?? 'INR')
      }
    })
    profileApi.getProfile().then(r => {
      setUser(r.data)
      setName(r.data.name ?? '')
      setPhone(r.data.phone ?? '')
      setCurrency(r.data.currency ?? 'INR')
      setLoaded(true)
    }).catch(() => setLoaded(true))
  }, [])

  const saveProfile = async () => {
    if (!name.trim()) { Alert.alert('Validation', 'Name is required'); return }
    setSaving(true)
    try {
      await profileApi.updateProfile({ name: name.trim(), phone: phone.trim() })
      const updated = { ...user, name: name.trim(), phone: phone.trim() }
      await AsyncStorage.setItem('user', JSON.stringify(updated))
      setUser(updated)
      Alert.alert('Success', 'Profile updated!')
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Update failed')
    } finally { setSaving(false) }
  }

  const saveCurrency = async () => {
    setSaving(true)
    try {
      await profileApi.updateCurrency(currency)
      const updated = { ...user, currency }
      await AsyncStorage.setItem('user', JSON.stringify(updated))
      setUser(updated)
      Alert.alert('Success', `Currency set to ${currency}`)
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Update failed')
    } finally { setSaving(false) }
  }

  const savePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) { Alert.alert('Validation', 'All fields are required'); return }
    if (newPw !== confirmPw) { Alert.alert('Validation', 'Passwords do not match'); return }
    if (newPw.length < 8) { Alert.alert('Validation', 'Password must be at least 8 characters'); return }
    setSaving(true)
    try {
      await profileApi.changePassword({ currentPassword: currentPw, newPassword: newPw })
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
      Alert.alert('Success', 'Password changed!')
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to change password')
    } finally { setSaving(false) }
  }

  if (!loaded) return <ActivityIndicator style={{ marginTop: 60 }} color="#2563eb" />

  return (
    <ScrollView style={styles.container}>
      {/* Header card */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={styles.headerName}>{user?.name}</Text>
        <Text style={styles.headerEmail}>{user?.email}</Text>
        <Text style={styles.headerRole}>{user?.role?.toLowerCase()}</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {[['profile','Profile'],['password','Password'],['currency','Currency']].map(([k,l]) => (
          <TouchableOpacity key={k} onPress={() => setTab(k as any)}
            style={[styles.tab, tab === k && styles.tabActive]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.body}>
        {tab === 'profile' && (
          <>
            <Text style={styles.label}>Full Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} autoCapitalize="words" />
            <Text style={styles.label}>Phone</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 9876543210" />
            <Text style={styles.label}>Email (read-only)</Text>
            <TextInput style={[styles.input, styles.inputDisabled]} value={user?.email} editable={false} />
            <TouchableOpacity style={styles.btn} onPress={saveProfile} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Changes</Text>}
            </TouchableOpacity>
          </>
        )}

        {tab === 'password' && (
          <>
            <Text style={styles.label}>Current Password</Text>
            <TextInput style={styles.input} value={currentPw} onChangeText={setCurrentPw} secureTextEntry />
            <Text style={styles.label}>New Password</Text>
            <TextInput style={styles.input} value={newPw} onChangeText={setNewPw} secureTextEntry />
            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput style={styles.input} value={confirmPw} onChangeText={setConfirmPw} secureTextEntry />
            <TouchableOpacity style={styles.btn} onPress={savePassword} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Change Password</Text>}
            </TouchableOpacity>
          </>
        )}

        {tab === 'currency' && (
          <>
            <Text style={styles.label}>Preferred Currency</Text>
            <View style={styles.currencyGrid}>
              {CURRENCIES.map(c => (
                <TouchableOpacity key={c} onPress={() => setCurrency(c)}
                  style={[styles.currencyChip, currency === c && styles.currencyChipActive]}>
                  <Text style={[styles.currencyText, currency === c && styles.currencyTextActive]}>
                    {CURRENCY_SYMBOLS[c]} {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.btn} onPress={saveCurrency} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Currency</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#f9fafb' },
  header:             { backgroundColor: '#2563eb', padding: 28, alignItems: 'center' },
  avatar:             { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText:         { fontSize: 28, fontWeight: '700', color: '#fff' },
  headerName:         { fontSize: 20, fontWeight: '700', color: '#fff' },
  headerEmail:        { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  headerRole:         { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4, textTransform: 'capitalize', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
  tabRow:             { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tab:                { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive:          { borderBottomWidth: 2, borderBottomColor: '#2563eb' },
  tabText:            { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  tabTextActive:      { color: '#2563eb', fontWeight: '700' },
  body:               { padding: 20 },
  label:              { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input:              { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 16, fontSize: 15, color: '#111827', backgroundColor: '#fff' },
  inputDisabled:      { backgroundColor: '#f9fafb', color: '#9ca3af' },
  btn:                { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  btnText:            { color: '#fff', fontWeight: '700', fontSize: 15 },
  currencyGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  currencyChip:       { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  currencyChipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  currencyText:       { fontSize: 13, color: '#374151', fontWeight: '500' },
  currencyTextActive: { color: '#fff', fontWeight: '700' },
})
