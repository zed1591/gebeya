import { Link } from 'react-router-dom'
import { ShoppingBag, MapPin, Mail, Phone, Globe, MessageCircle } from 'lucide-react'

export default function Footer() {
  return (
    <footer style={{
      background: 'var(--gray-950)',
      color: 'white',
      paddingTop: '4rem',
      marginTop: '4rem',
      borderTop: '4px solid var(--brand-primary)'
    }}>
      {/* Newsletter Section */}
      <div className="container" style={{ marginBottom: '3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '3rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '2rem' }}>
          <div style={{ maxWidth: '500px' }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
              Get Exclusive Ethiopian Deals
            </h3>
            <p style={{ color: 'var(--gray-400)', fontSize: '0.9375rem', fontWeight: 500 }}>
              Subscribe to our newsletter and get 10% off your first order of authentic Ethiopian coffee or traditional crafts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', width: '100%', maxWidth: '400px' }}>
            <input 
              type="email" 
              placeholder="Enter your email address" 
              style={{
                flex: 1, padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
                border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.05)',
                color: 'white', outline: 'none', fontWeight: 500
              }}
            />
            <button className="btn-primary" style={{ padding: '0.75rem 1.5rem', fontWeight: 700 }}>
              Subscribe
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="footer-grid" style={{ marginBottom: '3rem' }}>
          {/* Brand Info */}
          <div style={{ gridColumn: 'span 2' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <div style={{
                background: 'linear-gradient(135deg, var(--brand-primary-500), var(--brand-accent))',
                borderRadius: '8px', padding: '6px'
              }}>
                <ShoppingBag size={20} color="white" />
              </div>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>Gebeya</span>
            </div>
            <p style={{ color: 'var(--gray-400)', lineHeight: 1.6, marginBottom: '1.5rem', maxWidth: '350px', fontSize: '0.9375rem', fontWeight: 500 }}>
              Ethiopia's premier online marketplace. We bridge the gap between local artisans, roasters, and global consumers seeking authentic products.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--gray-300)', fontSize: '0.875rem', fontWeight: 600 }}>
                <MapPin size={16} color="var(--brand-primary)" /> Bole Sub-city, Addis Ababa, Ethiopia
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--gray-300)', fontSize: '0.875rem', fontWeight: 600 }}>
                <Phone size={16} color="var(--brand-primary)" /> +251 911 234 567
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--gray-300)', fontSize: '0.875rem', fontWeight: 600 }}>
                <Mail size={16} color="var(--brand-primary)" /> support@gebeya.com
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {[Globe, MessageCircle].map((Icon, idx) => (
                <a key={idx} href="#" style={{
                  width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', color: 'white'
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--brand-primary)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.transform = 'translateY(0)' }}>
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 style={{ fontWeight: 800, marginBottom: '1.25rem', fontSize: '1.125rem', fontFamily: 'var(--font-display)' }}>Shop</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {['All Products', 'Ethiopian Coffee', 'Traditional Clothing', 'Handicrafts', 'Spices & Food'].map(link => (
                <Link key={link} to="/products" style={{ color: 'var(--gray-400)', fontSize: '0.9375rem', fontWeight: 600, transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--brand-primary-light)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                  {link}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 style={{ fontWeight: 800, marginBottom: '1.25rem', fontSize: '1.125rem', fontFamily: 'var(--font-display)' }}>Make Money</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {['Sell on Gebeya', 'Sell under Accelerator', 'Protect and Build Your Brand', 'Gebeya Global Selling', 'Become an Affiliate'].map(link => (
                <Link key={link} to="/become-vendor" style={{ color: 'var(--gray-400)', fontSize: '0.9375rem', fontWeight: 600, transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--brand-primary-light)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                  {link}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 style={{ fontWeight: 800, marginBottom: '1.25rem', fontSize: '1.125rem', fontFamily: 'var(--font-display)' }}>Let Us Help You</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {['Your Account', 'Your Orders', 'Shipping Rates & Policies', 'Returns & Replacements', 'Help Center'].map(link => (
                <Link key={link} to="/account" style={{ color: 'var(--gray-400)', fontSize: '0.9375rem', fontWeight: 600, transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--brand-primary-light)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                  {link}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Payment Methods */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem', marginBottom: '2rem',
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--gray-400)', fontSize: '0.875rem', fontWeight: 700 }}>Secure Payments:</span>
            {['Telebirr', 'CBE Birr', 'M-PESA', 'Cash on Delivery'].map(method => (
              <span key={method} style={{
                padding: '0.4rem 0.8rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, color: 'white'
              }}>
                {method}
              </span>
            ))}
          </div>
          
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#" style={{ color: 'var(--gray-400)', fontSize: '0.875rem', fontWeight: 600, transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>Conditions of Use</a>
            <a href="#" style={{ color: 'var(--gray-400)', fontSize: '0.875rem', fontWeight: 600, transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>Privacy Notice</a>
          </div>
        </div>

        <div style={{ textAlign: 'center', paddingBottom: '2rem' }}>
          <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', fontWeight: 600 }}>
            © {new Date().getFullYear()} Gebeya Marketplace. All rights reserved. Designed for Ethiopia.
          </p>
        </div>
      </div>
    </footer>
  )
}
