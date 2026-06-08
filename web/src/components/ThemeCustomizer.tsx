import React, { useState } from 'react'
import { X, Palette, Check, RotateCcw, Save, ChevronDown } from 'lucide-react'
import { useTheme, PRESET_THEMES, ThemeColors, ThemeConfig } from '../context/ThemeContext'

interface Props { isOpen: boolean; onClose: () => void }

const COLOR_FIELDS: { key: keyof ThemeColors; label: string; group: string }[] = [
  { key: 'background',       label: 'Background',    group: 'Layout' },
  { key: 'sidebar',          label: 'Sidebar',        group: 'Layout' },
  { key: 'header',           label: 'Header',         group: 'Layout' },
  { key: 'card',             label: 'Card',           group: 'Layout' },
  { key: 'primary',          label: 'Primary',        group: 'Brand' },
  { key: 'accent',           label: 'Accent',         group: 'Brand' },
  { key: 'text',             label: 'Text',           group: 'Typography' },
  { key: 'textMuted',        label: 'Text Muted',     group: 'Typography' },
  { key: 'sidebarText',      label: 'Sidebar Text',   group: 'Typography' },
  { key: 'border',           label: 'Border',         group: 'Utility' },
  { key: 'input',            label: 'Input BG',       group: 'Utility' },
  { key: 'success',          label: 'Success',        group: 'Status' },
  { key: 'warning',          label: 'Warning',        group: 'Status' },
  { key: 'danger',           label: 'Danger',         group: 'Status' },
]

const GROUPS = ['Layout', 'Brand', 'Typography', 'Utility', 'Status']

