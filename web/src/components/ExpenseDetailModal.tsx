import React from 'react'
import { X, ExternalLink, CheckCircle, XCircle, Clock, TrendingUp, AlertCircle, Download } from 'lucide-react'
import { CURRENCY_SYMBOLS } from '../services/currency'
import { downloadFromUrl } from '../utils/download'

interface Props {
  expense: any
  onClose: () => void
  /** Override the company currency shown — use when the parent has already loaded the current setting */
  currentCompanyCurrency?: string
}

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING:  { bg: 'rgba(234,179,8,0.15)',  text: '#fbbf24' },
  APPROVED: { bg: 'rgba(34,197,94,0.15)',  text: '#4ade80' },
  REJECTED: { bg: 'rgba(239,68,68,0.15)',  text: '#f87171' },
}
const STATUS_ICONS: Record<string, React.ReactNode> = {
  PENDING:  <Clock size={13} />,
  APPROVED: <CheckCircle size={13} />,
  REJECTED: <XCircle size={13} />,
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

export default function ExpenseDetailModal({ expense: e, onClose, currentCompanyCurrency }: Props) {
  const status = STATUS_COLORS[e.status] ?? { bg: 'rgba(107,114,128,0.15)', text: 'var(--theme-text-muted)' }

  // Prefer the parent-supplied current company currency over the snapshot stored on the expense.
  // The backend recalculates convertedAmount against the current currency on every fetch,
  // so e.companyCurrency is already correct for freshly-fetched data; this prop is a safety net.
  const compCurrency  = currentCompanyCurrency ?? e.companyCurrency ?? 'INR'
  const origCurrency  = e.originalCurrency ?? null
  const compSym       = CURRENCY_SYMBOLS[compCurrency]  ?? compCurrency
  const origSym       = origCurrency ? (CURRENCY_SYMBOLS[origCurrency] ?? origCurrency) : null

  const hasCurrencyData = origCurrency != null
  const isSameCurrency  = origCurrency === compCurrency

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--theme-overlay)' }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--theme-card)',
          border: '1px solid var(--theme-border)',
          boxShadow: '0 24px 64px var(--theme-shadow)',
        }}
        onClick={ev => ev.stopPropagation()}
      >
        {/* ── Header ─────────────────────────────────────── */}
        <div
          className="flex items-center justify-between p-5 border-b sticky top-0"
          style={{ backgroundColor: 'var(--theme-card)', borderBottomColor: 'var(--theme-border)', zIndex: 1 }}
        >
          <h2 className="font-bold text-lg" style={{ color: 'var(--theme-text)' }}>Expense Details</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition-opacity hover:opacity-70"
            style={{ color: 'var(--theme-text-muted)', backgroundColor: 'var(--theme-card-hover)' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">

          {/* ── Title + status ─────────────────────────────── */}
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-bold text-xl" style={{ color: 'var(--theme-text)' }}>{e.title}</h3>
              {e.employeeName && (
                <p className="text-sm mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>
                  Submitted by{' '}
                  <span className="font-medium" style={{ color: 'var(--theme-text)' }}>{e.employeeName}</span>
                </p>
              )}
            </div>
            <div className="text-right shrink-0 ml-4">
              {/* Show company currency amount prominently */}
              <p className="text-2xl font-bold" style={{ color: 'var(--theme-text)' }}>
                {compSym}{Number(e.convertedAmount ?? e.amount).toFixed(2)}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>{compCurrency}</p>
              <span
                className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-semibold mt-1"
                style={{ backgroundColor: status.bg, color: status.text }}
              >
                {STATUS_ICONS[e.status]} {e.status}
              </span>
            </div>
          </div>

          {/* ── Core fields ────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" value={e.category?.replace(/_/g, ' ')} />
            <Field label="Date"     value={e.expenseDate} />
            {e.eventName     && <Field label="Event / Trip" value={e.eventName} />}
            {e.vendorName    && <Field label="Vendor"       value={e.vendorName} />}
            {e.invoiceNumber && <Field label="Invoice #"    value={e.invoiceNumber} />}
          </div>

          {/* ── Currency Conversion section — always shown ── */}
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: '1px solid var(--theme-border)' }}
          >
            {/* Section header */}
            <div
              className="flex items-center gap-2 px-4 py-2.5"
              style={{ backgroundColor: 'var(--theme-card-hover)', borderBottom: '1px solid var(--theme-border)' }}
            >
              <TrendingUp size={14} style={{ color: 'var(--theme-primary)' }} />
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--theme-primary)' }}>
                Currency Conversion
              </p>
            </div>

            {!hasCurrencyData ? (
              /* No conversion data (old expense before multi-currency feature) */
              <div className="flex items-center gap-2.5 px-4 py-4"
                style={{ backgroundColor: 'var(--theme-card)' }}>
                <AlertCircle size={15} style={{ color: 'var(--theme-text-muted)', flexShrink: 0 }} />
                <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>
                  Conversion not available — this expense was submitted before multi-currency support.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-0" style={{ backgroundColor: 'var(--theme-card)' }}>

                {/* Employee Amount */}
                <CurrencyRow
                  label="Employee Amount"
                  value={`${origSym}${Number(e.originalAmount ?? e.amount).toFixed(2)}`}
                  sub={origCurrency ?? compCurrency}
                  highlight
                />

                {/* Employee Currency */}
                <CurrencyRow
                  label="Employee Currency"
                  value={origCurrency ?? compCurrency}
                  sub={CURRENCY_SYMBOLS[origCurrency ?? compCurrency] ?? ''}
                />

                {/* Exchange Rate */}
                <CurrencyRow
                  label="Exchange Rate"
                  value={
                    isSameCurrency || !e.exchangeRate
                      ? 'No conversion (same currency)'
                      : `1 ${origCurrency} = ${compSym}${Number(e.exchangeRate).toFixed(4)}`
                  }
                  sub={isSameCurrency ? '' : compCurrency}
                  fullWidth
                />

                {/* Converted Amount */}
                <CurrencyRow
                  label="Converted Amount"
                  value={`${compSym}${Number(e.convertedAmount ?? e.amount).toFixed(2)}`}
                  sub={compCurrency}
                  highlight
                />

                {/* Company Currency */}
                <CurrencyRow
                  label="Company Currency"
                  value={compCurrency}
                  sub={CURRENCY_SYMBOLS[compCurrency] ?? ''}
                />

                {/* Conversion Date */}
                <CurrencyRow
                  label="Conversion Date"
                  value={formatDate(e.conversionDate ?? e.createdAt)}
                  fullWidth
                />
              </div>
            )}
          </div>

          {/* ── Description ────────────────────────────────── */}
          {e.description && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider mb-1"
                style={{ color: 'var(--theme-text-muted)' }}>Description</p>
              <p className="text-sm rounded-xl p-3"
                style={{ color: 'var(--theme-text)', backgroundColor: 'var(--theme-bg-secondary)', border: '1px solid var(--theme-border)' }}>
                {e.description}
              </p>
            </div>
          )}

          {/* ── Invoice ────────────────────────────────────── */}
          {e.invoiceUrl && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--theme-text-muted)' }}>Invoice</p>
                {e.invoiceDownloadUrl && (
                  <button onClick={() => downloadFromUrl(e.invoiceDownloadUrl)}
                    className="flex items-center gap-1 text-xs hover:opacity-70 transition"
                    style={{ color: 'var(--theme-primary)' }}>
                    <Download size={12} /> Download
                  </button>
                )}
              </div>
              {e.invoiceUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                <img src={e.invoiceUrl} alt="Invoice"
                  className="w-full rounded-xl max-h-64 object-contain"
                  style={{ border: `1px solid var(--theme-border)`, backgroundColor: 'var(--theme-bg-secondary)' }} />
              ) : (
                <a href={e.invoiceUrl} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-sm hover:underline"
                  style={{ color: 'var(--theme-primary)' }}>
                  <ExternalLink size={14} /> View Invoice Document
                </a>
              )}
            </div>
          )}

          {/* ── Attachment ─────────────────────────────────── */}
          {e.attachmentUrl && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--theme-text-muted)' }}>Attached Document</p>
                {e.attachmentDownloadUrl && (
                  <button onClick={() => downloadFromUrl(e.attachmentDownloadUrl)}
                    className="flex items-center gap-1 text-xs hover:opacity-70 transition"
                    style={{ color: 'var(--theme-primary)' }}>
                    <Download size={12} /> Download
                  </button>
                )}
              </div>
              {e.attachmentUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                <img src={e.attachmentUrl} alt="Attachment"
                  className="w-full rounded-xl max-h-64 object-contain"
                  style={{ border: `1px solid var(--theme-border)`, backgroundColor: 'var(--theme-bg-secondary)' }} />
              ) : (
                <a href={e.attachmentUrl} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-sm hover:underline"
                  style={{ color: 'var(--theme-primary)' }}>
                  <ExternalLink size={14} /> View Attached Document
                </a>
              )}
            </div>
          )}

          {/* ── Admin comment ──────────────────────────────── */}
          {e.adminComment && (
            <div className="rounded-xl p-4"
              style={{ backgroundColor: `rgba(var(--theme-primary-rgb),0.08)`, border: `1px solid rgba(var(--theme-primary-rgb),0.2)` }}>
              <p className="text-xs font-bold mb-1" style={{ color: 'var(--theme-primary)' }}>Admin Comment</p>
              <p className="text-sm italic" style={{ color: 'var(--theme-text)' }}>"{e.adminComment}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Sub-components ───────────────────────────────────────────── */

function Field({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5"
        style={{ color: 'var(--theme-text-muted)' }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: 'var(--theme-text)' }}>{value}</p>
    </div>
  )
}

function CurrencyRow({
  label, value, sub, highlight = false, fullWidth = false,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
  fullWidth?: boolean
}) {
  return (
    <div
      className={fullWidth ? 'col-span-2' : ''}
      style={{
        padding: '10px 16px',
        borderBottom: '1px solid var(--theme-border)',
        borderRight: !fullWidth ? '1px solid var(--theme-border)' : undefined,
      }}
    >
      <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5"
        style={{ color: 'var(--theme-text-muted)' }}>
        {label}
      </p>
      <p
        className={`text-sm ${highlight ? 'font-bold' : 'font-medium'}`}
        style={{ color: highlight ? 'var(--theme-primary)' : 'var(--theme-text)' }}
      >
        {value}
      </p>
      {sub && (
        <p className="text-[10px] mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>{sub}</p>
      )}
    </div>
  )
}
