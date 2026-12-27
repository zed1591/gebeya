import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Sun, Moon, Heart, ShoppingCart, LogOut, User, ArrowLeft, Search, Clock, ChevronDown, ArrowRight } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'
import { getCategoryPath, translateCategoryName, type Language } from '../lib/i18n'
import { useAuth } from '../hooks/useAuth'
import { useCurrency, CURRENCIES } from '../lib/currency'
import { useTheme } from '../hooks/useTheme'
import { supabase } from '../lib/supabase'
import { resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import { getRecentSearches, saveRecentSearch, removeRecentSearch, clearRecentSearches } from '../lib/searchHistory'
import LogoMark from './LogoMark'

interface SearchSuggestion {
  id: string
  name: string
  price: number
  image_url?: string | null
}

const PORTAL_URL = import.meta.env.VITE_PORTAL_URL?.trim()

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [megaOpen, setMegaOpen] = useState(false)
  const [megaCategories, setMegaCategories] = useState<{ id: string; name: string }[]>([])
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches())
  const [activeSugIdx, setActiveSugIdx] = useState(-1)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const searchWrapRef = useRef<HTMLFormElement>(null)
  const megaWrapRef = useRef<HTMLDivElement>(null)
  const { itemCount } = useCart()
  const { language, setLanguage, t } = useLanguage()
  const { user, isAdmin, signOut, loading } = useAuth()
  const isAuthenticated = Boolean(!loading && user)
  const { currency, setCurrencyCode, formatPrice } = useCurrency()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  // Auto-close mobile drawer & mega menu on route navigation
  useEffect(() => {
    setMobileMenuOpen(false)
    setMegaOpen(false)
  }, [location.pathname])

  // Load categories once for Header Mega-Menu
  useEffect(() => {
    const loadCats = async () => {
      try {
        const cached = sessionStorage.getItem('gebeya_cached_categories')
        if (cached) {
          const parsed = JSON.parse(cached)
          if (Array.isArray(parsed) && parsed.length) setMegaCategories(parsed)
        }
      } catch {}
      const { data } = await supabase.from('categories').select('id, name').order('name', { ascending: true })
      if (data && data.length) {
        setMegaCategories(data)
        try { sessionStorage.setItem('gebeya_cached_categories', JSON.stringify(data)) } catch {}
      }
    }
    loadCats()
  }, [])

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      closeButtonRef.current?.focus()
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setMobileMenuOpen(false)
          menuButtonRef.current?.focus()
        } else if (event.key === 'Tab') {
          const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )
          if (!focusable?.length) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
      }
      document.addEventListener('keydown', onKeyDown)
      return () => {
        document.body.style.overflow = previousOverflow
        document.removeEventListener('keydown', onKeyDown)
      }
    }
  }, [mobileMenuOpen])

  // Sync header search input with URL ?search= parameter when browsing catalog
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setSearchQuery(params.get('search') || '')
    setSearchOpen(false)
    setActiveSugIdx(-1)
  }, [location.pathname, location.search])

  // Debounced live search autocomplete from Supabase
  useEffect(() => {
    const q = searchQuery.trim()
    if (q.length < 2) {
      setSuggestions([])
      setActiveSugIdx(-1)
      return
    }
    const timer = window.setTimeout(async () => {
      const { data } = await supabase
        .from('products')
        .select('id, name, price, image_url')
        .ilike('name', `%${q}%`)
        .gt('stock', 0)
        .limit(6)
      setSuggestions((data as SearchSuggestion[]) || [])
      setActiveSugIdx(-1)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  // Close search dropdown & mega menu when clicking outside
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
      if (megaWrapRef.current && !megaWrapRef.current.contains(e.target as Node)) {
        setMegaOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocDown)
    return () => document.removeEventListener('mousedown', onDocDown)
  }, [])

  const runSearch = (rawQuery: string) => {
    const query = rawQuery.trim()
    if (!query) return
    setRecentSearches(saveRecentSearch(query))
    setSearchOpen(false)
    setMobileMenuOpen(false)
    navigate(`/products?search=${encodeURIComponent(query)}`)
  }

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (activeSugIdx >= 0 && suggestions[activeSugIdx]) {
      const picked = suggestions[activeSugIdx]
      setRecentSearches(saveRecentSearch(picked.name))
      setSearchOpen(false)
      navigate(`/product/${picked.id}`)
      return
    }
    runSearch(searchQuery)
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) setSearchOpen(true)
    if (e.key === 'Escape') {
      setSearchOpen(false)
      setActiveSugIdx(-1)
    } else if (e.key === 'ArrowDown' && suggestions.length > 0) {
      e.preventDefault()
      setActiveSugIdx(prev => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
      e.preventDefault()
      setActiveSugIdx(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1))
    }
  }

  const navLinks = [
    { to: '/', label: t('home') },
    { to: '/products', label: t('allProducts') },
    { to: '/categories', label: t('categories') },
    { to: '/bundles', label: t('bundles') },
    { to: '/about', label: t('about') },
    { to: '/contact', label: t('contact') },
  ]

  return (
    <header className="header-main">
      {/* Slim Desktop Utility Strip */}
      <div className="header-utility-bar">
        <div className="container header-utility-inner">
          <div className="header-utility-left">
            <span className="header-utility-tagline">
              <span>{t('premierMarketplace')}</span>
            </span>
            {PORTAL_URL && (
              <a
                href={PORTAL_URL}
                className="header-portal-link"
                title={language === 'am' ? 'ወደ ሙዳይ ሀብ ዋና ገጽ ይመለሱ' : 'Return to MudayHub Main Portal'}
              >
                <ArrowLeft size={13} />
                <span>{language === 'am' ? 'ዋና ገጽ' : 'MudayHub Portal'}</span>
              </a>
            )}
          </div>

          <div className="header-utility-right">
            <select
              value={language}
              onChange={e => setLanguage(e.target.value as Language)}
              aria-label="Select language"
              className="header-utility-select"
            >
              <option value="en">EN</option>
              <option value="am">አማ</option>
              <option value="om">OM</option>
            </select>
            <select
              value={currency.code}
              onChange={e => setCurrencyCode(e.target.value)}
              aria-label="Select currency"
              className="header-utility-select"
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.code}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="header-utility-theme-btn"
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container header-inner">
        <div className="header-left-group">
          <Link to="/" className="brand-logo">
            <LogoMark size={34} className="brand-logo-svg" />
            <div className="brand-logo-wordmark">
              <div className="brand-logo-row">
                <span className="brand-logo-title">
                  <span style={{ color: 'var(--brand-hub-color, var(--text-main))' }}>MudayHub</span>
                </span>
                <span className="marketplace-badge">Marketplace</span>
              </div>
              <span className="brand-logo-sub">ሙዳይ ሀብ &bull; ገበያ</span>
            </div>
          </Link>

          <form ref={searchWrapRef} onSubmit={submitSearch} role="search" className="header-desktop-search">
            <Search size={16} className="header-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true) }}
              placeholder={t('searchProductsPlaceholder')}
              aria-label={t('searchProductsPlaceholder')}
              aria-expanded={searchOpen && (suggestions.length > 0 || recentSearches.length > 0)}
              aria-autocomplete="list"
              className="header-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setSuggestions([]) }}
                className="header-search-clear"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
            <button type="submit" className="header-search-submit" aria-label="Search">
              <Search size={15} />
            </button>

            {searchOpen && (suggestions.length > 0 || (searchQuery.trim().length < 2 && recentSearches.length > 0)) && (
              <div className="header-search-dropdown" role="listbox" aria-label="Search suggestions">
                {searchQuery.trim().length >= 2 && suggestions.length > 0 ? (
                  <>
                    <div className="header-search-dropdown__label">Products</div>
                    {suggestions.map((s, idx) => (
                      <Link
                        key={s.id}
                        to={`/product/${s.id}`}
                        role="option"
                        aria-selected={idx === activeSugIdx}
                        className={`header-search-sug ${idx === activeSugIdx ? 'header-search-sug--active' : ''}`}
                        onClick={() => {
                          setRecentSearches(saveRecentSearch(s.name))
                          setSearchOpen(false)
                        }}
                      >
                        <img
                          src={resolveMarketplaceImageUrl(s.image_url, s.name)}
                          alt={s.name}
                          className="header-search-sug__img"
                        />
                        <div className="header-search-sug__body">
                          <span className="header-search-sug__name">{s.name}</span>
                          <span className="header-search-sug__price">{formatPrice(s.price)}</span>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      className="header-search-dropdown__all"
                      onClick={() => runSearch(searchQuery)}
                    >
                      Search all results for “{searchQuery.trim()}”
                    </button>
                  </>
                ) : recentSearches.length > 0 ? (
                  <>
                    <div className="header-search-dropdown__head">
                      <span className="header-search-dropdown__label">Recent searches</span>
                      <button
                        type="button"
                        className="header-search-dropdown__clear"
                        onClick={() => { clearRecentSearches(); setRecentSearches([]) }}
                      >
                        Clear
                      </button>
                    </div>
                    {recentSearches.map(term => (
                      <div key={term} className="header-search-recent">
                        <button
                          type="button"
                          className="header-search-recent__btn"
                          onClick={() => { setSearchQuery(term); runSearch(term) }}
                        >
                          <Clock size={14} />
                          <span>{term}</span>
                        </button>
                        <button
                          type="button"
                          className="header-search-recent__rm"
                          aria-label={`Remove ${term}`}
                          onClick={() => setRecentSearches(removeRecentSearch(term))}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </>
                ) : null}
              </div>
            )}
          </form>

          <nav className="primary-nav" aria-label="Primary navigation">
            {navLinks.map(link => {
              const isActive =
                link.to === '/'
                  ? location.pathname === '/'
                  : location.pathname === link.to || location.pathname.startsWith(`${link.to}/`)
              if (link.to === '/categories') {
                const groups: { title: string; match: RegExp }[] = [
                  { title: 'Tech & Industrial', match: /electron|tool|component|hardware|industrial/i },
                  { title: 'Home & Living', match: /home|decor|music|furniture|living/i },
                  { title: 'Fashion & Craft', match: /cloth|textile|leather|jewel|handicraft|art|painting/i },
                  { title: 'Food & Pantry', match: /coffee|spice|food|honey|grocery/i },
                ]
                return (
                  <div
                    key={link.to}
                    ref={megaWrapRef}
                    className="nav-mega-wrap"
                    onMouseEnter={() => setMegaOpen(true)}
                    onMouseLeave={() => setMegaOpen(false)}
                  >
                    <Link
                      to={link.to}
                      className={`primary-nav-link nav-mega-trigger ${isActive ? 'primary-nav-link--active' : ''}`}
                      aria-expanded={megaOpen}
                      aria-haspopup="true"
                      onFocus={() => setMegaOpen(true)}
                    >
                      <span>{link.label}</span>
                      <ChevronDown size={13} className={`nav-mega-chev ${megaOpen ? 'nav-mega-chev--open' : ''}`} />
                    </Link>

                    {megaOpen && megaCategories.length > 0 && (
                      <div className="nav-mega-menu" role="menu" aria-label="Shop by department">
                        <div className="nav-mega-grid">
                          {groups.map(group => {
                            const items = megaCategories.filter(c => group.match.test(c.name))
                            if (!items.length) return null
                            return (
                              <div key={group.title} className="nav-mega-col">
                                <div className="nav-mega-col-title">{group.title}</div>
                                {items.map(cat => (
                                  <Link
                                    key={cat.id}
                                    to={getCategoryPath(cat.name)}
                                    className="nav-mega-link"
                                    onClick={() => setMegaOpen(false)}
                                  >
                                    {translateCategoryName(cat.name, language)}
                                  </Link>
                                ))}
                              </div>
                            )
                          })}
                        </div>
                        <div className="nav-mega-footer">
                          <Link to="/bestsellers" onClick={() => setMegaOpen(false)}>Bestsellers</Link>
                          <Link to="/bundles" onClick={() => setMegaOpen(false)}>Bundle Deals</Link>
                          <Link to="/categories" className="nav-mega-all" onClick={() => setMegaOpen(false)}>
                            <span>All {megaCategories.length} categories</span>
                            <ArrowRight size={13} />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )
              }
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`primary-nav-link ${isActive ? 'primary-nav-link--active' : ''}`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="header-actions">
          {isAuthenticated && (
            <Link
              to="/wishlist"
              className="header-icon-btn header-wishlist-btn"
              title={t('wishlist')}
              aria-label={t('wishlist')}
            >
              <Heart size={18} />
            </Link>
          )}

          <Link
            to="/cart"
            className="header-icon-btn header-cart-btn"
            title={t('cart')}
            aria-label={t('cart')}
          >
            <ShoppingCart size={18} />
            {itemCount > 0 && (
              <span className="header-cart-badge">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="header-icon-btn header-mobile-theme-toggle"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <div className="header-auth-actions">
              <Link
                to="/account"
                className="header-account-btn"
                title={t('myAccount')}
              >
                <User size={15} />
                <span className="header-account-text">{t('myAccount')}</span>
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="header-admin-btn"
                  title="Admin Dashboard"
                >
                  Admin
                </Link>
              )}

              <button
                type="button"
                onClick={() => signOut()}
                title={t('signOut')}
                aria-label={t('signOut')}
                className="header-icon-btn header-signout-btn"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="header-account-btn"
              title={t('signIn')}
            >
              <User size={15} />
              <span className="header-account-text">{t('signIn')}</span>
            </Link>
          )}

          <button
            type="button"
            ref={menuButtonRef}
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          />
          <div ref={drawerRef} id="mobile-navigation-drawer" className="mobile-menu-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation" style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-light)', padding: '0.75rem 0 2rem', animation: 'fadeInDown 0.2s ease' }}>
            {/* Top Close Header */}
            <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>MudayHub Gebeya</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ማውጫ</span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.4rem 0.75rem',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-main)',
                  fontWeight: 700,
                  fontSize: '0.825rem',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
                <span>Close</span>
              </button>
            </div>

            {/* MudayHub Portal Return Button */}
            <div className="container" style={{ marginBottom: '0.75rem' }}>
              {PORTAL_URL && <a
                href={PORTAL_URL}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  background: 'var(--surface-secondary)',
                  color: 'var(--brand-primary, #111111)',
                  border: '1.5px solid var(--border-light)',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  fontSize: '0.9rem'
                }}
              >
                <ArrowLeft size={18} />
                <span>{language === 'am' ? 'ወደ ሙዳይ ሀብ ዋና ገጽ (Main Portal)' : '← Return to MudayHub Main Portal'}</span>
              </a>}
            </div>

            <div className="container" style={{ marginBottom: '1rem' }}>
            <form onSubmit={submitSearch} role="search" style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--border-light)', background: 'var(--bg-card)' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                placeholder={t('searchProductsPlaceholder')}
                aria-label={t('searchProductsPlaceholder')}
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem', background: 'transparent', color: 'var(--text-main)' }}
              />
              <button type="submit" aria-label="Search" disabled={!searchQuery.trim()}
                style={{ background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex', alignItems: 'center', color: 'white', border: 'none', cursor: searchQuery.trim() ? 'pointer' : 'not-allowed' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
              </button>
            </form>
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
                  color: location.pathname === item.to ? 'var(--brand-primary)' : 'var(--text-main)',
                  textDecoration: 'none'
                }}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/become-vendor"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: 700,
                color: 'var(--brand-accent)',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <span>{t('sellOnMudayHubBtn')}</span>
            </Link>

            {/* Cart link available for all users */}
            <Link to="/cart" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingCart size={18} />
                <span>{t('cart')}</span>
              </span>
              {itemCount > 0 && (
                <span style={{ background: 'var(--brand-accent)', color: 'white', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '100px' }}>
                  {itemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Heart size={18} />
                  <span>{t('wishlist')}</span>
                </Link>
                <Link to="/account" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none' }}>{t('myAccount')}</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--brand-primary)', textDecoration: 'none' }}>{t('adminDashboard')}</Link>
                )}
                <button
                  onClick={async () => {
                    setMobileMenuOpen(false)
                    await signOut()
                  }}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 600,
                    color: 'var(--error-600)',
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%'
                  }}
                >
                  <LogOut size={16} />
                  <span>{t('signOut')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 700,
                  color: 'white',
                  background: 'var(--brand-primary)',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem'
                }}
              >
                <User size={18} />
                <span>{t('signIn')} / {t('register')}</span>
              </Link>
            )}
            
            {/* Mobile Preferences (Language, Currency, Theme) */}
            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-light)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as Language)}
                aria-label="Select language"
                style={{
                  flex: '1 1 120px',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                <option value="en">English</option>
                <option value="am">አማርኛ</option>
                <option value="om">Afaan Oromoo</option>
              </select>

              <select
                value={currency.code}
                onChange={e => setCurrencyCode(e.target.value)}
                aria-label="Select currency"
                style={{
                  flex: '1 1 90px',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>

              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600
                }}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </nav>
        </div>
        </>
      )}
    </header>
  )
}
