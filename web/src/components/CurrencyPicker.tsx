import React, { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronDown, Search, Check, Lock } from 'lucide-react'
import {
  CURRENCIES, CURRENCY_SYMBOLS, CURRENCY_NAMES, currencyFlag,
} from '../services/currency'

interface Props {
  value: string
  onChange: (currency: string) => void
  disabled?: boolean
  label?: string
  /** Shows a lock icon and "Company setting" tooltip when true. */
  readonly?: boolean
}

export default function CurrencyPicker({
  value, onChange, disabled = false, label, readonly = false,
}: Props) {
  const [open, setOpen]     = useState(false)
  const [search, setSearch] = useState('')
  const containerRef        = useRef<HTMLDivElement>(null)
  const searchRef           = useRef<HTMLInputElement>(null)

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Focus search when opened
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 60)
  }, [open])

  const filtered = CURRENCIES.filter(c => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      c.toLowerCase().includes(q) ||
      (CURRENCY_NAMES[c] ?? '').toLowerCase().includes(q) ||
      (CURRENCY_SYMBOLS[c] ?? '').toLowerCase().includes(q)
    )
  })

  const handleSelect = useCallback((currency: string) => {
    onChange(currency)
    setOpen(false)
    setSearch('')
  }, [onChange])

  const toggle = () => {
    if (disabled || readonly) return
    setOpen(o => !o)
  }

  const flag = currencyFlag(value)
  const sym  = CURRENCY_SYMBOLS[value] ?? ''
  const name = CURRENCY_NAMES[value]   ?? value

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5">
          {label}
          {readonly && <Lock size={11} className="text-gray-400" />}
        </label>
      )}

      {/* Trigger */}
      <button
        type="button"
        onClick={toggle}
        className={[
          'w-full flex items-center gap-2.5 border rounded-xl px-3.5 py-2.5 text-sm transition-all text-left',
          disabled || readonly
            ? 'bg-gray-50 border-gray-200 cursor-default text-gray-500'
            : open
            ? 'border-blue-500 ring-2 ring-blue-100 bg-white'
            : 'border-gray-300 bg-white hover:border-blue-400 cursor-pointer',
        ].join(' ')}
      >
        {/* Flag */}
        <span className="text-xl leading-none shrink-0" aria-hidden="true">{flag}</span>

        {/* Code + name */}
        <div className="flex-1 min-w-0">
          <span className="font-bold text-gray-800">{value}</span>
          <span className="text-gray-400 text-xs ml-2 hidden sm:inline truncate">{name}</span>
        </div>

        {/* Symbol */}
        <span className="font-semibold text-gray-500 shrink-0 text-base">{sym}</span>

        {/* Caret or Lock */}
        {readonly ? (
          <Lock size={13} className="text-gray-400 shrink-0" />
        ) : (
          <ChevronDown
            size={15}
            className={`text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        )}
      </button>

      {/* Dropdown */}
      {open && !disabled && !readonly && (
        <div
          className="absolute z-[200] mt-1.5 rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden"
          style={{ width: 'max(100%, 300px)', maxHeight: 320 }}
        >
          {/* Search bar */}
          <div className="p-2.5 border-b border-gray-100 sticky top-0 bg-white z-10">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={searchRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search currency or country…"
                className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-400"
              />
            </div>
          </div>

          {/* Currency list */}
          <div className="overflow-y-auto" style={{ maxHeight: 242 }}>
            {filtered.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-6">No currencies found</p>
            ) : (
              filtered.map(c => {
                const isSelected = c === value
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleSelect(c)}
                    className={[
                      'w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left',
                      isSelected
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-700 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    {/* Flag */}
                    <span className="text-xl leading-none shrink-0 w-7 text-center">
                      {currencyFlag(c)}
                    </span>

                    {/* Code + name */}
                    <div className="flex-1 min-w-0">
                      <span className={`font-bold ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
                        {c}
                      </span>
                      <span className="text-xs text-gray-400 ml-2 truncate">
                        {CURRENCY_NAMES[c]}
                      </span>
                    </div>

                    {/* Symbol */}
                    <span className={`font-semibold text-sm shrink-0 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`}>
                      {CURRENCY_SYMBOLS[c]}
                    </span>

                    {/* Check */}
                    {isSelected && <Check size={14} className="text-blue-600 shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
