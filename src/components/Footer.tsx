import { Link } from 'react-router-dom'
import { ShoppingBag, MapPin, Mail, Phone, Globe, MessageCircle } from 'lucide-react'

const shopLinks = ['All Products', 'Ethiopian Coffee', 'Traditional Clothing', 'Handicrafts', 'Spices & Food']
const makeMoneyLinks = ['Sell on Gebeya', 'Sell under Accelerator', 'Protect and Build Your Brand', 'Gebeya Global Selling', 'Become an Affiliate']
const helpLinks = ['Your Account', 'Your Orders', 'Shipping Rates & Policies', 'Returns & Replacements', 'Help Center']
const paymentMethods = ['Telebirr', 'CBE Birr', 'M-PESA', 'Cash on Delivery']

export default function Footer() {
  return (
    <footer className="site-footer">
      {/* ── Newsletter ── */}
      <div className="footer-newsletter">
        <div className="container">
          <div className="footer-newsletter-inner">
            <div className="footer-newsletter-copy">
              <h3>Get Exclusive Ethiopian Deals</h3>
              <p>Subscribe and get 10% off your first order of authentic Ethiopian coffee or traditional crafts.</p>
            </div>
            <div className="footer-newsletter-form">
              <input
                type="email"
                placeholder="Enter your email address"
                className="footer-email-input"
                aria-label="Email address for newsletter"
              />
              <button className="btn-primary" style={{ padding: '0.75rem 1.5rem', fontWeight: 700 }}>
                Subscribe
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Grid ── */}
      <div className="container">
        <div className="footer-grid" style={{ marginBottom: '3rem' }}>

          {/* Brand column */}
          <div style={{ gridColumn: 'span 2' }}>
            <div className="footer-brand-logo">
              <div className="footer-brand-icon">
                <ShoppingBag size={20} color="white" />
              </div>
              <span>Gebeya</span>
            </div>
            <p className="footer-brand-desc">
              Ethiopia's premier online marketplace. We bridge the gap between local artisans,
              roasters, and global consumers seeking authentic products.
            </p>

            <div className="footer-contact">
              <div className="footer-contact-item">
                <MapPin size={16} color="var(--brand-primary)" />
                Bole Sub-city, Addis Ababa, Ethiopia
              </div>
              <div className="footer-contact-item">
                <Phone size={16} color="var(--brand-primary)" />
                +251 911 234 567
              </div>
              <div className="footer-contact-item">
                <Mail size={16} color="var(--brand-primary)" />
                support@gebeya.com
              </div>
            </div>

            <div className="footer-socials">
              <a
                href={import.meta.env.VITE_TELEGRAM_LINK?.trim() || 'https://t.me/gebeyamarketplace'}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                aria-label="Telegram Community"
                title="Join our Telegram Community"
              >
                <MessageCircle size={16} />
              </a>
              <a href="#" className="footer-social-btn" aria-label="Website">
                <Globe size={16} />
              </a>
            </div>
          </div>

          {/* Shop links */}
          <div>
            <h4 className="footer-col-title">Shop</h4>
            <nav className="footer-nav">
              {shopLinks.map(link => (
                <Link key={link} to="/products" className="footer-nav-link">{link}</Link>
              ))}
            </nav>
          </div>

          {/* Make Money links */}
          <div>
            <h4 className="footer-col-title">Make Money</h4>
            <nav className="footer-nav">
              {makeMoneyLinks.map(link => (
                <Link key={link} to="/become-vendor" className="footer-nav-link">{link}</Link>
              ))}
            </nav>
          </div>

          {/* Help links */}
          <div>
            <h4 className="footer-col-title">Let Us Help You</h4>
            <nav className="footer-nav">
              {helpLinks.map(link => (
                <Link key={link} to="/account" className="footer-nav-link">{link}</Link>
              ))}
            </nav>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="footer-bottom">
          <div className="footer-payments">
            <span className="footer-payments-label">Secure Payments:</span>
            {paymentMethods.map(method => (
              <span key={method} className="footer-payment-badge">{method}</span>
            ))}
          </div>
          <div className="footer-legal">
            <a href="#" className="footer-legal-link">Conditions of Use</a>
            <a href="#" className="footer-legal-link">Privacy Notice</a>
          </div>
        </div>

        <div className="footer-copyright">
          <p>© {new Date().getFullYear()} Gebeya Marketplace. All rights reserved. Designed for Ethiopia.</p>
        </div>
      </div>
    </footer>
  )
}
