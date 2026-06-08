import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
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
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
}

export const expenseApi = {
  create: (data: any) => api.post('/expenses', data),
  uploadInvoice: (file: File, data?: any) => {
    const form = new FormData()
    form.append('file', file)
    if (data) form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
    return api.post('/expenses/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getMyExpenses: () => api.get('/expenses/my'),
  getMyStats: () => api.get('/expenses/my/stats'),
  getAdvances: () => api.get('/advances/my'),
}

export const adminApi = {
  getAllExpenses: (status?: string) => api.get('/admin/expenses', { params: status ? { status } : {} }),
  reviewExpense: (id: number, data: { status: string; comment?: string }) =>
    api.patch(`/admin/expenses/${id}/review`, data),
  getStats: () => api.get('/admin/stats'),
  addAdvance: (data: any) => api.post('/admin/advance', data),
  getEmployees: () => api.get('/admin/employees'),
  getEmployeeBalanceReport: () => api.get('/admin/employees/balance-report'),
  toggleEmployeeStatus: (id: number) => api.patch(`/admin/employees/${id}/status`),
}

export const departmentApi = {
  getAll: () => api.get('/departments'),
  create: (data: { name: string; description?: string }) => api.post('/departments', data),
  update: (id: number, data: { name: string; description?: string }) => api.put(`/departments/${id}`, data),
  remove: (id: number) => api.delete(`/departments/${id}`),
}

export default api
