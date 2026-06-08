import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../services/api'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) { setError('Email is required'); return }
    setLoading(true); setError('')
    try {
      await authApi.forgotPassword(email.trim().toLowerCase())
      setSent(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, var(--theme-bg), var(--theme-card))' }}>
      <div className="rounded-2xl w-full max-w-md p-8"
        style={{ backgroundColor: 'var(--theme-card)', border: '1px solid var(--theme-border)', boxShadow: '0 20px 60px var(--theme-shadow)' }}>

        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))' }}>
            <Mail size={26} color="#fff" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--theme-text)' }}>Forgot Password</h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            Enter your email and we'll send a reset link
          </p>
        </div>

        {sent ? (
          <div className="text-center space-y-4">
            <CheckCircle size={48} className="mx-auto" style={{ color: 'var(--theme-success)' }} />
            <p className="font-semibold" style={{ color: 'var(--theme-text)' }}>Check your inbox</p>
            <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>
              If <strong>{email}</strong> is registered, a reset link has been sent. It expires in 30 minutes.
            </p>
            <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold hover:underline"
              style={{ color: 'var(--theme-primary)' }}>
              <ArrowLeft size={14} /> Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--theme-text)' }}>Email address</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com" autoComplete="email"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-input)', border: '1px solid var(--theme-border)', color: 'var(--theme-text)' }}
              />
              {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full font-semibold rounded-lg py-2.5 text-sm transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))', color: '#fff' }}>
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>

            <div className="text-center">
              <Link to="/login" className="inline-flex items-center gap-1 text-sm hover:underline"
                style={{ color: 'var(--theme-text-muted)' }}>
                <ArrowLeft size={13} /> Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
