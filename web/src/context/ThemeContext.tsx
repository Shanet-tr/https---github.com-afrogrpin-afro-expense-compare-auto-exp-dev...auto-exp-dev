import React, { createContext, useContext, useState, useEffect } from 'react'

export interface ThemeColors {
  background: string
  sidebar: string
  header: string
  card: string
  primary: string
  accent: string
  text: string
  textMuted: string
  border: string
  success: string
  warning: string
  danger: string
  input: string
  sidebarText: string
  sidebarTextMuted: string
}

export interface ThemeConfig {
  name: string
  label: string
  isDark: boolean
  colors: ThemeColors
}

export const PRESET_THEMES: ThemeConfig[] = [
  {
    name: 'light',
    label: 'Light',
    isDark: false,
    colors: {
      background: '#f9fafb', sidebar: '#ffffff', header: '#ffffff', card: '#ffffff',
      primary: '#3b82f6', accent: '#2563eb', text: '#111827', textMuted: '#6b7280',
      border: '#e5e7eb', success: '#16a34a', warning: '#d97706', danger: '#dc2626',
      input: '#ffffff', sidebarText: '#111827', sidebarTextMuted: '#6b7280',
    },
  },
  {
    name: 'black-gold',
    label: 'Black & Gold',
    isDark: true,
    colors: {
      background: '#0a0a0a', sidebar: '#111111', header: '#111111', card: '#1a1a1a',
      primary: '#D4AF37', accent: '#FFD700', text: '#F5F5F5', textMuted: '#A0A0A0',
      border: '#D4AF37', success: '#22c55e', warning: '#f59e0b', danger: '#ef4444',
      input: '#1a1a1a', sidebarText: '#F5F5F5', sidebarTextMuted: '#A0A0A0',
    },
  },
  {
    name: 'dark-navy',
    label: 'Dark Navy',
    isDark: true,
    colors: {
      background: '#0f172a', sidebar: '#1e293b', header: '#1e293b', card: '#1e293b',
      primary: '#38bdf8', accent: '#0ea5e9', text: '#f1f5f9', textMuted: '#94a3b8',
      border: '#334155', success: '#22c55e', warning: '#f59e0b', danger: '#ef4444',
      input: '#0f172a', sidebarText: '#f1f5f9', sidebarTextMuted: '#94a3b8',
    },
  },
  {
    name: 'dark-purple',
    label: 'Dark Purple',
    isDark: true,
    colors: {
      background: '#0d0d1a', sidebar: '#1a1a2e', header: '#1a1a2e', card: '#16213e',
      primary: '#a855f7', accent: '#9333ea', text: '#f5f3ff', textMuted: '#a78bfa',
      border: '#4c1d95', success: '#22c55e', warning: '#f59e0b', danger: '#ef4444',
      input: '#1a1a2e', sidebarText: '#f5f3ff', sidebarTextMuted: '#a78bfa',
    },
  },
  {
    name: 'dark-emerald',
    label: 'Dark Emerald',
    isDark: true,
    colors: {
      background: '#022c22', sidebar: '#064e3b', header: '#064e3b', card: '#065f46',
      primary: '#34d399', accent: '#10b981', text: '#ecfdf5', textMuted: '#6ee7b7',
      border: '#059669', success: '#22c55e', warning: '#f59e0b', danger: '#ef4444',
      input: '#064e3b', sidebarText: '#ecfdf5', sidebarTextMuted: '#6ee7b7',
    },
  },
  {
    name: 'blue',
    label: 'Blue',
    isDark: false,
    colors: {
      background: '#eff6ff', sidebar: '#1e40af', header: '#ffffff', card: '#ffffff',
      primary: '#2563eb', accent: '#1d4ed8', text: '#1e3a8a', textMuted: '#475569',
      border: '#bfdbfe', success: '#16a34a', warning: '#d97706', danger: '#dc2626',
      input: '#ffffff', sidebarText: '#ffffff', sidebarTextMuted: 'rgba(255,255,255,0.65)',
    },
  },
  {
    name: 'green',
    label: 'Green',
    isDark: false,
    colors: {
      background: '#f0fdf4', sidebar: '#166534', header: '#ffffff', card: '#ffffff',
      primary: '#16a34a', accent: '#15803d', text: '#14532d', textMuted: '#475569',
      border: '#bbf7d0', success: '#16a34a', warning: '#d97706', danger: '#dc2626',
      input: '#ffffff', sidebarText: '#ffffff', sidebarTextMuted: 'rgba(255,255,255,0.65)',
    },
  },
  {
    name: 'orange',
    label: 'Orange',
    isDark: false,
    colors: {
      background: '#fff7ed', sidebar: '#9a3412', header: '#ffffff', card: '#ffffff',
      primary: '#ea580c', accent: '#c2410c', text: '#7c2d12', textMuted: '#475569',
      border: '#fed7aa', success: '#16a34a', warning: '#d97706', danger: '#dc2626',
      input: '#ffffff', sidebarText: '#ffffff', sidebarTextMuted: 'rgba(255,255,255,0.65)',
    },
  },
  {
    name: 'red',
    label: 'Red',
    isDark: false,
    colors: {
      background: '#fff1f2', sidebar: '#9f1239', header: '#ffffff', card: '#ffffff',
      primary: '#e11d48', accent: '#be123c', text: '#881337', textMuted: '#475569',
      border: '#fecdd3', success: '#16a34a', warning: '#d97706', danger: '#dc2626',
      input: '#ffffff', sidebarText: '#ffffff', sidebarTextMuted: 'rgba(255,255,255,0.65)',
    },
  },
]

