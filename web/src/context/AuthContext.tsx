import React, { createContext, useContext, useState } from 'react'

interface AuthUser {
  userId: number
  name: string
  email: string
  role: 'EMPLOYEE' | 'MANAGER' | 'ADMIN'
  advanceBalance: number
  accessToken: string
  refreshToken?: string
  currency: string
  employeeCode?: string
  profilePictureUrl?: string
}

interface AuthContextType {
  user: AuthUser | null
  login: (userData: AuthUser) => void
  logout: () => void
  updateBalance: (balance: number) => void
  updateCurrency: (currency: string) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  })

  const login = (userData: AuthUser) => {
    localStorage.setItem('accessToken', userData.accessToken)
    if (userData.refreshToken) localStorage.setItem('refreshToken', userData.refreshToken)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    setUser(null)
  }

  const updateBalance = (balance: number) => {
    if (!user) return
    const updated = { ...user, advanceBalance: balance }
    localStorage.setItem('user', JSON.stringify(updated))
    setUser(updated)
  }

  const updateCurrency = (currency: string) => {
    if (!user) return
    const updated = { ...user, currency }
    localStorage.setItem('user', JSON.stringify(updated))
    setUser(updated)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, updateBalance, updateCurrency }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
