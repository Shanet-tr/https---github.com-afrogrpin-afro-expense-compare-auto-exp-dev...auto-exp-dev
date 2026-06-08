import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { authApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Receipt, Mail, ShieldCheck, RefreshCw } from 'lucide-react'
import BrandLogo from '../components/BrandLogo'

// ── Helpers ──────────────────────────────────────────────────────────
function formatTime(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return `${m}:${sec}`
}

// ── Component ─────────────────────────────────────────────────────────
export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading]             = useState(false)
  const [step, setStep]                   = useState<'password' | 'otp'>('password')
  const [tempToken, setTempToken]         = useState('')
  const [maskedEmail, setMaskedEmail]     = useState('')
  const [otp, setOtp]                     = useState(['', '', '', '', '', ''])
  const [otpError, setOtpError]           = useState('')
  const [verifying, setVerifying]         = useState(false)
  const [countdown, setCountdown]         = useState(300)   // 5 min
  const [resendCooldown, setResendCooldown] = useState(60)
  const [resending, setResending]         = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const { login } = useAuth()
  const navigate  = useNavigate()

  // ── Countdown timers ─────────────────────────────────────────────
  useEffect(() => {
    if (step !== 'otp') return
    const id = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000)
    return () => clearInterval(id)
  }, [step])

  useEffect(() => {
    if (step !== 'otp') return
    if (resendCooldown <= 0) return
    const id = setInterval(() => setResendCooldown(c => Math.max(0, c - 1)), 1000)
    return () => clearInterval(id)
  }, [step, resendCooldown])

  // ── Step 1: password ──────────────────────────────────────────────
  const onPasswordSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await authApi.login({ email: data.email, password: data.password })
      const body = res.data
      if (body.requires2fa) {
        setTempToken(body.temporaryToken)
        setMaskedEmail(body.maskedEmail)
        setStep('otp')
        setCountdown(300)
        setResendCooldown(60)
        toast.success('Verification code sent to your email')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  // ── Step 2: OTP ───────────────────────────────────────────────────
  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return
    const next = [...otp]
    next[idx] = val
    setOtp(next)
    setOtpError('')
    if (val && idx < 5) inputRefs.current[idx + 1]?.focus()
  }

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (text.length === 6) {
      setOtp(text.split(''))
      inputRefs.current[5]?.focus()
    }
    e.preventDefault()
  }

  const handleVerify = async () => {
    const code = otp.join('')
    if (code.length < 6) { setOtpError('Please enter all 6 digits'); return }
    setVerifying(true)
    setOtpError('')
    try {
      const res = await authApi.verifyOtp({ temporaryToken: tempToken, otp: code })
      login(res.data)
      toast.success(`Welcome back, ${res.data.name}!`)
      const role = res.data.role
      navigate(role === 'ADMIN' ? '/admin' : role === 'MANAGER' ? '/manager' : '/employee')
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Invalid OTP'
      setOtpError(msg)
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally {
      setVerifying(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    setResending(true)
    try {
      await authApi.resendOtp({ temporaryToken: tempToken })
      setResendCooldown(60)
      setCountdown(300)
      setOtp(['', '', '', '', '', ''])
      setOtpError('')
      toast.success('New code sent to your email')
      inputRefs.current[0]?.focus()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to resend code')
    } finally {
      setResending(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, var(--theme-bg) 0%, var(--theme-card) 100%)' }}
    >
      <div
        className="rounded-2xl w-full max-w-md p-8"
        style={{
          backgroundColor: 'var(--theme-card)',
          border: '1px solid var(--theme-border)',
          boxShadow: '0 20px 60px var(--theme-shadow)',
        }}
      >
        {/* Brand */}
        <div className="text-center mb-8">
          <BrandLogo center markSize={72} />
          <p className="mt-1.5 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            {step === 'otp' ? 'Enter verification code' : 'Sign in to your account'}
          </p>
        </div>

        {/* ── Password step ─────────────────────────────────────── */}
        {step === 'password' && (
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--theme-text)' }}>Email</label>
              <input
                {...register('email', { required: true, pattern: /^\S+@\S+$/i })}
                type="email" autoComplete="email"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-input)', border: '1px solid var(--theme-border)', color: 'var(--theme-text)' }}
                placeholder="you@company.com"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">Valid email required</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--theme-text)' }}>Password</label>
              <input
                {...register('password', { required: true })}
                type="password" autoComplete="current-password"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-input)', border: '1px solid var(--theme-border)', color: 'var(--theme-text)' }}
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full font-semibold rounded-lg py-2.5 text-sm transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))', color: '#fff' }}
            >
              {loading ? 'Sending code…' : 'Continue'}
            </button>
            <div className="text-center">
              <Link to="/forgot-password" className="text-xs hover:underline" style={{ color: 'var(--theme-text-muted)' }}>
                Forgot your password?
              </Link>
            </div>
          </form>
        )}

        {/* ── OTP step ──────────────────────────────────────────── */}
        {step === 'otp' && (
          <div className="space-y-6">
            {/* Sent-to notice */}
            <div className="flex items-center gap-3 rounded-xl px-4 py-3"
              style={{ backgroundColor: `rgba(var(--theme-primary-rgb),0.1)`, border: '1px solid rgba(var(--theme-primary-rgb),0.2)' }}>
              <Mail size={16} style={{ color: 'var(--theme-primary)', flexShrink: 0 }} />
              <p className="text-xs" style={{ color: 'var(--theme-text)' }}>
                Code sent to <span className="font-semibold">{maskedEmail}</span>
              </p>
            </div>

            {/* 6-digit boxes */}
            <div className="flex gap-2 justify-center" onPaste={handleOtpPaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { inputRefs.current[i] = el }}
                  type="text" inputMode="numeric" maxLength={1}
                  value={digit}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                  className="w-11 h-14 rounded-xl text-center text-xl font-bold outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--theme-input)',
                    border: `2px solid ${digit ? 'var(--theme-primary)' : 'var(--theme-border)'}`,
                    color: 'var(--theme-text)',
                    boxShadow: digit ? `0 0 0 3px rgba(var(--theme-primary-rgb),0.15)` : 'none',
                  }}
                />
              ))}
            </div>

            {otpError && (
              <p className="text-center text-sm font-medium" style={{ color: 'var(--theme-danger)' }}>
                {otpError}
              </p>
            )}

            {/* Timer */}
            <p className="text-center text-sm" style={{ color: countdown < 60 ? 'var(--theme-danger)' : 'var(--theme-text-muted)' }}>
              {countdown > 0 ? `Code expires in ${formatTime(countdown)}` : 'Code expired — please resend'}
            </p>

            {/* Verify button */}
            <button
              onClick={handleVerify} disabled={verifying || otp.join('').length < 6}
              className="w-full font-semibold rounded-lg py-2.5 text-sm transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))', color: '#fff' }}
            >
              {verifying ? 'Verifying…' : 'Verify & Sign In'}
            </button>

            {/* Resend */}
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={handleResend}
                disabled={resendCooldown > 0 || resending}
                className="flex items-center gap-1.5 text-sm font-medium transition-opacity disabled:opacity-40"
                style={{ color: 'var(--theme-primary)' }}
              >
                <RefreshCw size={13} className={resending ? 'animate-spin' : ''} />
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
              </button>
            </div>

            {/* Back */}
            <button
              onClick={() => { setStep('password'); setOtp(['', '', '', '', '', '']); setOtpError('') }}
              className="w-full text-xs text-center transition-opacity hover:opacity-70"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              ← Back to login
            </button>
          </div>
        )}

        {step === 'password' && (
          <p className="text-center mt-6 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold hover:underline" style={{ color: 'var(--theme-primary)' }}>
              Register
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
