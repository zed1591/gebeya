import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Package, ShoppingCart, User } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'

export default function MobileBottomNav() {
  const location = useLocation()
  const { itemCount } = useCart()
  const { user } = useAuth()
  const { t } = useLanguage()

  const tabs = [
    {
      to: '/',
      label: t('home') || 'Home',
      icon: Home,
      isActive: location.pathname === '/'
    },
    {
      to: '/categories',
      label: t('categories') || 'Categories',
      icon: LayoutGrid,
      isActive: location.pathname.startsWith('/categories')
    },
    {
      to: '/products',
      label: t('allProducts') || 'Products',
      icon: Package,
      isActive: location.pathname === '/products' || location.pathname.startsWith('/product/')
    },
    {
      to: '/cart',
      label: t('cart') || 'Cart',
      icon: ShoppingCart,
      isActive: location.pathname === '/cart' || location.pathname === '/checkout',
      badge: itemCount > 0 ? itemCount : null
    },
    {
      to: user ? '/account' : '/auth',
      label: user ? (t('myAccount') || 'Account') : (t('signIn') || 'Sign In'),
      icon: User,
      isActive: location.pathname === '/account' || location.pathname === '/auth'
    }
  ]

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <div className="mobile-bottom-nav-inner">
        {tabs.map(tab => {
          const Icon = tab.icon
          const active = tab.isActive
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`mobile-bottom-nav-item ${active ? 'mobile-bottom-nav-item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <div className="mobile-bottom-nav-icon-wrapper">
                <Icon size={21} strokeWidth={active ? 2.4 : 1.9} />
                {tab.badge != null && (
                  <span className="mobile-bottom-nav-badge">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="mobile-bottom-nav-label">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
