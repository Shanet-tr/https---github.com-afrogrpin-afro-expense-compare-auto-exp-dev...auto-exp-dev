import axios from 'axios'
import { SecureStorage } from './storage'

// 10.0.2.2 maps to localhost on the Android emulator.
// Replace with your machine's LAN IP when testing on a physical device.
const BASE_URL = 'http://10.0.2.2:8082/api'

const api = axios.create({ baseURL: BASE_URL })

// Attach Bearer token from Keychain (never AsyncStorage)
api.interceptors.request.use(async config => {
  const token = await SecureStorage.getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401, clear all secure storage so the user lands back on Login
api.interceptors.response.use(
  res => res,
  async err => {
    if (err.response?.status === 401) {
      await SecureStorage.clearAll()
    }
    return Promise.reject(err)
  },
)

// ── Auth ─────────────────────────────────────────────────────────────
export const authApi = {
  /** Step 1 — validates password, sends OTP. Returns { requires2fa, temporaryToken, maskedEmail }. */
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  /** Step 2 — submits OTP. Returns { accessToken, refreshToken, ...user }. */
  verifyOtp: (data: { temporaryToken: string; otp: string }) =>
    api.post('/auth/verify-otp', data),

  /** Request a fresh OTP (60-second cooldown enforced on server). */
  resendOtp: (data: { temporaryToken: string }) =>
    api.post('/auth/resend-otp', data),

  register: (data: any) => api.post('/auth/register', data),
}

// ── Expenses ──────────────────────────────────────────────────────────
export const expenseApi = {
  create: (data: any) => api.post('/expenses', data),
  uploadInvoice: async (
    fileUri: string,
    fileName: string,
    mimeType: string,
    data?: any,
  ) => {
    const form = new FormData()
    form.append('file', { uri: fileUri, name: fileName, type: mimeType } as any)
    if (data) form.append('data', JSON.stringify(data))
    return api.post('/expenses/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getMyExpenses: () => api.get('/expenses/my'),
  getMyStats:    () => api.get('/expenses/my/stats'),
  getAdvances:   () => api.get('/advances/my'),
}

// ── Admin ─────────────────────────────────────────────────────────────
export const adminApi = {
  getAllExpenses:  (status?: string) =>
    api.get('/admin/expenses', { params: status ? { status } : {} }),
  reviewExpense:  (id: number, data: { status: string; comment?: string }) =>
    api.patch(`/admin/expenses/${id}/review`, data),
  getStats:       () => api.get('/admin/stats'),
  addAdvance:     (data: any) => api.post('/admin/advance', data),
  getEmployees:   () => api.get('/admin/employees'),
}

export default api
