import { createContext, useContext, ReactNode, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { Language } from '../lib/i18n'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string, opts?: Record<string, unknown>) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { i18n: i18nInstance, t } = useTranslation()

  const setLanguage = (lang: Language) => {
    i18nInstance.changeLanguage(lang)
    localStorage.setItem('gebeya-language', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = 'ltr'
  }

  // Keep the lang attribute in sync if changed elsewhere (e.g. detector).
  useEffect(() => {
    document.documentElement.lang = i18nInstance.language
  }, [i18nInstance.language])

  const customT = (key: string, opts?: Record<string, unknown>): string => {
    let result = t(key, opts)
    if (opts && typeof result === 'string') {
      for (const [k, v] of Object.entries(opts)) {
        if (v !== undefined && v !== null) {
          const valStr = String(v)
          result = result.split(`{{${k}}}`).join(valStr).split(`{${k}}`).join(valStr)
        }
      }
    }
    return result
  }

  const value: LanguageContextType = {
    language: (i18nInstance.language || 'en') as Language,
    setLanguage,
    t: customT,
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

const defaultLanguageContext: LanguageContextType = {
  language: 'en',
  setLanguage: () => {},
  t: (key: string, opts?: Record<string, unknown>) => {
    let text = key
    if (opts) {
      Object.entries(opts).forEach(([k, v]) => {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      })
    }
    return text
  }
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  return context ?? defaultLanguageContext
}

