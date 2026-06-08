import React, { useRef, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { profileApi, currencyApi, authApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { User, Lock, Save, DollarSign, Globe, Camera, KeyRound, Mail } from 'lucide-react'
import { CURRENCIES, CURRENCY_SYMBOLS } from '../../services/currency'

export default function Profile() {
  const { user, login, updateCurrency } = useAuth()
  const [tab, setTab] = useState<'profile' | 'password' | 'currency'>('profile')
  const [selectedCurrency, setSelectedCurrency] = useState(user?.currency ?? 'INR')
  const [savingCurrency, setSavingCurrency] = useState(false)
  const [saving, setSaving] = useState(false)
  const [picUploading, setPicUploading] = useState(false)
  const [forgotLoading, setForgotLoading] = useState(false)
  const [picUrl, setPicUrl] = useState<string | null>(user?.profilePictureUrl ?? null)
  const picRef = useRef<HTMLInputElement>(null)

  const profileForm = useForm({
    defaultValues: { name: user?.name ?? '', phone: '', department: '' },
  })
  const passwordForm = useForm()

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      currencyApi.getCompanyCurrency()
        .then(r => setSelectedCurrency(r.data.currency ?? 'INR'))
        .catch(() => {})
    }
    // Reload profile to get latest picture / employeeCode
    profileApi.getProfile().then(r => {
      const d = r.data
      if (d.profilePictureUrl) setPicUrl(d.profilePictureUrl)
      profileForm.reset({
        name:       d.name       ?? user?.name ?? '',
        phone:      d.phone      ?? '',
        department: d.department ?? '',
      })
    }).catch(() => {})
  }, [])

  const saveProfile = async (data: any) => {
    setSaving(true)
    try {
      const res = await profileApi.updateProfile(data)
      login({ ...user!, ...res.data })
      toast.success('Profile updated!')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  const handlePicChange = async (file: File) => {
    setPicUploading(true)
    try {
      const up = await profileApi.uploadPicture(file)
      const { url, key } = up.data
      const res = await profileApi.updatePicture(key, url)
      const newPicUrl = res.data.profilePictureUrl ?? url
      setPicUrl(newPicUrl)
      login({ ...user!, profilePictureUrl: newPicUrl })
      toast.success('Profile picture updated!')
    } catch { toast.error('Failed to upload picture') }
    finally { setPicUploading(false) }
  }

  const saveCurrency = async () => {
    setSavingCurrency(true)
    try {
      if (user?.role === 'ADMIN') {
        await currencyApi.setCompanyCurrency(selectedCurrency)
      } else {
        await profileApi.updateCurrency(selectedCurrency)
      }
      updateCurrency(selectedCurrency)
      toast.success(user?.role === 'ADMIN' ? 'Company base currency updated!' : 'Currency updated!')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed')
    } finally {
      setSavingCurrency(false)
    }
  }

  const savePassword = async (data: any) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setSaving(true)
    try {
      await profileApi.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword })
      toast.success('Password changed!')
      passwordForm.reset()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  const sendForgotPassword = async () => {
    if (!user?.email) return
    setForgotLoading(true)
    try {
      await authApi.forgotPassword(user.email)
      toast.success(`Password reset link sent to ${user.email}`)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send reset link')
    } finally {
      setForgotLoading(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Profile</h1>

      {/* ── Avatar / header card ────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white mb-6 flex items-center gap-5">

        {/* Profile picture with upload overlay */}
        <div className="relative shrink-0">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-white/20 flex items-center justify-center text-3xl font-bold border-2 border-white/40">
            {picUrl ? (
              <img src={picUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              user?.name?.[0]?.toUpperCase()
            )}
          </div>
          <button
            type="button"
            onClick={() => picRef.current?.click()}
            disabled={picUploading}
            className="absolute bottom-0 right-0 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-blue-50 transition disabled:opacity-60"
            title="Change profile picture"
          >
            {picUploading
              ? <span className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              : <Camera size={13} className="text-blue-600" />}
          </button>
          <input ref={picRef} type="file" accept="image/*" className="hidden"
            onChange={e => e.target.files?.[0] && handlePicChange(e.target.files[0])} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xl font-bold truncate">{user?.name}</p>
          <p className="text-blue-200 text-sm truncate">{user?.email}</p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full capitalize">
              {user?.role?.toLowerCase()}
            </span>
            {user?.employeeCode && (
              <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full font-mono">
                {user.employeeCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {[
          { key: 'profile',  icon: User,       label: 'Edit Profile' },
          { key: 'password', icon: Lock,        label: 'Change Password' },
          { key: 'currency', icon: DollarSign,  label: 'Currency' },
        ].map(({ key, icon: Icon, label }) => (
          <button key={key} onClick={() => setTab(key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition border ${
              tab === key
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ── Edit Profile tab ─────────────────────────────────────────────── */}
      {tab === 'profile' && (
        <form onSubmit={profileForm.handleSubmit(saveProfile)}
          className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">

          {/* Employee ID (read-only for employees, set by admin) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Employee ID
              <span className="ml-1 text-xs text-gray-400 font-normal">(assigned by admin)</span>
            </label>
            <input
              value={user?.employeeCode ?? '—'}
              disabled
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 text-gray-500 font-mono cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input {...profileForm.register('name', { required: true })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input {...profileForm.register('phone')}
              placeholder="e.g. +91 9876543210"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input value={user?.email ?? ''} disabled
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 text-gray-400 cursor-not-allowed" />
          </div>

          <button type="submit" disabled={saving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-6 py-2.5 transition disabled:opacity-60">
            <Save size={15} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* ── Change Password tab ──────────────────────────────────────────── */}
      {tab === 'password' && (
        <div className="space-y-4">
          <form onSubmit={passwordForm.handleSubmit(savePassword)}
            className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
              <input {...passwordForm.register('currentPassword', { required: true })}
                type="password"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <input {...passwordForm.register('newPassword', { required: true, minLength: 8 })}
                type="password"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
              <input {...passwordForm.register('confirmPassword', { required: true })}
                type="password"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-6 py-2.5 transition disabled:opacity-60">
              <Lock size={15} /> {saving ? 'Saving...' : 'Change Password'}
            </button>
          </form>

          {/* Forgot password card */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <KeyRound size={18} className="text-amber-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm">Forgot your password?</p>
              <p className="text-xs text-gray-500 mt-0.5 mb-3">
                We'll send a reset link to <span className="font-medium text-gray-700">{user?.email}</span>
              </p>
              <button
                type="button"
                onClick={sendForgotPassword}
                disabled={forgotLoading}
                className="flex items-center gap-2 text-sm font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg px-4 py-2 transition disabled:opacity-60"
              >
                <Mail size={14} /> {forgotLoading ? 'Sending…' : 'Send Reset Link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Currency tab ─────────────────────────────────────────────────── */}
      {tab === 'currency' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          {user?.role === 'ADMIN' && (
            <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800">
              <Globe size={15} className="shrink-0 mt-0.5 text-blue-500" />
              <span>As admin, this sets the <strong>company base currency</strong> — all employee expense amounts will be converted and reported in this currency.</span>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {user?.role === 'ADMIN' ? 'Company Base Currency' : 'Preferred Currency'}
            </label>
            <select
              value={selectedCurrency}
              onChange={e => setSelectedCurrency(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {CURRENCIES.map(c => (
                <option key={c} value={c}>{CURRENCY_SYMBOLS[c]} {c}</option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-2">
              {user?.role === 'ADMIN'
                ? 'Employees will see their expense amounts converted into this currency.'
                : 'Amounts will be displayed in this currency across the app.'}
            </p>
          </div>
          <button type="button" onClick={saveCurrency} disabled={savingCurrency}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-6 py-2.5 transition disabled:opacity-60">
            <Save size={15} /> {savingCurrency ? 'Saving...' : 'Save Currency'}
          </button>
        </div>
      )}
    </div>
  )
}
