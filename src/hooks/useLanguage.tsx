import { createContext, useContext, ReactNode, useEffect, useState, useMemo, useCallback } from 'react'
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
  const [language, setLanguageState] = useState<Language>(
    () => (i18nInstance.language as Language) || (localStorage?.getItem('gebeya-language') as Language) || 'en'
  )

  useEffect(() => {
    const onLanguageChanged = (lng: string) => {
      setLanguageState(lng as Language)
      document.documentElement.lang = lng
      document.documentElement.dir = 'ltr'
    }
    i18nInstance.on('languageChanged', onLanguageChanged)
    return () => {
      i18nInstance.off('languageChanged', onLanguageChanged)
    }
  }, [i18nInstance])

  const setLanguage = useCallback((lang: Language) => {
    i18nInstance.changeLanguage(lang).catch(() => {})
    setLanguageState(lang)
    try {
      localStorage.setItem('gebeya-language', lang)
    } catch { /* ignore */ }
    document.documentElement.lang = lang
    document.documentElement.dir = 'ltr'
  }, [i18nInstance])

  const customT = useCallback((key: string, opts?: Record<string, unknown>): string => {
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
  }, [t])

  const value: LanguageContextType = useMemo(() => ({
    language,
    setLanguage,
    t: customT,
  }), [language, setLanguage, customT])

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

