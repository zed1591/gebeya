import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'

export default function Footer() {
  return (
    <footer style={{
      background: 'var(--gray-900)',
      color: 'white',
      padding: '3rem 0 1.5rem',
      marginTop: '4rem'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '2rem',
          marginBottom: '2rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{
                background: 'linear-gradient(135deg, var(--primary-500), var(--secondary-400))',
                borderRadius: '8px',
                padding: '8px'
              }}>
                <ShoppingBag size={20} color="white" />
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>Gebeya</span>
            </div>
            <p style={{ color: 'var(--gray-400)', lineHeight: 1.6, marginBottom: '1rem' }}>
              Ethiopia's premier online marketplace. Discover authentic Ethiopian products from coffee to traditional crafts.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--gray-800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'white'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-600)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-800)'}>
                f
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--gray-800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'white'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-600)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-800)'}>
                in
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--gray-800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'white'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-600)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-800)'}>
                X
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--gray-800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'white'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-600)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-800)'}>
                YT
              </a>
            </div>
          </div>

          <div>
            <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Shop</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Link to="/products" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                All Products
              </Link>
              <Link to="/categories/coffee" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Coffee
              </Link>
              <Link to="/categories/traditional clothing" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Traditional Clothing
              </Link>
              <Link to="/categories/handicrafts" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Handicrafts
              </Link>
              <Link to="/categories/spices & food" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Spices & Food
              </Link>
            </nav>
          </div>

          <div>
            <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Account</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Link to="/auth" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Sign In
              </Link>
              <Link to="/auth?mode=register" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Create Account
              </Link>
              <Link to="/account" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                My Orders
              </Link>
              <Link to="/wishlist" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Wishlist
              </Link>
            </nav>
          </div>

          <div>
            <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Company</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Link to="/about" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                About Us
              </Link>
              <Link to="/contact" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Contact Us
              </Link>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Careers
              </a>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Blog
              </a>
            </nav>
          </div>

          <div>
            <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Support</h4>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Help Center
              </a>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Shipping Info
              </a>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Returns & Refunds
              </a>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Privacy Policy
              </a>
              <a href="#" style={{ color: 'var(--gray-400)', transition: 'color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                Terms of Service
              </a>
            </nav>
          </div>
        </div>

        {/* Payment Methods */}
        <div style={{
          borderTop: '1px solid var(--gray-800)',
          paddingTop: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
            Payment Methods
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {['Cash on Delivery', 'Telebirr', 'CBE Birr', 'M-PESA'].map(method => (
              <span key={method} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-800)',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 500
              }}>
                {method}
              </span>
            ))}
          </div>
        </div>

        <div style={{
          borderTop: '1px solid var(--gray-800)',
          paddingTop: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
            © {new Date().getFullYear()} Gebeya. All rights reserved. Made with love in Ethiopia.
          </p>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#" style={{ color: 'var(--gray-500)', fontSize: '0.75rem', transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'white'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-500)'}>
              Privacy Policy
            </a>
            <a href="#" style={{ color: 'var(--gray-500)', fontSize: '0.75rem', transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'white'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-500)'}>
              Terms of Service
            </a>
            <a href="#" style={{ color: 'var(--gray-500)', fontSize: '0.75rem', transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'white'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-500)'}>
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
