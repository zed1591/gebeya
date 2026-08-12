import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { CartProvider } from './hooks/useCart'
import { WishlistProvider } from './hooks/useWishlist'
import { LanguageProvider } from './hooks/useLanguage'
import { ToastProvider } from './hooks/useToast'
import ErrorBoundary from './components/ErrorBoundary'
import Header from './components/Header'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'

const Home = lazy(() => import('./pages/Home'))
const Products = lazy(() => import('./pages/Products'))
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
const Bestsellers = lazy(() => import('./pages/Bestsellers'))

function PageFallback() {
  return (
    <div style={{ padding: '4rem 0', textAlign: 'center' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid var(--gray-200)', borderTopColor: 'var(--brand-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
      <p style={{ color: 'var(--gray-500)' }}>Loading...</p>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LanguageProvider>
          <CartProvider>
            <WishlistProvider>
              <ToastProvider>
                 <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                   <Header />
                   <main style={{ flex: 1 }}>
                     <Suspense fallback={<PageFallback />}>
                       <Routes>
                         <Route path="/" element={<Home />} />
                         <Route path="/products" element={<Products />} />
                         <Route path="/product/:id" element={<ProductDetail />} />
                         <Route path="/categories" element={<Products />} />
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
                       </Routes>
                     </Suspense>
                   </main>
                   <Footer />
                   <BackToTop />
                 </div>
              </ToastProvider>
            </WishlistProvider>
          </CartProvider>
        </LanguageProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
