import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native'
import { authApi } from '../services/api'
import { SecureStorage } from '../services/storage'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function RegisterScreen({ navigation }: any) {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)

  const validate = () => {
    if (!name.trim())  return 'Full name is required'
    if (!email.trim()) return 'Email is required'
    if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address'
    if (password.length < 8) return 'Password must be at least 8 characters'
    if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter'
    if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter'
    if (!/\d/.test(password))    return 'Password must include a number'
    if (!/[^a-zA-Z\d]/.test(password)) return 'Password must include a special character'
    if (password !== confirm)    return 'Passwords do not match'
    return null
  }

  const handleRegister = async () => {
    const err = validate()
    if (err) { Alert.alert('Validation', err); return }
    setLoading(true)
    try {
      const res = await authApi.register({ name: name.trim(), email: email.trim().toLowerCase(), password })
      const user = res.data
      await SecureStorage.setTokens({ accessToken: user.accessToken, refreshToken: user.refreshToken })
      await AsyncStorage.setItem('user', JSON.stringify({
        userId: user.userId, name: user.name, email: user.email,
        role: user.role, advanceBalance: user.advanceBalance, currency: user.currency,
      }))
      navigation.replace(user.role === 'ADMIN' ? 'AdminTabs' : 'EmployeeTabs')
    } catch (err: any) {
      Alert.alert('Registration Failed', err.response?.data?.message || 'Please try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 24 }}>
        <View style={styles.card}>
          <View style={styles.logoMark}>
            <Text style={styles.logoText}>AE</Text>
          </View>
          <Text style={styles.brand}>Afro Expense</Text>
          <Text style={styles.subtitle}>Create your account</Text>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName}
            placeholder="John Smith" autoCapitalize="words" />

          <Text style={styles.label}>Email *</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail}
            placeholder="you@company.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />

          <Text style={styles.label}>Password *</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword}
            placeholder="Min 8 chars, mixed case + number + symbol" secureTextEntry />

          <Text style={styles.label}>Confirm Password *</Text>
          <TextInput style={styles.input} value={confirm} onChangeText={setConfirm}
            placeholder="Re-enter password" secureTextEntry />

          <Text style={styles.hint}>
            Password must be 8+ characters with uppercase, lowercase, number, and special character.
          </Text>

          <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.link}>
            <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Sign In</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#f4efe3' },
  card:       { backgroundColor: '#fff', borderRadius: 20, padding: 28, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  logoMark:   { width: 56, height: 56, borderRadius: 28, backgroundColor: '#080808', borderWidth: 3, borderColor: '#d6a62d', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  logoText:   { color: '#d6a62d', fontSize: 19, fontWeight: '800' },
  brand:      { fontSize: 26, fontWeight: '700', color: '#111111', textAlign: 'center', marginBottom: 4 },
  subtitle:   { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  label:      { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input:      { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14, fontSize: 15, color: '#111827' },
  hint:       { fontSize: 11, color: '#9ca3af', marginBottom: 20, lineHeight: 16 },
  button:     { backgroundColor: '#111111', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  link:       { marginTop: 20, alignItems: 'center' },
  linkText:   { color: '#6b7280', fontSize: 14 },
  linkBold:   { color: '#b8891a', fontWeight: '600' },
})
