// ── Currency master list ──────────────────────────────────────────────
export const CURRENCIES = [
  // Asia & Middle East
  'INR','USD','EUR','GBP','AED','SAR','SGD','JPY','CAD','AUD',
  'CHF','CNY','HKD','MXN','BRL','ZAR','THB','MYR','IDR','PHP',
  'KRW','SEK','NOK','DKK','NZD','TRY','EGP','PKR','BDT','LKR',
  'NPR','OMR','KWD','QAR','BHD','MOP','TWD','VND',
  // Africa
  'NGN','KES','GHS','TZS','UGX','ETB','RWF','MZN','ZMW','BWP',
  'NAD','MAD','TND','DZD','LYD','SDG','MWK','AOA','CDF','GMD',
  'MGA','MUR','SZL','LSL','SOS','DJF','ERN','XOF','XAF',
]

export const CURRENCY_SYMBOLS: Record<string, string> = {
  // Existing
  INR: '₹',  USD: '$',    EUR: '€',   GBP: '£',   AED: 'د.إ', SAR: '﷼',
  SGD: 'S$', JPY: '¥',   CAD: 'C$',  AUD: 'A$',  CHF: 'Fr',  CNY: '¥',
  HKD: 'HK$',MXN: '$',   BRL: 'R$',  ZAR: 'R',   THB: '฿',   MYR: 'RM',
  IDR: 'Rp', PHP: '₱',   KRW: '₩',   SEK: 'kr',  NOK: 'kr',  DKK: 'kr',
  NZD: 'NZ$',TRY: '₺',   EGP: 'E£',  PKR: '₨',   BDT: '৳',   LKR: 'Rs',
  NPR: 'Rs', OMR: 'ر.ع.',KWD: 'د.ك',QAR: 'ر.ق', BHD: '.د.ب',MOP: 'P',
  TWD: 'NT$',VND: '₫',
  // African currencies
  NGN: '₦',  KES: 'KSh', GHS: '₵',   TZS: 'TSh', UGX: 'USh', ETB: 'Br',
  RWF: 'Fr', MZN: 'MT',  ZMW: 'ZK',  BWP: 'P',   NAD: 'N$',  MAD: 'د.م.',
  TND: 'د.ت',DZD: 'دج',  LYD: 'ل.د', SDG: 'ج.س', MWK: 'MK',  AOA: 'Kz',
  CDF: 'FC', GMD: 'D',   MGA: 'Ar',  MUR: '₨',   SZL: 'L',   LSL: 'L',
  SOS: 'Sh', DJF: 'Fr',  ERN: 'Nfk', XOF: 'CFA', XAF: 'FCFA',
}

export const CURRENCY_NAMES: Record<string, string> = {
  // Existing
  INR: 'Indian Rupee',       USD: 'US Dollar',          EUR: 'Euro',
  GBP: 'British Pound',      AED: 'UAE Dirham',         SAR: 'Saudi Riyal',
  SGD: 'Singapore Dollar',   JPY: 'Japanese Yen',       CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar',  CHF: 'Swiss Franc',        CNY: 'Chinese Yuan',
  HKD: 'Hong Kong Dollar',   MXN: 'Mexican Peso',       BRL: 'Brazilian Real',
  ZAR: 'South African Rand', THB: 'Thai Baht',          MYR: 'Malaysian Ringgit',
  IDR: 'Indonesian Rupiah',  PHP: 'Philippine Peso',    KRW: 'South Korean Won',
  SEK: 'Swedish Krona',      NOK: 'Norwegian Krone',    DKK: 'Danish Krone',
  NZD: 'New Zealand Dollar', TRY: 'Turkish Lira',       EGP: 'Egyptian Pound',
  PKR: 'Pakistani Rupee',    BDT: 'Bangladeshi Taka',   LKR: 'Sri Lankan Rupee',
  NPR: 'Nepalese Rupee',     OMR: 'Omani Rial',         KWD: 'Kuwaiti Dinar',
  QAR: 'Qatari Riyal',       BHD: 'Bahraini Dinar',     MOP: 'Macanese Pataca',
  TWD: 'Taiwan Dollar',      VND: 'Vietnamese Dong',
  // African currencies
  NGN: 'Nigerian Naira',          KES: 'Kenyan Shilling',        GHS: 'Ghanaian Cedi',
  TZS: 'Tanzanian Shilling',      UGX: 'Ugandan Shilling',       ETB: 'Ethiopian Birr',
  RWF: 'Rwandan Franc',           MZN: 'Mozambican Metical',     ZMW: 'Zambian Kwacha',
  BWP: 'Botswana Pula',           NAD: 'Namibian Dollar',        MAD: 'Moroccan Dirham',
  TND: 'Tunisian Dinar',          DZD: 'Algerian Dinar',         LYD: 'Libyan Dinar',
  SDG: 'Sudanese Pound',          MWK: 'Malawian Kwacha',        AOA: 'Angolan Kwanza',
  CDF: 'Congolese Franc',         GMD: 'Gambian Dalasi',         MGA: 'Malagasy Ariary',
  MUR: 'Mauritian Rupee',         SZL: 'Swazi Lilangeni',        LSL: 'Lesotho Loti',
  SOS: 'Somali Shilling',         DJF: 'Djiboutian Franc',       ERN: 'Eritrean Nakfa',
  XOF: 'West African CFA Franc',  XAF: 'Central African CFA Franc',
}

