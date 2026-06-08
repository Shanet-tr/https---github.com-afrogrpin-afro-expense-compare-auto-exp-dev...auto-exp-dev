import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { Lock, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ResetPasswordPage() {
  const [params]             = useSearchParams()
  const token                = params.get('token') ?? ''
  const navigate             = useNavigate()
  const [password, setPass]  = useState('')
  const [confirm, setConfirm]= useState('')
  const [loading, setLoading]= useState(false)
  const [done, setDone]      = useState(false)
  const [error, setError]    = useState('')

  const validate = () => {
    if (password.length < 8) return 'Password must be at least 8 characters'
    if (!/[A-Z]/.test(password)) return 'Must include an uppercase letter'
    if (!/[a-z]/.test(password)) return 'Must include a lowercase letter'
    if (!/\d/.test(password))    return 'Must include a number'
    if (!/[^a-zA-Z\d]/.test(password)) return 'Must include a special character'
    if (password !== confirm)    return 'Passwords do not match'
    return ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }
    if (!token) { setError('Invalid reset link.'); return }
    setLoading(true); setError('')
    try {
      await authApi.resetPassword(token, password)
      setDone(true)
      toast.success('Password reset! Redirecting to login…')
      setTimeout(() => navigate('/login'), 2500)
    } catch (e: any) {
      setError(e.response?.data?.message || 'Reset failed. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4"
        style={{ background: 'linear-gradient(135deg, var(--theme-bg), var(--theme-card))' }}>
        <div className="text-center space-y-4 p-8 rounded-2xl"
          style={{ backgroundColor: 'var(--theme-card)', border: '1px solid var(--theme-border)' }}>
          <AlertCircle size={48} className="mx-auto text-red-500" />
          <p className="font-semibold" style={{ color: 'var(--theme-text)' }}>Invalid reset link</p>
          <Link to="/forgot-password" className="text-sm hover:underline" style={{ color: 'var(--theme-primary)' }}>
            Request a new one
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, var(--theme-bg), var(--theme-card))' }}>
      <div className="rounded-2xl w-full max-w-md p-8"
        style={{ backgroundColor: 'var(--theme-card)', border: '1px solid var(--theme-border)', boxShadow: '0 20px 60px var(--theme-shadow)' }}>

        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))' }}>
            <Lock size={26} color="#fff" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--theme-text)' }}>Set New Password</h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            Choose a strong password for your account
          </p>
        </div>

        {done ? (
          <div className="text-center space-y-4">
            <CheckCircle size={48} className="mx-auto" style={{ color: 'var(--theme-success)' }} />
            <p className="font-semibold" style={{ color: 'var(--theme-text)' }}>Password updated!</p>
            <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>Redirecting to login…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--theme-text)' }}>New Password</label>
              <input type="password" value={password} onChange={e => setPass(e.target.value)}
                placeholder="••••••••" autoComplete="new-password"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-input)', border: '1px solid var(--theme-border)', color: 'var(--theme-text)' }} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--theme-text)' }}>Confirm Password</label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                placeholder="••••••••" autoComplete="new-password"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-input)', border: '1px solid var(--theme-border)', color: 'var(--theme-text)' }} />
            </div>

            {error && (
              <p className="text-sm rounded-lg px-3 py-2" style={{ color: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)' }}>
                {error}
              </p>
            )}

            <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              Min 8 chars · uppercase · lowercase · number · special character
            </p>

            <button type="submit" disabled={loading}
              className="w-full font-semibold rounded-lg py-2.5 text-sm transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))', color: '#fff' }}>
              {loading ? 'Resetting…' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