interface ThemeContextValue {
  currentTheme: ThemeConfig
  customColors: ThemeColors
  setTheme: (theme: ThemeConfig) => void
  setCustomColors: (colors: ThemeColors) => void
  applyCustomColors: () => void
  resetToDefault: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function hexToRgb(hex: string): string {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return r ? `${parseInt(r[1], 16)}, ${parseInt(r[2], 16)}, ${parseInt(r[3], 16)}` : '59, 130, 246'
}

function shiftHex(hex: string, amount: number): string {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!r) return hex
  const clamp = (v: number) => Math.max(0, Math.min(255, v + amount))
  return `#${clamp(parseInt(r[1], 16)).toString(16).padStart(2, '0')}${clamp(parseInt(r[2], 16)).toString(16).padStart(2, '0')}${clamp(parseInt(r[3], 16)).toString(16).padStart(2, '0')}`
}

export function applyThemeToDOM(theme: ThemeConfig) {
  const root = document.documentElement
  const { colors, isDark, name } = theme
  root.setAttribute('data-theme', isDark ? 'dark' : 'light')
  root.setAttribute('data-theme-name', name)

  const vars: Record<string, string> = {
    '--theme-bg':                 colors.background,
    '--theme-sidebar':            colors.sidebar,
    '--theme-header':             colors.header,
    '--theme-card':               colors.card,
    '--theme-card-hover':         isDark ? shiftHex(colors.card, 14) : shiftHex(colors.card, -6),
    '--theme-primary':            colors.primary,
    '--theme-accent':             colors.accent,
    '--theme-text':               colors.text,
    '--theme-text-muted':         colors.textMuted,
    '--theme-border':             colors.border,
    '--theme-success':            colors.success,
    '--theme-warning':            colors.warning,
    '--theme-danger':             colors.danger,
    '--theme-input':              colors.input,
    '--theme-sidebar-text':       colors.sidebarText,
    '--theme-sidebar-text-muted': colors.sidebarTextMuted,
    '--theme-primary-rgb':        hexToRgb(colors.primary),
    '--theme-bg-secondary':       isDark ? shiftHex(colors.background, 10) : shiftHex(colors.background, -5),
    '--theme-shadow':             isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.08)',
    '--theme-overlay':            'rgba(0,0,0,0.55)',
    '--theme-chart-grid':         isDark ? '#2a2a2a' : '#f0f0f0',
  }

  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v)
}

const DEFAULT_THEME = PRESET_THEMES[0]

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<ThemeConfig>(() => {
    try {
      const saved = localStorage.getItem('expense-app-theme')
      if (saved) {
        const p = JSON.parse(saved) as ThemeConfig
        if (p?.name && p?.colors) return p
      }
    } catch {}
    return DEFAULT_THEME
  })
  const [customColors, setCustomColors] = useState<ThemeColors>(currentTheme.colors)

  useEffect(() => { applyThemeToDOM(currentTheme) }, [])

  const setTheme = (theme: ThemeConfig) => {
    setCurrentTheme(theme)
    setCustomColors(theme.colors)
    localStorage.setItem('expense-app-theme', JSON.stringify(theme))
    applyThemeToDOM(theme)
  }

  const applyCustomColors = () => {
    const custom: ThemeConfig = { ...currentTheme, name: 'custom', label: 'Custom', colors: customColors }
    setCurrentTheme(custom)
    localStorage.setItem('expense-app-theme', JSON.stringify(custom))
    applyThemeToDOM(custom)
  }

  const resetToDefault = () => setTheme(DEFAULT_THEME)

  return (
    <ThemeContext.Provider value={{ currentTheme, customColors, setTheme, setCustomColors, applyCustomColors, resetToDefault }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
