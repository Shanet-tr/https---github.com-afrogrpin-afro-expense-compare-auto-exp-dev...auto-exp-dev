import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { authApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import BrandLogo from '../components/BrandLogo'

const COUNTRY_CODES = [
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+7', label: 'RU (+7)' },
  { code: '+20', label: 'EG (+20)' },
  { code: '+27', label: 'ZA (+27)' },
  { code: '+33', label: 'FR (+33)' },
  { code: '+34', label: 'ES (+34)' },
  { code: '+39', label: 'IT (+39)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+49', label: 'DE (+49)' },
  { code: '+55', label: 'BR (+55)' },
  { code: '+61', label: 'AU (+61)' },
  { code: '+62', label: 'ID (+62)' },
  { code: '+63', label: 'PH (+63)' },
  { code: '+65', label: 'SG (+65)' },
  { code: '+66', label: 'TH (+66)' },
  { code: '+81', label: 'JP (+81)' },
  { code: '+82', label: 'KR (+82)' },
  { code: '+86', label: 'CN (+86)' },
  { code: '+90', label: 'TR (+90)' },
  { code: '+91', label: 'IN (+91)' },
  { code: '+92', label: 'PK (+92)' },
  { code: '+94', label: 'LK (+94)' },
  { code: '+971', label: 'AE (+971)' },
  { code: '+972', label: 'IL (+972)' },
  { code: '+880', label: 'BD (+880)' },
]

type FormValues = {
  name: string
  email: string
  password: string
  confirmPassword: string
  countryCode: string
  phone: string
  department: string
}

export default function RegisterPage() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { countryCode: '+91' } })
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const { confirmPassword, countryCode, phone, ...rest } = data
      const payload = {
        ...rest,
        phone: phone ? `${countryCode}${phone}` : '',
      }
      const res = await authApi.register(payload)
      login(res.data)
      toast.success('Account created!')
      navigate('/employee')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (hasError: boolean) =>
    `w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none ${
      hasError ? 'border-red-400 bg-red-50' : 'border-gray-300'
    }`

  const errorMsg = (msg: string) => (
    <p className="text-red-500 text-xs mt-1">{msg}</p>
  )

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <BrandLogo center markSize={72} />
          <p className="text-gray-500 mt-2">Create your account</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              {...register('name', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' },
                maxLength: { value: 100, message: 'Name must be at most 100 characters' },
                pattern: { value: /^[a-zA-Z\s'-]+$/, message: 'Name can only contain letters, spaces, hyphens, and apostrophes' },
              })}
              className={inputClass(!!errors.name)}
              placeholder="John Smith"
            />
            {errors.name && errorMsg(errors.name.message!)}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i,
                  message: 'Enter a valid email address',
                },
              })}
              type="email"
              className={inputClass(!!errors.email)}
              placeholder="you@company.com"
            />
            {errors.email && errorMsg(errors.email.message!)}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password <span className="text-red-500">*</span>
            </label>
            <input
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'Password must be at least 8 characters' },
                pattern: {
                  value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d])/,
                  message: 'Must include uppercase, lowercase, number, and special character',
                },
              })}
              type="password"
              className={inputClass(!!errors.password)}
              placeholder="Min 8 chars, mixed case + number + symbol"
            />
            {errors.password && errorMsg(errors.password.message!)}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <input
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (val) =>
                  val === watch('password') || 'Passwords do not match',
              })}
              type="password"
              className={inputClass(!!errors.confirmPassword)}
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && errorMsg(errors.confirmPassword.message!)}
          </div>

          {/* Mobile with Country Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mobile Number
            </label>
            <div className="flex gap-2">
              <select
                {...register('countryCode')}
                className="border border-gray-300 rounded-lg px-2 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                {...register('phone', {
                  pattern: {
                    value: /^\d{6,14}$/,
                    message: 'Enter 6–14 digits (no spaces or dashes)',
                  },
                })}
                type="tel"
                className={`flex-1 ${inputClass(!!errors.phone)}`}
                placeholder="9876543210"
              />
            </div>
            {errors.phone && errorMsg(errors.phone.message!)}
          </div>

          {/* Department */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department
            </label>
            <input
              {...register('department', {
                maxLength: { value: 100, message: 'Department name is too long' },
              })}
              className={inputClass(!!errors.department)}
              placeholder="Engineering, Sales, etc."
            />
            {errors.department && errorMsg(errors.department.message!)}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-2.5 transition disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-gray-500 mt-6 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-[#b8891a] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
