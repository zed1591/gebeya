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

  const value: LanguageContextType = {
    language: (i18nInstance.language || 'en') as Language,
    setLanguage,
    t: ((key: string, opts?: Record<string, unknown>) => t(key, opts)) as LanguageContextType['t'],
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
