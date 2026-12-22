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
      {/* ── Main Grid ── */}
      <div className="container">
        <div className="footer-grid" style={{ marginBottom: '3rem' }}>

          {/* Brand column */}
          <div style={{ gridColumn: 'span 2' }}>
            <div className="footer-brand-logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <img src={logoImg} alt="MudayHub" style={{ height: '40px', width: 'auto', objectFit: 'contain', display: 'block' }} />
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.2px', fontFamily: 'var(--font-display)' }}>
                    <span style={{ color: 'var(--brand-amber, #DF8A33)' }}>Muday</span><span style={{ color: 'var(--footer-heading)' }}>Hub</span>
                  </span>
                  <span style={{
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '100px',
                    background: 'rgba(223, 138, 51, 0.18)',
                    color: 'var(--brand-sand, #F1C58F)',
                    border: '1px solid rgba(223, 138, 51, 0.45)',
                    lineHeight: 1.3
                  }}>
                    Marketplace
                  </span>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--footer-secondary)', fontWeight: 700, letterSpacing: '0.3px' }}>ሙዳይ ሀብ &bull; ገበያ</span>
              </div>
            </div>
            <p className="footer-brand-desc">
              {t('footerDesc')}
            </p>

            {(import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS || import.meta.env.VITE_PUBLIC_CONTACT_PHONE || import.meta.env.VITE_PUBLIC_CONTACT_EMAIL) && <div className="footer-contact">
              {import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS && <div className="footer-contact-item"><MapPin size={16} color="var(--brand-primary)" />{import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS}</div>}
              {import.meta.env.VITE_PUBLIC_CONTACT_PHONE && <div className="footer-contact-item"><Phone size={16} color="var(--brand-primary)" />{import.meta.env.VITE_PUBLIC_CONTACT_PHONE}</div>}
              {import.meta.env.VITE_PUBLIC_CONTACT_EMAIL && <div className="footer-contact-item"><Mail size={16} color="var(--brand-primary)" /><a href={`mailto:${import.meta.env.VITE_PUBLIC_CONTACT_EMAIL}`}>{import.meta.env.VITE_PUBLIC_CONTACT_EMAIL}</a></div>}
            </div>}

            <div className="footer-socials">
              {import.meta.env.VITE_LINKEDIN_LINK?.trim() && <a
                href={import.meta.env.VITE_LINKEDIN_LINK.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                aria-label="LinkedIn"
                title="MudayHub on LinkedIn"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>}
              {import.meta.env.VITE_TELEGRAM_LINK?.trim() && <a
                href={import.meta.env.VITE_TELEGRAM_LINK.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                aria-label="Telegram Community"
                title="Join our Telegram Community"
              >
                <MessageCircle size={16} />
              </a>}
            </div>
          </div>

          {/* Shop links */}
          <div>
            <h4 className="footer-col-title">{t('shopColTitle')}</h4>
            <nav className="footer-nav">
              {shopLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>

          {/* Make Money links */}
          <div>
            <h4 className="footer-col-title">{t('makeMoneyColTitle')}</h4>
            <nav className="footer-nav">
              {makeMoneyLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>

          {/* Help links */}
          <div>
            <h4 className="footer-col-title">{t('helpColTitle')}</h4>
            <nav className="footer-nav">
              {helpLinks.map(link => (
                <Link key={link.label} to={link.to} className="footer-nav-link">{link.label}</Link>
              ))}
            </nav>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="footer-copyright" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', textAlign: 'center' }}>
          <p>{t('footerCopyright', { year: new Date().getFullYear() })}</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--footer-secondary)', margin: 0 }}>
            Powered by{' '}
            <a
              href={getSiteOrigin()}
              style={{ color: 'var(--brand-amber)', textDecoration: 'underline', textUnderlineOffset: '2px', fontWeight: 600 }}
            >
              C²SA INTEL Commerce Engine
            </a>
            {' '}• Sovereign Cloud &amp; AI Security
          </p>
        </div>
      </div>
    </footer>
  )
}
