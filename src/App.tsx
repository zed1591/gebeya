import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { CartProvider } from './hooks/useCart'
import { WishlistProvider } from './hooks/useWishlist'
import { LanguageProvider } from './hooks/useLanguage'
import { ToastProvider } from './hooks/useToast'
import { CurrencyProvider } from './lib/currency'
import ErrorBoundary from './components/ErrorBoundary'
import Header from './components/Header'
import Footer from './components/Footer'
import MobileBottomNav from './components/MobileBottomNav'
import BackToTop from './components/BackToTop'
import { Link } from 'react-router-dom'

const Home = lazy(() => import('./pages/Home'))
const Products = lazy(() => import('./pages/Products'))
const Categories = lazy(() => import('./pages/Categories'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Auth = lazy(() => import('./pages/Auth'))
const Account = lazy(() => import('./pages/Account'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Admin = lazy(() => import('./pages/Admin'))
const Contact = lazy(() => import('./pages/Contact'))
const About = lazy(() => import('./pages/About'))
const BecomeVendor = lazy(() => import('./pages/BecomeVendor'))
const VendorDashboard = lazy(() => import('./pages/VendorDashboard'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const OrderTracking = lazy(() => import('./pages/OrderTracking'))
const VendorShop = lazy(() => import('./pages/VendorShop'))
const Invoice = lazy(() => import('./pages/Invoice'))
const Bundles = lazy(() => import('./pages/Bundles'))
const Bestsellers = lazy(() => import('./pages/Bestsellers'))
const DebugAdmin = lazy(() => import('./pages/DebugAdmin'))

function PageFallback() {
  return (
    <div style={{ padding: '4rem 0', textAlign: 'center' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid var(--gray-200)', borderTopColor: 'var(--brand-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
      <p style={{ color: 'var(--gray-500)' }}>Loading...</p>
    </div>
  )
}

function NotFound() {
  return (
    <div className="container" style={{ padding: '5rem 1rem', textAlign: 'center' }}>
      <h1>Page not found</h1>
      <p style={{ color: 'var(--gray-600)', margin: '0.75rem 0 1.5rem' }}>The page you requested does not exist or has moved.</p>
      <Link className="btn-primary" to="/">Return home</Link>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LanguageProvider>
          <CartProvider>
            <WishlistProvider>
               <ToastProvider>
                 <CurrencyProvider>
                  <ScrollToTop />
                  <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                   <Header />
                   <main style={{ flex: 1 }}>
                     <Suspense fallback={<PageFallback />}>
                       <Routes>
                         <Route path="/" element={<Home />} />
                         <Route path="/products" element={<Products />} />
                         <Route path="/product/:id" element={<ProductDetail />} />
                         <Route path="/categories" element={<Categories />} />
                         <Route path="/categories/:category" element={<Products />} />
                         <Route path="/cart" element={<Cart />} />
                         <Route path="/checkout" element={<Checkout />} />
                         <Route path="/order-confirmation/:id" element={<OrderConfirmation />} />
                         <Route path="/order-tracking" element={<OrderTracking />} />
                         <Route path="/auth" element={<Auth />} />
                         <Route path="/account" element={<Account />} />
                         <Route path="/wishlist" element={<Wishlist />} />
                         <Route path="/admin" element={<Admin />} />
                         <Route path="/contact" element={<Contact />} />
                         <Route path="/about" element={<About />} />
                         <Route path="/become-vendor" element={<BecomeVendor />} />
                         <Route path="/vendor-dashboard" element={<VendorDashboard />} />
                          <Route path="/vendor/:slug" element={<VendorShop />} />
                          <Route path="/bestsellers" element={<Bestsellers />} />
                          <Route path="/invoice/:id" element={<Invoice />} />
                          <Route path="/bundles" element={<Bundles />} />
                         <Route path="/debug-admin" element={<DebugAdmin />} />
                         <Route path="*" element={<NotFound />} />
                       </Routes>
                     </Suspense>
                   </main>
                    <Footer />
                    <MobileBottomNav />
                    <BackToTop />
                  </div>
                 </CurrencyProvider>
               </ToastProvider>
             </WishlistProvider>
          </CartProvider>
        </LanguageProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
