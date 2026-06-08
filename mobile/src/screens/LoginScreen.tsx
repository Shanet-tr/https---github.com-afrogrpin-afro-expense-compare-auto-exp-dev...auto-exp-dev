import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { authApi } from '../services/api'

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      Alert.alert('Error', 'Please enter a valid email address')
      return
    }

    setLoading(true)
    try {
      const res = await authApi.login({ email: trimmedEmail, password })
      const body = res.data

      if (body.requires2fa) {
        // Navigate to OTP screen, passing the context needed for verification
        navigation.navigate('OtpVerification', {
          temporaryToken: body.temporaryToken,
          maskedEmail:    body.maskedEmail,
        })
      }
    } catch (err: any) {
      Alert.alert(
        'Login Failed',
        err.response?.data?.message || 'Invalid email or password',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.logoMark}>
          <Text style={styles.logoText}>AE</Text>
        </View>
        <Text style={styles.brand}>Afro Expense</Text>
        <Text style={styles.subtitle}>Sign in to your account</Text>

        <TextInput
          style={styles.input}
          placeholder="Email address"
          placeholderTextColor="#9ca3af"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#9ca3af"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={handleLogin}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Continue →</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('Register')}
          style={styles.link}
        >
          <Text style={styles.linkText}>
            Don't have an account?{' '}
            <Text style={styles.linkBold}>Register</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f4efe3', justifyContent: 'center', padding: 24 },
  card:        { backgroundColor: '#fff', borderRadius: 20, padding: 28, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  logoMark:    { width: 58, height: 58, borderRadius: 29, backgroundColor: '#080808', borderWidth: 3, borderColor: '#d6a62d', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  logoText:    { color: '#d6a62d', fontSize: 20, fontWeight: '800' },
  brand:       { fontSize: 28, fontWeight: '700', color: '#111111', textAlign: 'center', marginBottom: 6 },
  subtitle:    { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  input:       { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14, fontSize: 15, color: '#111827' },
  button:      { backgroundColor: '#111111', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonText:  { color: '#fff', fontWeight: '600', fontSize: 16 },
  link:        { marginTop: 20, alignItems: 'center' },
  linkText:    { color: '#6b7280', fontSize: 14 },
  linkBold:    { color: '#b8891a', fontWeight: '600' },
})
