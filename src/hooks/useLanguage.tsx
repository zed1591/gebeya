import { createContext, useContext, useState, ReactNode, useEffect } from 'react'
import type { Language } from '../lib/i18n'
import { translations } from '../lib/i18n'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: typeof translations.en
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('gebeya-language')
    return (saved === 'en' || saved === 'am') ? saved : 'en'
  })

  useEffect(() => {
    localStorage.setItem('gebeya-language', language)
    document.documentElement.lang = language === 'am' ? 'am' : 'en'
  }, [language])

  const t = translations[language]

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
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
