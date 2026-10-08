import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

export interface CurrencyDef {
  code: string
  symbol: string
  rate: number // multiplier from ETB (base = 1)
  label: string
  decimals: number
}

// Static, approximate rates relative to ETB. In production these would be
// fetched from an FX service; for now they give customers a multi-currency view.
export const CURRENCIES: CurrencyDef[] = [
  { code: 'ETB', symbol: 'Br', rate: 1, label: 'Ethiopian Birr', decimals: 0 },
  { code: 'USD', symbol: '$', rate: 0.0074, label: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', rate: 0.0068, label: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', rate: 0.0058, label: 'British Pound', decimals: 2 },
  { code: 'KES', symbol: 'KSh', rate: 0.96, label: 'Kenyan Shilling', decimals: 0 },
]

const STORAGE_KEY = 'gebeya_currency'

let currentCurrency: CurrencyDef =
  CURRENCIES.find(c => c.code === localStorage?.getItem(STORAGE_KEY)) || CURRENCIES[0]

export function getCurrency(): CurrencyDef {
  return currentCurrency
}

export function setCurrency(code: string): void {
  const next = CURRENCIES.find(c => c.code === code)
  if (next) {
    currentCurrency = next
    try { localStorage.setItem(STORAGE_KEY, next.code) } catch { /* ignore */ }
  }
}

/** Convert an ETB amount (as stored in the DB) to the active currency. */
export function convert(amountETB: number, code?: string): number {
  const def = code ? CURRENCIES.find(c => c.code === code) || currentCurrency : currentCurrency
  return amountETB * def.rate
}

/** Format an ETB amount for display in the active (or given) currency. */
export function formatMoney(amountETB: number, code?: string): string {
  const def = code ? CURRENCIES.find(c => c.code === code) || currentCurrency : currentCurrency
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: def.code,
    minimumFractionDigits: def.decimals,
    maximumFractionDigits: def.decimals,
  }).format(amountETB * def.rate)
}

export interface CurrencyContextType {
  currency: CurrencyDef
  setCurrencyCode: (code: string) => void
  formatPrice: (amountETB: number) => string
  convertPrice: (amountETB: number) => number
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined)

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyDef>(currentCurrency)

  // Keep the module-level value in sync on first mount (handles late storage reads).
  useEffect(() => {
    const stored = localStorage?.getItem(STORAGE_KEY)
    const def = CURRENCIES.find(c => c.code === stored)
    if (def && def.code !== currency.code) {
      currentCurrency = def
      setCurrencyState(def)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setCurrencyCode = (code: string) => {
    const def = CURRENCIES.find(c => c.code === code)
    if (!def) return
    setCurrency(code)
    currentCurrency = def
    setCurrencyState(def)
  }

  const formatPrice = (amountETB: number) => {
    return formatMoney(amountETB, currency.code)
  }

  const convertPrice = (amountETB: number) => {
    return convert(amountETB, currency.code)
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrencyCode, formatPrice, convertPrice }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency(): CurrencyContextType {
  const ctx = useContext(CurrencyContext)
  if (!ctx) {
    return {
      currency: currentCurrency,
      setCurrencyCode: setCurrency,
      formatPrice: (amount: number) => formatMoney(amount, currentCurrency.code),
      convertPrice: (amount: number) => convert(amount, currentCurrency.code),
    }
  }
  return ctx
}
