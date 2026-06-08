import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
  Alert, KeyboardAvoidingView, Platform, Animated,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { authApi } from '../services/api'
import { SecureStorage } from '../services/storage'

const OTP_LENGTH = 6
const OTP_EXPIRY = 300   // 5 min in seconds
const RESEND_COOLDOWN = 60

function pad(n: number) { return String(n).padStart(2, '0') }
function formatTime(s: number) { return `${pad(Math.floor(s / 60))}:${pad(s % 60)}` }

export default function OtpVerificationScreen({ route, navigation }: any) {
  const { temporaryToken, maskedEmail } = route.params as {
    temporaryToken: string
    maskedEmail: string
  }

  const [digits, setDigits]           = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [verifying, setVerifying]     = useState(false)
  const [resending, setResending]     = useState(false)
  const [countdown, setCountdown]     = useState(OTP_EXPIRY)
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN)
  const [error, setError]             = useState('')

  const inputRefs = useRef<(TextInput | null)[]>([])
  const shakeAnim = useRef(new Animated.Value(0)).current

  // ── Timers ───────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (resendTimer <= 0) return
    const id = setInterval(() => setResendTimer(t => Math.max(0, t - 1)), 1000)
    return () => clearInterval(id)
  }, [resendTimer])

  // ── Shake animation on wrong OTP ─────────────────────────────────
  const shake = useCallback(() => {
    shakeAnim.setValue(0)
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,   duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 60, useNativeDriver: true }),
    ]).start()
  }, [shakeAnim])

  // ── OTP input handling ───────────────────────────────────────────
  const handleChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '')
    if (!clean && val) return                   // non-digit ignored
    const next = [...digits]

    if (clean.length > 1) {
      // Handle paste — distribute digits across boxes
      const chars = clean.slice(0, OTP_LENGTH).split('')
      chars.forEach((c, i) => { next[i] = c })
      setDigits(next)
      inputRefs.current[Math.min(chars.length, OTP_LENGTH - 1)]?.focus()
      return
    }

    next[idx] = clean
    setDigits(next)
    setError('')
    if (clean && idx < OTP_LENGTH - 1) inputRefs.current[idx + 1]?.focus()
  }

  const handleKeyPress = (idx: number, key: string) => {
    if (key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus()
    }
  }

  // ── Verify ───────────────────────────────────────────────────────
  const handleVerify = async () => {
    const otp = digits.join('')
    if (otp.length < OTP_LENGTH) {
      setError('Please enter all 6 digits')
      return
    }
    if (countdown === 0) {
      setError('Code has expired. Please request a new one.')
      return
    }

    setVerifying(true)
    setError('')
    try {
      const res = await authApi.verifyOtp({ temporaryToken, otp })
      const user = res.data

      // Store tokens securely — never in AsyncStorage
      await SecureStorage.setTokens({
        accessToken:  user.accessToken,
        refreshToken: user.refreshToken,
      })

      // Non-sensitive user profile (name, role, balance) goes to AsyncStorage
      await AsyncStorage.setItem('user', JSON.stringify({
        userId:         user.userId,
        name:           user.name,
        email:          user.email,
        role:           user.role,
        advanceBalance: user.advanceBalance,
        currency:       user.currency,
      }))

      navigation.replace(user.role === 'ADMIN' ? 'AdminTabs' : 'EmployeeTabs')
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Verification failed. Please try again.'
      setError(msg)
      shake()
      setDigits(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
    } finally {
      setVerifying(false)
    }
  }

  // ── Resend ───────────────────────────────────────────────────────
  const handleResend = async () => {
    if (resendTimer > 0 || resending) return
    setResending(true)
    setError('')
    try {
      await authApi.resendOtp({ temporaryToken })
      setCountdown(OTP_EXPIRY)
      setResendTimer(RESEND_COOLDOWN)
      setDigits(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
      Alert.alert('Code Resent', 'A new verification code has been sent to your email.')
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to resend code'
      Alert.alert('Error', msg)
    } finally {
      setResending(false)
    }
  }

  const filled = digits.every(Boolean)

  // ── Render ───────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.iconWrap}>
          <Text style={styles.iconText}>🔐</Text>
        </View>
        <Text style={styles.title}>Two-Factor Authentication</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={styles.email}>{maskedEmail}</Text>
        </Text>

        {/* OTP boxes */}
        <Animated.View style={[styles.otpRow, { transform: [{ translateX: shakeAnim }] }]}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={el => { inputRefs.current[i] = el }}
              style={[
                styles.box,
                d ? styles.boxFilled : null,
                error ? styles.boxError : null,
              ]}
              value={d}
              onChangeText={val => handleChange(i, val)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(i, nativeEvent.key)}
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}   // allows paste of full OTP into first box
              textContentType="oneTimeCode"
              selectTextOnFocus
              caretHidden
            />
          ))}
        </Animated.View>

        {/* Error */}
        {!!error && <Text style={styles.errorText}>{error}</Text>}

        {/* Timer */}
        <Text style={[styles.timer, countdown < 60 && styles.timerUrgent]}>
          {countdown > 0 ? `Expires in ${formatTime(countdown)}` : 'Code expired'}
        </Text>

        {/* Verify button */}
        <TouchableOpacity
          style={[styles.button, (!filled || verifying) && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={!filled || verifying}
          activeOpacity={0.85}
        >
          {verifying
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Verify & Sign In</Text>}
        </TouchableOpacity>

        {/* Resend */}
        <TouchableOpacity
          onPress={handleResend}
          disabled={resendTimer > 0 || resending}
          style={styles.resendWrap}
          activeOpacity={0.7}
        >
          {resending
            ? <ActivityIndicator size="small" color="#2563eb" />
            : (
              <Text style={[styles.resendText, resendTimer > 0 && styles.resendDisabled]}>
                {resendTimer > 0
                  ? `Resend code in ${resendTimer}s`
                  : "Didn't receive a code? Resend"}
              </Text>
            )}
        </TouchableOpacity>

        {/* Back */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backWrap}
        >
          <Text style={styles.backText}>← Back to login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#eff6ff', justifyContent: 'center', padding: 24 },
  card:           { backgroundColor: '#fff', borderRadius: 24, padding: 28, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 16, elevation: 6 },
  iconWrap:       { width: 64, height: 64, borderRadius: 20, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 16 },
  iconText:       { fontSize: 32 },
  title:          { fontSize: 22, fontWeight: '700', color: '#111827', textAlign: 'center', marginBottom: 8 },
  subtitle:       { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  email:          { color: '#2563eb', fontWeight: '600' },
  otpRow:         { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 16 },
  box:            { width: 46, height: 58, borderRadius: 12, borderWidth: 2, borderColor: '#e5e7eb', backgroundColor: '#f9fafb', textAlign: 'center', fontSize: 24, fontWeight: '700', color: '#111827' },
  boxFilled:      { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  boxError:       { borderColor: '#ef4444' },
  errorText:      { color: '#ef4444', textAlign: 'center', fontSize: 13, marginBottom: 8, fontWeight: '500' },
  timer:          { textAlign: 'center', fontSize: 13, color: '#6b7280', marginBottom: 20 },
  timerUrgent:    { color: '#ef4444', fontWeight: '600' },
  button:         { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#93c5fd' },
  buttonText:     { color: '#fff', fontWeight: '700', fontSize: 16 },
  resendWrap:     { marginTop: 18, alignItems: 'center', minHeight: 24 },
  resendText:     { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  resendDisabled: { color: '#9ca3af' },
  backWrap:       { marginTop: 16, alignItems: 'center' },
  backText:       { color: '#9ca3af', fontSize: 13 },
})
