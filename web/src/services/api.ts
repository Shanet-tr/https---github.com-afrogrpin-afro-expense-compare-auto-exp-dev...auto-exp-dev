import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  login:          (data: { email: string; password: string })              => api.post('/auth/login', data),
  verifyOtp:      (data: { temporaryToken: string; otp: string })          => api.post('/auth/verify-otp', data),
  resendOtp:      (data: { temporaryToken: string })                       => api.post('/auth/resend-otp', data),
  register:       (data: any)                                              => api.post('/auth/register', data),
  forgotPassword: (email: string)                                          => api.post('/auth/forgot-password', { email }),
  resetPassword:  (token: string, newPassword: string)                     => api.post('/auth/reset-password', { token, newPassword }),
}

export const currencyApi = {
  getRates: () => api.get('/currency/rates'),
  getCompanyCurrency: () => api.get('/currency/company-currency'),
  setCompanyCurrency: (currency: string) => api.put('/currency/company-currency', { currency }),
  getRate: (from: string, to: string) => api.get('/currency/rate', { params: { from, to } }),
}

export const expenseApi = {
  create: (data: any) => api.post('/expenses', data),
  uploadAttachment: (file: File) => {
    const f = new FormData()
    f.append('file', file)
    return api.post('/expenses/upload-attachment', f, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  uploadInvoice: (file: File, data?: any) => {
    const form = new FormData()
    form.append('file', file)
    if (data) form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
    return api.post('/expenses/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getMyExpenses: (event?: string) => api.get('/expenses/my', { params: event ? { event } : {} }),
  getMyStats: () => api.get('/expenses/my/stats'),
  getAdvances: (params?: { from?: string; to?: string }) => api.get('/advances/my', { params }),
  getMyAdvanceRequests: () => api.get('/advances/my/requests'),
  getEvents: () => api.get('/expenses/events'),
  updateExpense: (id: number, data: any) => api.put(`/expenses/${id}`, data),
  deleteExpense: (id: number) => api.delete(`/expenses/${id}`),
  respondToHold: (id: number, response: string, file?: File) => {
    const form = new FormData()
    form.append('response', response)
    if (file) form.append('file', file)
    return api.post(`/expenses/${id}/respond-hold`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  requestAdvance: (data: { amount: number; reason: string }) => api.post('/advances/request', data),
  getPendingAck: () => api.get('/advances/pending-ack'),
  submitAcknowledgement: (id: number, data: { ackProofUrl?: string; ackProofKey?: string; ackNote?: string }) =>
    api.post(`/advances/${id}/acknowledge`, data),
  uploadAckProof: (file: File) => {
    const f = new FormData(); f.append('file', file)
    return api.post('/expenses/upload-attachment', f, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
}

export const adminApi = {
  getAllExpenses: (status?: string, event?: string) => api.get('/admin/expenses', { params: { ...(status ? { status } : {}), ...(event ? { event } : {}) } }),
  getAllEvents: () => api.get('/admin/expenses/events'),
  deleteEvent: (name: string) => api.delete(`/admin/events/${encodeURIComponent(name)}`),
  reviewExpense: (id: number, data: { status: string; comment?: string }) =>
    api.patch(`/admin/expenses/${id}/review`, data),
  getStats: () => api.get('/admin/stats'),
  addAdvance: (data: any) => api.post('/admin/advance', data),
  getAdvanceRequests: () => api.get('/admin/advance/requests'),
  reviewAdvanceRequest: (id: number, data: { status: string; comment?: string }) =>
    api.patch(`/admin/advance/requests/${id}`, data),
  getEmployeeAdvanceHistory: (id: number) => api.get(`/admin/employees/${id}/advances`),
  getEmployees: () => api.get('/admin/employees'),
  updateEmployee: (id: number, data: any) => api.put(`/admin/employees/${id}`, data),
  getEmployeeBalanceReport: () => api.get('/admin/employees/balance-report'),
  toggleEmployeeStatus: (id: number) => api.patch(`/admin/employees/${id}/status`),
  setEmployeeCurrency: (id: number, currency: string) => api.put(`/admin/employees/${id}/currency`, { currency }),
  getExpenseTrend: () => api.get('/admin/stats/trend'),
  settleBalance: (employeeId: number, note?: string) => api.post('/admin/advance/settle', { employeeId, note }),
  settleDebt: (employeeId: number, note?: string) => api.post('/admin/advance/settle-debt', { employeeId, note }),
  getAcknowledgements: () => api.get('/admin/advance/acknowledgements'),
  reviewAcknowledgement: (id: number, data: { status: string; reason?: string }) =>
    api.patch(`/admin/advance/${id}/acknowledge-review`, data),
}

export const profileApi = {
  getProfile: () => api.get('/profile'),
  updateProfile: (data: { name: string; phone?: string; department?: string }) => api.put('/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.put('/profile/password', data),
  updateCurrency: (currency: string) => api.put('/profile/currency', { currency }),
  updatePicture: (key: string, url: string) => api.put('/profile/picture', { key, url }),
  uploadPicture: (file: File) => {
    const f = new FormData(); f.append('file', file)
    return api.post('/expenses/upload-attachment', f, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
}

export const categoryApi = {
  getAll: () => api.get('/expense-categories'),
  create: (name: string) => api.post('/admin/expense-categories', { name }),
  remove: (id: number) => api.delete(`/admin/expense-categories/${id}`),
}

export const departmentApi = {
  getAll: () => api.get('/departments'),
  create: (data: { name: string; description?: string }) => api.post('/departments', data),
  update: (id: number, data: { name: string; description?: string }) => api.put(`/departments/${id}`, data),
  remove: (id: number) => api.delete(`/departments/${id}`),
}

export const settlementApi = {
  getAllBalances:      ()                                  => api.get('/admin/settlements/balances'),
  getBalance:         (employeeId: number)                => api.get(`/admin/settlements/balance/${employeeId}`),
  getAll:             ()                                  => api.get('/admin/settlements'),
  getByEmployee:      (employeeId: number)                => api.get(`/admin/settlements/employee/${employeeId}`),
  getOne:             (id: number)                        => api.get(`/admin/settlements/${id}`),
  create:             (data: any)                         => api.post('/admin/settlements', data),
  approve:            (id: number, reviewNote?: string)   => api.patch(`/admin/settlements/${id}/approve`, { reviewNote }),
  reject:             (id: number, reviewNote?: string)   => api.patch(`/admin/settlements/${id}/reject`, { reviewNote }),
  uploadAttachment:   (file: File)                        => {
    const f = new FormData(); f.append('file', file)
    return api.post('/expenses/upload-attachment', f, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
}

export const documentApi = {
  upload: (files: File[], note?: string) => {
    const form = new FormData()
    files.forEach(f => form.append('files', f))
    if (note) form.append('note', note)
    return api.post('/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getMyDocuments: () => api.get('/documents/my'),
  getAllDocuments: () => api.get('/admin/documents'),
  deleteDocument: (id: number) => api.delete(`/documents/${id}`),
}

export default api
