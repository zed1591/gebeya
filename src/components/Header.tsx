import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X, Globe } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'
import { useAuth } from '../hooks/useAuth'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { itemCount } = useCart()
  const { language, setLanguage } = useLanguage()
  const { user, isAdmin } = useAuth()
  const location = useLocation()

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'All Products' },
    { to: '/categories', label: 'Categories' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Panel' }] : []),
  ]

  return (
    <header className="header-main">
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '0.75rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <Link to="/" className="brand-logo" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--brand-primary-500), var(--brand-accent))',
              borderRadius: '8px', padding: '6px', display: 'flex'
            }}>
              <ShoppingBag size={20} color="white" />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'white' }}>Gebeya</span>
          </Link>

          <nav className="primary-nav" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  fontWeight: 600,
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: location.pathname === link.to ? 'rgba(255,255,255,0.15)' : 'transparent',
                  fontSize: '0.9375rem',
                  transition: 'background 0.2s'
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to={user ? "/account" : "/auth"} style={{
            padding: '0.625rem 1.25rem',
            borderRadius: 'var(--radius-sm)',
            background: 'white',
            color: 'var(--brand-primary)',
            textDecoration: 'none',
            fontWeight: 800,
            fontSize: '0.9375rem',
            border: '2px solid white',
            transition: 'all 0.2s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}>
            {user ? 'My Account' : 'Sign In'}
          </Link>

          <button onClick={() => setLanguage(language === 'en' ? 'am' : 'en')} style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(255,255,255,0.12)',
            border: '1px solid rgba(255,255,255,0.25)',
            color: 'white',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}>
            <Globe size={16} />
            {language === 'en' ? 'አማ' : 'EN'}
          </button>

          <Link to="/wishlist" style={{ color: 'white', textDecoration: 'none', fontWeight: 600, padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
            Wishlist
          </Link>

          <Link to="/cart" style={{ color: 'white', textDecoration: 'none', fontWeight: 600, padding: '0.5rem', borderRadius: 'var(--radius-sm)', position: 'relative' }}>
            Cart
            {itemCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '0',
                right: '0',
                background: 'var(--brand-accent)',
                color: 'white',
                fontSize: '0.625rem',
                fontWeight: 700,
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {itemCount}
              </span>
            )}
          </Link>

          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} style={{ color: 'white', border: 'none', background: 'transparent', padding: '0.5rem' }}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div style={{ background: 'white', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0', animation: 'fadeInDown 0.2s ease' }}>
          <div className="container" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--gray-200)' }}>
              <input
                type="text"
                placeholder="Search products..."
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem' }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    const query = (e.target as HTMLInputElement).value
                    if (query.trim()) {
                      window.location.href = `/products?search=${encodeURIComponent(query)}`
                      setMobileMenuOpen(false)
                    }
                  }
                }}
              />
              <button
                onClick={() => {
                  const input = document.querySelector('input[type="text"]') as HTMLInputElement
                  if (input?.value.trim()) {
                    window.location.href = `/products?search=${encodeURIComponent(input.value)}`
                    setMobileMenuOpen(false)
                  }
                }}
                style={{ background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex', alignItems: 'center', color: 'var(--gray-900)', border: 'none' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
              </button>
            </div>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }} className="container">
            {navLinks.map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 500,
                  background: location.pathname === item.to ? 'var(--brand-primary-50)' : 'transparent',
                  color: location.pathname === item.to ? 'var(--brand-primary)' : 'var(--gray-600)',
                  textDecoration: 'none'
                }}
              >
                {item.label}
              </Link>
            ))}
            {user && (
              <>
                <Link to="/account" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--gray-600)', textDecoration: 'none' }}>My Account</Link>
                <button onClick={() => { setMobileMenuOpen(false) }} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--error-600)', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}>Sign Out</button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