// ISO country code for flag emoji (currency → country)
const CURRENCY_COUNTRY: Record<string, string> = {
  // Existing
  INR: 'IN', USD: 'US', EUR: 'EU', GBP: 'GB', AED: 'AE', SAR: 'SA',
  SGD: 'SG', JPY: 'JP', CAD: 'CA', AUD: 'AU', CHF: 'CH', CNY: 'CN',
  HKD: 'HK', MXN: 'MX', BRL: 'BR', ZAR: 'ZA', THB: 'TH', MYR: 'MY',
  IDR: 'ID', PHP: 'PH', KRW: 'KR', SEK: 'SE', NOK: 'NO', DKK: 'DK',
  NZD: 'NZ', TRY: 'TR', EGP: 'EG', PKR: 'PK', BDT: 'BD', LKR: 'LK',
  NPR: 'NP', OMR: 'OM', KWD: 'KW', QAR: 'QA', BHD: 'BH', MOP: 'MO',
  TWD: 'TW', VND: 'VN',
  // African currencies
  NGN: 'NG', KES: 'KE', GHS: 'GH', TZS: 'TZ', UGX: 'UG', ETB: 'ET',
  RWF: 'RW', MZN: 'MZ', ZMW: 'ZM', BWP: 'BW', NAD: 'NA', MAD: 'MA',
  TND: 'TN', DZD: 'DZ', LYD: 'LY', SDG: 'SD', MWK: 'MW', AOA: 'AO',
  CDF: 'CD', GMD: 'GM', MGA: 'MG', MUR: 'MU', SZL: 'SZ', LSL: 'LS',
  SOS: 'SO', DJF: 'DJ', ERN: 'ER', XOF: 'CI', XAF: 'CM',
}

/** Returns the flag emoji for a currency code (e.g. 'INR' → '🇮🇳'). */
export const currencyFlag = (currency: string): string => {
  const cc = CURRENCY_COUNTRY[currency]
  if (!cc) return '🌐'
  if (cc === 'EU') return '🇪🇺'
  // Regional indicator: 0x1F1E6 = 🇦 (A), offset by char code
  const cp = [...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)
  return String.fromCodePoint(...cp)
}

// ── Rate store ────────────────────────────────────────────────────────
let _rates: Record<string, number> = { INR: 1 }
let _ratesLoaded = false

export const loadRates = async (): Promise<void> => {
  try {
    const token = localStorage.getItem('accessToken')
    const r = await fetch('/api/currency/rates', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (r.ok) { _rates = await r.json(); _ratesLoaded = true }
  } catch { /* use fallback */ }
}

export const getRates      = () => _rates
export const isRatesLoaded = () => _ratesLoaded

// ── Conversion helpers ────────────────────────────────────────────────

/** Convert amount across any two currencies using base-INR rates. */
export const convertCross = (
  amount: number, from: string, to: string, rates = _rates,
): number => {
  if (from === to) return amount
  return (amount / (rates[from] ?? 1)) * (rates[to] ?? 1)
}

/** 1 unit of `from` in `to` currency. */
export const getRate = (from: string, to: string, rates = _rates): number => {
  if (from === to) return 1
  return (rates[to] ?? 1) / (rates[from] ?? 1)
}

export const convert = (amountInINR: number, toCurrency: string): number =>
  amountInINR * (_rates[toCurrency] ?? 1)

export const sym = (currency: string): string =>
  CURRENCY_SYMBOLS[currency] ?? currency

export const fmt = (amount: number, currency: string): string => {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US'
  return `${sym(currency)}${amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const formatAmount = (amountInINR: number, currency: string): string =>
  fmt(convert(amountInINR, currency), currency)
