import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Mail, Phone, MessageCircle } from 'lucide-react'
import { useLanguage } from '../hooks/useLanguage'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getSiteOrigin } from '../lib/appUrl'
import { supabase } from '../lib/supabase'
import logoImg from '../images/logo-emblem.png'

interface FooterCategory {
  id: string
  name: string
}

export default function Footer() {
  const { t, language } = useLanguage()
  const [categories, setCategories] = useState<FooterCategory[]>(() => {
    try {
      const cached = sessionStorage.getItem('gebeya_cached_categories')
      return cached ? (JSON.parse(cached) as FooterCategory[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (categories.length > 0) return
    let active = true
    supabase
      .from('categories')
      .select('id, name')
      .order('name', { ascending: true })
      .limit(4)
      .then(({ data }) => {
        if (active && data && data.length > 0) {
          setCategories(data)
        }
      })
    return () => {
      active = false
    }
  }, [categories.length])

  const shopLinks = [
    { label: t('allProductsLink'), to: '/products' },
    { label: t('categories'), to: '/categories' },
    ...categories.slice(0, 4).map(cat => ({
      label: translateCategoryName(cat.name, language),
      to: getCategoryPath(cat.name),
    })),
    { label: t('bestsellers'), to: '/bestsellers' },
    { label: t('bundles'), to: '/bundles' },
  ]
  const makeMoneyLinks = [{ label: t('sellOnMudayHub'), to: '/become-vendor' }]
  const helpLinks = [
    { label: t('myAccount'), to: '/account' },
    { label: t('yourOrders'), to: '/account?tab=orders' },
    { label: t('shippingRatesPolicies'), to: '/contact' },
    { label: t('returnsReplacements'), to: '/contact' },
    { label: t('helpCenter'), to: '/contact' },
  ]

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand column */}
          <div className="footer-brand-col">
            <Link to="/" className="footer-brand-logo">
              <img src={logoImg} alt="MudayHub" className="brand-emblem-mono" />
              <div className="footer-brand-text">
                <div className="footer-brand-row">
                  <span className="footer-wordmark">MudayHub</span>
                  <span className="footer-badge">Marketplace</span>
                </div>
                <span className="footer-brand-sub">ሙዳይ ሀብ &bull; ገበያ</span>
              </div>
            </Link>
            <p className="footer-brand-desc">
              {t('footerDesc')}
            </p>

            {(import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS || import.meta.env.VITE_PUBLIC_CONTACT_PHONE || import.meta.env.VITE_PUBLIC_CONTACT_EMAIL) && (
              <div className="footer-contact">
                {import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS && (
                  <div className="footer-contact-item"><MapPin size={14} />{import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS}</div>
                )}
                {import.meta.env.VITE_PUBLIC_CONTACT_PHONE && (
                  <div className="footer-contact-item"><Phone size={14} />{import.meta.env.VITE_PUBLIC_CONTACT_PHONE}</div>
                )}
                {import.meta.env.VITE_PUBLIC_CONTACT_EMAIL && (
                  <div className="footer-contact-item">
                    <Mail size={14} />
                    <a href={`mailto:${import.meta.env.VITE_PUBLIC_CONTACT_EMAIL}`}>{import.meta.env.VITE_PUBLIC_CONTACT_EMAIL}</a>
                  </div>
                )}
              </div>
            )}

            {(import.meta.env.VITE_LINKEDIN_LINK?.trim() || import.meta.env.VITE_TELEGRAM_LINK?.trim()) && (
              <div className="footer-socials">
                {import.meta.env.VITE_LINKEDIN_LINK?.trim() && (
                  <a
                    href={import.meta.env.VITE_LINKEDIN_LINK.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-btn"
                    aria-label="LinkedIn"
                    title="MudayHub on LinkedIn"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect x="2" y="9" width="4" height="12" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  </a>
                )}
                {import.meta.env.VITE_TELEGRAM_LINK?.trim() && (
                  <a
                    href={import.meta.env.VITE_TELEGRAM_LINK.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-btn"
                    aria-label="Telegram Community"
                    title="Join our Telegram Community"
                  >
                    <MessageCircle size={15} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Shop links */}
          <div>
            <h4 className="footer-col-title">{t('shopColTitle')}</h4>
            <nav className="footer-nav" aria-label="Shop links">
              {shopLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>

          {/* Make Money links */}
          <div>
            <h4 className="footer-col-title">{t('makeMoneyColTitle')}</h4>
            <nav className="footer-nav" aria-label="Seller links">
              {makeMoneyLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>

          {/* Help links */}
          <div>
            <h4 className="footer-col-title">{t('helpColTitle')}</h4>
            <nav className="footer-nav" aria-label="Help links">
              {helpLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom-bar">
          <p>{t('footerCopyright', { year: new Date().getFullYear() })}</p>
          <p className="footer-powered">
            Powered by{' '}
            <a href={getSiteOrigin()} className="footer-powered-link">
              C²SA INTEL Commerce Engine
            </a>
            {' '}&bull; Sovereign Cloud &amp; AI Security
          </p>
        </div>
      </div>
    </footer>
  )
}