function MiniPreview({ colors, isDark }: { colors: ThemeColors; isDark: boolean }) {
  return (
    <div className="rounded-xl overflow-hidden text-[10px] select-none" style={{ border: `1px solid ${colors.border}`, boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.5)' : '0 2px 12px rgba(0,0,0,0.08)' }}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-2.5 py-1.5" style={{ backgroundColor: colors.header, borderBottom: `1px solid ${colors.border}` }}>
        <span className="font-bold" style={{ color: colors.primary, fontSize: 9 }}>Afro Expense</span>
        <div className="flex gap-1">
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors.danger }} />
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors.warning }} />
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors.success }} />
        </div>
      </div>

      <div className="flex" style={{ minHeight: 80 }}>
        {/* Sidebar */}
        <div className="w-14 flex flex-col gap-1 p-1.5" style={{ backgroundColor: colors.sidebar }}>
          {['Dashboard', 'Expenses', 'Reports'].map((item, i) => (
            <div key={item} className="rounded px-1 py-0.5" style={{
              backgroundColor: i === 0 ? `${colors.primary}30` : 'transparent',
              color: i === 0 ? colors.primary : colors.sidebarTextMuted,
              fontSize: 7,
              fontWeight: i === 0 ? 600 : 400,
            }}>{item}</div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 p-2 space-y-1.5" style={{ backgroundColor: colors.background }}>
          {/* Stat cards row */}
          <div className="flex gap-1">
            {[colors.success, colors.primary, colors.warning].map((c, i) => (
              <div key={i} className="flex-1 rounded p-1" style={{ backgroundColor: `${c}18`, border: `1px solid ${c}30` }}>
                <div className="w-2 h-2 rounded-full mb-0.5" style={{ backgroundColor: c }} />
                <div className="h-1 rounded" style={{ backgroundColor: c, opacity: 0.7 }} />
              </div>
            ))}
          </div>
          {/* Card */}
          <div className="rounded p-1.5" style={{ backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
            <div className="h-1 rounded mb-1 w-3/4" style={{ backgroundColor: colors.text, opacity: 0.5 }} />
            <div className="h-0.5 rounded w-1/2" style={{ backgroundColor: colors.textMuted, opacity: 0.4 }} />
          </div>
          {/* Button */}
          <div className="rounded py-0.5 text-center" style={{ backgroundColor: colors.primary, fontSize: 7, color: '#fff', fontWeight: 600 }}>
            + New Expense
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ThemeCustomizer({ isOpen, onClose }: Props) {
  const { currentTheme, customColors, setTheme, setCustomColors, applyCustomColors, resetToDefault } = useTheme()
  const [tab, setTab]                     = useState<'presets' | 'custom'>('presets')
  const [expandedGroup, setExpandedGroup] = useState<string | null>('Layout')

  const isBlackGold   = currentTheme.name === 'black-gold'
  const blackGoldTheme = PRESET_THEMES.find(t => t.name === 'black-gold')!
  const previewColors  = tab === 'custom' ? customColors : currentTheme.colors

  const handleColor = (key: keyof ThemeColors, val: string) =>
    setCustomColors({ ...customColors, [key]: val })

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:bg-black/20"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Panel */}
      <div
        role="dialog"
        aria-label="Theme Customizer"
        className="fixed top-0 right-0 h-full z-50 flex flex-col"
        style={{
          width: 'clamp(288px, 24vw, 340px)',
          backgroundColor: 'var(--theme-sidebar)',
          borderLeft: '1px solid var(--theme-border)',
          boxShadow: '-6px 0 32px var(--theme-shadow)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* ── Header ─────────────────────────────── */}
        <div
          className="flex items-center justify-between px-4 py-3.5 shrink-0"
          style={{ borderBottom: '1px solid var(--theme-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))' }}>
              <Palette size={14} color="#fff" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight" style={{ color: 'var(--theme-text)' }}>Theme</p>
              <p className="text-[10px] leading-tight" style={{ color: 'var(--theme-text-muted)' }}>
                {currentTheme.label}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-opacity hover:opacity-70"
            style={{ backgroundColor: 'var(--theme-card-hover)', color: 'var(--theme-text-muted)' }}
          >
            <X size={14} />
          </button>
        </div>

        {/* ── Black & Gold Feature Toggle ──────── */}
        <div className="mx-3 mt-3 mb-1 shrink-0 rounded-xl overflow-hidden" style={{ border: `1px solid ${isBlackGold ? '#D4AF37' : 'var(--theme-border)'}`, boxShadow: isBlackGold ? '0 0 20px rgba(212,175,55,0.3)' : 'none', transition: 'box-shadow 0.4s' }}>
          <div
            className="relative p-3.5"
            style={{
              background: isBlackGold
                ? 'linear-gradient(135deg, #111 0%, #1a1a1a 40%, #2a2200 100%)'
                : 'var(--theme-card)',
            }}
          >
            {/* Gold shimmer strip */}
            {isBlackGold && (
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: 'linear-gradient(90deg, transparent, #D4AF37, #FFD700, #D4AF37, transparent)' }} />
            )}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="text-lg leading-none select-none">✦</div>
                <div>
                  <p className="text-sm font-bold" style={{ color: isBlackGold ? '#F5F5F5' : 'var(--theme-text)' }}>
                    Black &amp; Gold
                  </p>
                  <p className="text-[10px]" style={{ color: isBlackGold ? '#A0A0A0' : 'var(--theme-text-muted)' }}>
                    Premium luxury dark theme
                  </p>
                </div>
              </div>

              {/* Toggle switch */}
              <button
                onClick={() => isBlackGold ? setTheme(PRESET_THEMES[0]) : setTheme(blackGoldTheme)}
                aria-checked={isBlackGold}
                role="switch"
                className="shrink-0 relative rounded-full focus:outline-none"
                style={{
                  width: 46, height: 26,
                  background: isBlackGold
                    ? 'linear-gradient(90deg, #b8962e, #D4AF37, #FFD700)'
                    : 'var(--theme-card-hover)',
                  border: `1px solid ${isBlackGold ? '#D4AF37' : 'var(--theme-border)'}`,
                  transition: 'background 0.3s, border-color 0.3s',
                }}
              >
                <span
                  className="absolute top-0.5 rounded-full"
                  style={{
                    width: 22, height: 22,
                    left: isBlackGold ? 22 : 2,
                    background: isBlackGold ? '#fff' : 'var(--theme-text-muted)',
                    transition: 'left 0.25s cubic-bezier(0.4,0,0.2,1)',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                  }}
                />
              </button>
            </div>
          </div>
        </div>

        {/* ── Tabs ────────────────────────────────── */}
        <div className="flex mx-3 mt-2 rounded-lg overflow-hidden shrink-0" style={{ backgroundColor: 'var(--theme-card-hover)', border: '1px solid var(--theme-border)' }}>
          {(['presets', 'custom'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex-1 py-2 text-xs font-semibold capitalize transition-all"
              style={{
                borderRadius: '0.375rem',
                backgroundColor: tab === t ? 'var(--theme-primary)' : 'transparent',
                color: tab === t ? '#fff' : 'var(--theme-text-muted)',
                margin: 2,
              }}
            >
              {t === 'presets' ? 'Presets' : 'Custom Colors'}
            </button>
          ))}
        </div>

        {/* ── Scrollable body ─────────────────────── */}
        <div className="flex-1 overflow-y-auto mt-2">

          {/* ·· Presets tab ·· */}
          {tab === 'presets' && (
            <div className="px-3 pb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--theme-text-muted)' }}>
                Select a Theme
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_THEMES.map(theme => {
                  const active = currentTheme.name === theme.name
                  return (
                    <button
                      key={theme.name}
                      onClick={() => setTheme(theme)}
                      className="relative rounded-xl text-left overflow-hidden"
                      style={{
                        backgroundColor: theme.colors.card,
                        border: `${active ? 2 : 1}px solid ${active ? theme.colors.primary : theme.colors.border}`,
                        boxShadow: active ? `0 0 0 3px ${theme.colors.primary}33` : 'none',
                        transition: 'transform 0.15s, box-shadow 0.15s',
                      }}
                      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.transform = 'scale(1.03)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1)' }}
                    >
                      {/* Mini color strip */}
                      <div className="flex h-5 w-full">
                        <div className="flex-1" style={{ backgroundColor: theme.colors.sidebar }} />
                        <div className="flex-1" style={{ backgroundColor: theme.colors.primary }} />
                        <div className="flex-1" style={{ backgroundColor: theme.colors.background }} />
                      </div>

                      <div className="px-2 py-1.5">
                        <p className="text-[11px] font-bold" style={{ color: theme.colors.text }}>{theme.label}</p>
                        <p className="text-[9px]" style={{ color: theme.colors.textMuted }}>{theme.isDark ? 'Dark' : 'Light'}</p>
                      </div>

                      {active && (
                        <div
                          className="absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: theme.colors.primary }}
                        >
                          <Check size={9} color="#fff" strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* ·· Custom Colors tab ·· */}
          {tab === 'custom' && (
            <div className="px-3 pb-3 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--theme-text-muted)' }}>
                Customize Colors
              </p>
              {GROUPS.map(group => {
                const fields = COLOR_FIELDS.filter(f => f.group === group)
                const open = expandedGroup === group
                return (
                  <div key={group} className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--theme-border)' }}>
                    <button
                      className="w-full flex items-center justify-between px-3 py-2.5 text-left"
                      style={{ backgroundColor: 'var(--theme-card)' }}
                      onClick={() => setExpandedGroup(open ? null : group)}
                    >
                      <span className="text-xs font-semibold" style={{ color: 'var(--theme-text)' }}>{group}</span>
                      <ChevronDown size={13} style={{ color: 'var(--theme-text-muted)', transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                    </button>
                    {open && (
                      <div style={{ backgroundColor: 'var(--theme-bg-secondary)', borderTop: '1px solid var(--theme-border)' }}>
                        {fields.map(({ key, label }) => (
                          <div key={key} className="flex items-center justify-between gap-2 px-3 py-2" style={{ borderBottom: '1px solid var(--theme-border)' }}>
                            <label className="text-xs flex-1" style={{ color: 'var(--theme-text)' }}>{label}</label>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                                {customColors[key].toUpperCase().slice(0, 7)}
                              </span>
                              <div className="relative">
                                <div
                                  className="w-7 h-7 rounded-lg overflow-hidden cursor-pointer"
                                  style={{ border: '2px solid var(--theme-border)', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}
                                >
                                  <input
                                    type="color"
                                    value={customColors[key].startsWith('rgba') ? '#888888' : customColors[key]}
                                    onChange={e => handleColor(key, e.target.value)}
                                    className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] cursor-pointer opacity-0"
                                  />
                                  <div className="w-full h-full" style={{ backgroundColor: customColors[key] }} />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* ·· Live Preview (always visible) ·· */}
          <div className="px-3 pb-3" style={{ borderTop: '1px solid var(--theme-border)' }}>
            <p className="text-[10px] font-bold uppercase tracking-widest py-2.5" style={{ color: 'var(--theme-text-muted)' }}>
              Live Preview
            </p>
            <MiniPreview colors={previewColors} isDark={currentTheme.isDark} />
          </div>
        </div>

        {/* ── Footer actions ───────────────────── */}
        <div className="px-3 py-3 space-y-2 shrink-0" style={{ borderTop: '1px solid var(--theme-border)' }}>
          {tab === 'custom' && (
            <button
              onClick={applyCustomColors}
              className="w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))', color: '#fff' }}
            >
              <Save size={13} strokeWidth={2.5} />
              Apply Changes
            </button>
          )}
          <button
            onClick={() => { resetToDefault(); setTab('presets') }}
            className="w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-70"
            style={{ backgroundColor: 'var(--theme-card)', color: 'var(--theme-text-muted)', border: '1px solid var(--theme-border)' }}
          >
            <RotateCcw size={11} />
            Reset to Default
          </button>
        </div>
      </div>
    </>
  )
}
