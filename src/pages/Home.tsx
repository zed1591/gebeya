import { Link } from 'react-router-dom'
import { ArrowRight, Truck, ShieldCheck, Zap } from 'lucide-react'
import { useLanguage } from '../hooks/useLanguage'
import SEO from '../components/SEO'

export default function Home() {
  const { t, language } = useLanguage()

  return (
    <div className="home-page-wrapper home-page-wrapper--minimal">
      <SEO
        title="MudayHub — The Digital Market at Your Doorstep | ሙዳይ ሀብ"
        description="MudayHub is a modern multi-category marketplace for everyday essentials, electronics, fashion, home goods, food, and handcrafted products from local and global sellers."
        canonical="/"
      />

      <section className="hero-section hero-section--solo" aria-label={t('heroTitle')}>
        <div className="container">
          <div className="hero-banner">
            <div className="hero-mobile-visual">
              <img
                src="/mudayhub-street-hero.jpeg"
                alt="MudayHub courier delivering parcels directly to a shopper"
                className="hero-mobile-img"
                width={1200}
                height={750}
              />
            </div>

            <div className="hero-copy">
              <p className="hero-eyebrow">
                {language === 'am'
                  ? 'ሙዳይ ሀብ • ዲጂታል ገበያ በደጅዎ'
                  : language === 'om'
                  ? 'MudayHub • Gabaa Dijitaalaa Balbala Keessanitti'
                  : 'MudayHub • ዲጂታል ገበያ በደጅዎ'}
              </p>

              <h1 className="hero-title hero-title--compact">
                {t('heroTitle')}
              </h1>

              <p className="hero-subtitle hero-subtitle--left">
                {t('heroSubtitle')}
              </p>

              <div className="hero-actions hero-actions--left">
                <Link to="/products" className="btn-primary btn-lg hero-primary-cta">
                  <span>{t('startShopping')}</span>
                  <ArrowRight size={18} />
                </Link>
                <Link to="/become-vendor" className="hero-secondary-cta">
                  {t('sellOnMudayHubBtn')}
                </Link>
              </div>

              <div className="hero-trust-strip">
                <span className="hero-trust-item">
                  <Truck size={15} color="var(--brand-amber)" />
                  <span>{t('fastDelivery')}</span>
                </span>
                <span className="hero-trust-item">
                  <Zap size={15} color="var(--brand-terracotta)" />
                  <span>{t('localPaymentsBadge')}</span>
                </span>
                <span className="hero-trust-item">
                  <ShieldCheck size={15} color="var(--brand-amber)" />
                  <span>{t('directFromMakers')}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
