import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ShoppingBag,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  User,
  Phone,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Store,
  Building2,
  MapPin
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { checkRateLimit, recordClientAttempt, resetRateLimit } from '../lib/rateLimiter'
import { validators } from '../lib/validation'
import { getAppAuthRedirect } from '../lib/appUrl'
import SEO from '../components/SEO'

type AuthStep = 'form' | 'preferences' | 'success' | 'forgot-password' | 'reset-password' | 'vendor-success'

export default function Auth() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { signIn, signUp, user, loading: authLoading } = useAuth()
  const { showToast } = useToast()
  const { t } = useLanguage()

  const redirectPath = searchParams.get('redirect') || '/'
  const initialMode = searchParams.get('mode') || searchParams.get('role') || ''
  const isVendorIntent = initialMode === 'vendor' || initialMode === 'seller'
  const [isRegister, setIsRegister] = useState(searchParams.get('mode') === 'register' || isVendorIntent)
  const [accountType, setAccountType] = useState<'buyer' | 'vendor'>(isVendorIntent ? 'vendor' : 'buyer')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isRateLimited, setIsRateLimited] = useState(false)
  const [success, setSuccess] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('')
  const [authStep, setAuthStep] = useState<AuthStep>('form')
  const [vendorApplicationSubmitted, setVendorApplicationSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: ''
  })
  const [vendorData, setVendorData] = useState({
    shopName: '',
    ownerName: '',
    email: '',
    phone: '',
    businessType: 'General Retail & Multi-Category',
    city: '',
    location: '',
    taxId: '',
    description: '',
    password: ''
  })
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) setAuthStep('reset-password')
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setAuthStep('reset-password')
    })
    return () => subscription.unsubscribe()
  }, [])

  // If already authenticated and done, redirect (except when viewing confirmation step)
  useEffect(() => {
    if (user && !authLoading && authStep === 'success') {
      navigate(redirectPath)
    }
  }, [user, authLoading, navigate, authStep, redirectPath])

  // Safety timeout on loading state
  useEffect(() => {
    if (!loading) return
    const timeout = setTimeout(() => {
      setLoading(false)
    }, 10000)
    return () => clearTimeout(timeout)
  }, [loading])

  // Fetch category preferences for new user onboarding
  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('id, name')
      if (data) setCategories(data)
    }
    fetchCategories()
  }, [])

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setIsRateLimited(false)
    setSuccess('')

    const email = formData.email.trim().toLowerCase()
    const rateType = isRegister ? 'signup' : 'login'

    try {
      const rate = await checkRateLimit(email, rateType)
      if (!rate.allowed) {
        setIsRateLimited(true)
        const seconds = Math.ceil(rate.retryAfterMs / 1000)
        throw new Error(
          seconds > 60
            ? `Too many attempts. Please wait ${Math.ceil(seconds / 60)} minute(s) and try again.`
            : `Too many attempts. Please wait ${seconds} second(s) and try again.`
        )
      }

      if (isRegister) {
        if (!formData.fullName.trim()) {
          throw new Error('Please enter your full name')
        }
        if (!validators.email(email)) {
          throw new Error('Please enter a valid email address')
        }
        if (formData.phone.trim() && !validators.phone(formData.phone.trim())) {
          throw new Error('Please enter a valid Ethiopian phone number (e.g. 0911... or 0711...)')
        }
        const passwordError = validators.password(formData.password)
        if (passwordError) throw new Error(passwordError)
        const { error } = await signUp(email, formData.password, formData.fullName.trim(), formData.phone.trim())
        if (error) {
          recordClientAttempt(email, rateType, false)
          if (error.message.includes('already registered')) {
            throw new Error('An account with this email already exists. Please sign in instead.')
          }
          throw error
        }
        recordClientAttempt(email, rateType, true)
        setAuthStep('preferences')
        showToast('success', t('accountCreated'))
      } else {
        const { error } = await signIn(email, formData.password)
        if (error) {
          recordClientAttempt(email, rateType, false)
          if (error.message.includes('Invalid login credentials')) {
            throw new Error(t('invalidCredentials'))
          }
          throw error
        }
        recordClientAttempt(email, rateType, true)
        setLoading(false)
        navigate(redirectPath)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleVendorRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setIsRateLimited(false)
    setSuccess('')

    const email = vendorData.email.trim().toLowerCase()
    const shopName = vendorData.shopName.trim()
    const ownerName = vendorData.ownerName.trim()
    const phone = vendorData.phone.trim()
    const location = vendorData.location.trim()
    const description = vendorData.description.trim()

    try {
      if (!shopName || shopName.length < 2) {
        throw new Error('Please enter your Shop or Brand Name (at least 2 characters)')
      }
      if (!ownerName || ownerName.length < 2) {
        throw new Error('Please enter the Owner or Artisan Name')
      }
      if (!email || !validators.email(email)) {
        throw new Error('Please enter a valid business email address')
      }
      if (!phone || !validators.phone(phone)) {
        throw new Error('Please enter a valid Ethiopian phone number (e.g. 0911234567 or 0711234567)')
      }
      if (!location || location.length < 2) {
        throw new Error('Please enter your Sub-city, Kebele, or Workshop Address')
      }
      if (!description || description.length < 8) {
        throw new Error('Please describe your authentic products and craft story (at least 8 characters)')
      }
      const passwordError = validators.password(vendorData.password)
      if (passwordError) throw new Error(passwordError)

      const rate = await checkRateLimit(email, 'signup')
      if (!rate.allowed) {
        setIsRateLimited(true)
        const seconds = Math.ceil(rate.retryAfterMs / 1000)
        throw new Error(`Too many attempts. Please wait ${seconds} second(s) and try again.`)
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: vendorData.password,
        options: {
          data: {
            full_name: ownerName,
            phone: phone,
            role: 'vendor',
            shop_name: shopName
          },
          emailRedirectTo: window.location.origin
        }
      })

      if (signUpError) {
        recordClientAttempt(email, 'signup', false)
        if (signUpError.message.includes('already registered')) {
          throw new Error('An account with this email already exists. Please sign in instead.')
        }
        throw signUpError
      }

      recordClientAttempt(email, 'signup', true)

      // Email-confirmation signups do not have an authenticated session yet,
      // so they cannot submit a vendor application under the vendors RLS rules.
      // Only create the application when Supabase returned an active session.
      const userId = signUpData?.user?.id
      let applicationCreated = false
      if (userId && signUpData.session) {
        const slug = shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'artisan'
        const uniqueSlug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`

        const vendorPayload = {
          user_id: userId,
          shop_name: shopName,
          shop_slug: uniqueSlug,
          description: description,
          business_type: vendorData.businessType,
          tax_id: vendorData.taxId.trim() || null,
          location: location,
          city: vendorData.city,
          phone: phone,
          email: email,
          status: 'pending'
        }

        let applicationResult = await supabase.from('vendors').insert(vendorPayload)
        if (applicationResult.error && /column .* (of relation |does not exist)/i.test(applicationResult.error.message)) {
          applicationResult = await supabase.from('vendors').insert({
            user_id: userId,
            shop_name: shopName,
            shop_slug: uniqueSlug,
            description: description,
            location: location,
            city: vendorData.city,
            phone: phone,
            email: email,
            status: 'pending'
          })
        }
        applicationCreated = !applicationResult.error
      }

      setVendorApplicationSubmitted(applicationCreated)
      setAuthStep('vendor-success')
      showToast(
        applicationCreated ? 'success' : 'info',
        applicationCreated
          ? 'Your seller account and application were created.'
          : 'Your account was created, but the seller application was not submitted. Sign in and complete the application.'
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during vendor registration')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleAuth = async () => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${redirectPath}`
        }
      })
      if (error) throw error
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google authentication failed')
      setLoading(false)
    }
  }

  const handleResetRateLimit = () => {
    const email = formData.email.trim().toLowerCase()
    const rateType = isRegister ? 'signup' : 'login'
    resetRateLimit(email, rateType)
    setIsRateLimited(false)
    setError('')
    showToast('info', 'Rate limit has been reset. You can try again.')
  }

  const handleSavePreferences = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          preferences: { favorite_categories: selectedCategories }
        })

      if (error) throw error
      setAuthStep('success')
      showToast('success', 'Preferences saved!')
    } catch {
      showToast('error', 'Failed to save preferences')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email.trim(), {
        redirectTo: getAppAuthRedirect('/auth')
      })

      if (error) throw error
      setSuccess('Password reset link sent! Check your email and follow the instructions.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset link')
    } finally {
      setLoading(false)
    }
  }

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const passwordError = validators.password(resetPassword)
    if (passwordError) {
      setError(passwordError)
      return
    }
    if (resetPassword !== resetPasswordConfirm) {
      setError('The passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: resetPassword })
      if (updateError) throw updateError
      setResetPassword('')
      setResetPasswordConfirm('')
      setSuccess('Your password has been changed. You can continue with your account.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your password. Request a new recovery link and try again.')
    } finally {
      setLoading(false)
    }
  }

  const toggleCategory = (catId: string) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
    )
  }

  // Quick spinner only while user session is being actively verified
  if (authLoading && !user) {
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 80px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          background: 'linear-gradient(180deg, #f0fdf4 0%, #f8fafc 100%)'
        }}
      >
        <Loader2 size={36} color="var(--color-primary)" className="spin" />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Loading MudayHub...</span>
      </div>
    )
  }

  // Success Step (Welcome after signup)
  if (authStep === 'success') {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card-container" style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
              color: 'var(--color-primary)',
              border: '2px solid #a7f3d0'
            }}
          >
            <CheckCircle2 size={38} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            {t('welcomeToGebeya')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.975rem', lineHeight: 1.5, marginBottom: '2rem' }}>
            {t('personalizeExperience')}
          </p>
          <button
            onClick={() => navigate(redirectPath)}
            className="btn-primary"
            style={{
              width: '100%',
              padding: '1rem',
              fontSize: '1.05rem',
              fontWeight: 700,
              borderRadius: '12px',
              boxShadow: '0 6px 20px rgba(5, 150, 105, 0.35)'
            }}
          >
            {t('startShopping')}
          </button>
        </div>
      </div>
    )
  }

  // Vendor Success Step (Welcome after vendor registration)
  if (authStep === 'vendor-success') {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card-container" style={{ maxWidth: '580px', textAlign: 'center' }}>
          <div
            style={{
              width: '76px',
              height: '76px',
              background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
              color: 'var(--brand-primary)',
              border: '2px solid #a7f3d0'
            }}
          >
            <Store size={40} />
          </div>

          <span style={{
            display: 'inline-block',
            padding: '0.35rem 0.85rem',
            borderRadius: '999px',
            background: 'var(--primary-100)',
            color: 'var(--brand-primary)',
            fontWeight: 700,
            fontSize: '0.8125rem',
            marginBottom: '0.75rem'
          }}>
            🎉 Verified Marketplace Seller
          </span>

          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Welcome to MudayHub Sellers, {vendorData.shopName || 'Partner'}!
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.55, marginBottom: '1.5rem' }}>
            {vendorApplicationSubmitted
              ? 'Your seller application was submitted and is waiting for review. Product listings and seller tools become available after approval.'
              : 'Your account was created, but the seller application still needs to be submitted. Confirm your email if needed, sign in, then complete the application form.'}
          </p>

          <div style={{
            background: 'var(--gray-50)',
            border: '1px solid var(--border-light)',
            borderRadius: '14px',
            padding: '1.25rem',
            textAlign: 'left',
            marginBottom: '1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CheckCircle2 size={18} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>
                <strong>Order management:</strong> Approved sellers can manage listings and incoming orders from the dashboard.
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CheckCircle2 size={18} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>
                <strong>Payout requests:</strong> Add payout details and request a payout after your shop is approved.
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CheckCircle2 size={18} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>
                <strong>Payment options:</strong> Buyers can choose supported mobile money providers or cash on delivery.
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              onClick={() => navigate(vendorApplicationSubmitted ? '/vendor-dashboard' : user ? '/become-vendor' : '/auth?redirect=/become-vendor')}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '0.95rem',
                fontSize: '1rem',
                fontWeight: 700,
                borderRadius: '12px',
                boxShadow: '0 6px 20px rgba(5, 150, 105, 0.35)'
              }}
            >
              {vendorApplicationSubmitted ? 'View Application Status →' : user ? 'Complete Seller Application →' : 'Sign In to Complete Application →'}
            </button>
            <button
              onClick={() => navigate('/products')}
              style={{
                width: '100%',
                padding: '0.85rem',
                fontSize: '0.95rem',
                fontWeight: 600,
                borderRadius: '12px',
                background: 'transparent',
                border: '1.5px solid var(--border-light)',
                color: 'var(--gray-700)',
                cursor: 'pointer'
              }}
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Forgot Password View
  if (authStep === 'reset-password') {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card-container">
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Choose a new password</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Use 12 or more characters with upper and lower case letters, a number, and a symbol.</p>
          {error && <p role="alert" style={{ color: 'var(--error-600)', marginBottom: '1rem' }}>{error}</p>}
          {success && <p role="status" style={{ color: 'var(--success-600)', marginBottom: '1rem' }}>{success}</p>}
          {!success ? <form onSubmit={handleSetNewPassword}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>New password</label>
            <input type="password" value={resetPassword} onChange={event => setResetPassword(event.target.value)} autoComplete="new-password" required minLength={12} style={{ width: '100%', padding: '0.85rem', border: '1px solid var(--border-light)', borderRadius: '10px', marginBottom: '1rem', background: 'var(--bg-card)', color: 'var(--text-main)' }} />
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>Confirm new password</label>
            <input type="password" value={resetPasswordConfirm} onChange={event => setResetPasswordConfirm(event.target.value)} autoComplete="new-password" required minLength={12} style={{ width: '100%', padding: '0.85rem', border: '1px solid var(--border-light)', borderRadius: '10px', marginBottom: '1.25rem', background: 'var(--bg-card)', color: 'var(--text-main)' }} />
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', padding: '0.9rem' }}>{loading ? 'Updating…' : 'Update password'}</button>
          </form> : <button type="button" className="btn-primary" onClick={() => navigate('/account')} style={{ width: '100%', padding: '0.9rem' }}>Continue to account</button>}
        </div>
      </div>
    )
  }

  if (authStep === 'forgot-password') {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card-container">
          <button
            onClick={() => {
              setAuthStep('form')
              setError('')
              setSuccess('')
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--text-muted)',
              fontSize: '0.875rem',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              marginBottom: '1.5rem',
              padding: 0
            }}
          >
            <ArrowLeft size={16} />
            {t('signIn')}
          </button>

          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                background: 'linear-gradient(135deg, rgba(15, 118, 110, 0.14), rgba(15, 118, 110, 0.06))',
                borderRadius: '16px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                color: '#0F766E'
              }}
            >
              <Lock size={28} />
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              {t('resetPassword')}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: 1.5 }}>
              {t('resetPasswordDesc')}
            </p>
          </div>

          {error && (
            <div
              style={{
                background: '#fef2f2',
                color: '#b91c1c',
                padding: '0.875rem 1rem',
                borderRadius: '12px',
                marginBottom: '1.5rem',
                fontSize: '0.875rem',
                border: '1px solid #fecaca',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem'
              }}
            >
              <AlertCircle size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>{error}</div>
            </div>
          )}

          {success && (
            <div
              style={{
                background: '#f0fdf4',
                color: '#15803d',
                padding: '0.875rem 1rem',
                borderRadius: '12px',
                marginBottom: '1.5rem',
                fontSize: '0.875rem',
                border: '1px solid #bbf7d0',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem'
              }}
            >
              <CheckCircle2 size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>{success}</div>
            </div>
          )}

          <form onSubmit={handleForgotPassword}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label
                style={{
                  display: 'block',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  marginBottom: '0.5rem',
                  color: 'var(--gray-700)'
                }}
              >
                {t('email')}
              </label>
              <div style={{ position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: '1rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--gray-400)',
                    display: 'flex'
                  }}
                >
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                  placeholder="you@example.com"
                  autoComplete="email"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem 0.875rem 2.75rem',
                    border: '1.5px solid var(--border-light)',
                    borderRadius: '12px',
                    fontSize: '0.95rem',
                    outline: 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                    backgroundColor: '#fafbfc'
                  }}
                  onFocus={e => {
                    e.target.style.borderColor = 'var(--color-primary)'
                    e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.12)'
                    e.target.style.backgroundColor = '#ffffff'
                  }}
                  onBlur={e => {
                    e.target.style.borderColor = 'var(--border-light)'
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                boxShadow: '0 6px 18px rgba(5, 150, 105, 0.3)'
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="spin" />
                  {t('sending')}
                </>
              ) : (
                t('sendResetLink')
              )}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.75rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('rememberPassword')}{' '}
            <button
              onClick={() => {
                setAuthStep('form')
                setError('')
                setSuccess('')
              }}
              style={{
                color: 'var(--color-primary)',
                fontWeight: 700,
                cursor: 'pointer',
                background: 'none',
                border: 'none',
                padding: 0
              }}
            >
              {t('signIn')}
            </button>
          </p>
        </div>
      </div>
    )
  }

  // Preferences Screen (After Registration)
  if (authStep === 'preferences') {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card-container" style={{ maxWidth: '520px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
                borderRadius: '16px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                color: 'var(--color-primary)'
              }}
            >
              <Sparkles size={28} />
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              {t('customizeExperience')}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem' }}>
              {t('selectCategories')}
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: '0.75rem',
              marginBottom: '2rem'
            }}
          >
            {categories.map(cat => {
              const isSelected = selectedCategories.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  style={{
                    padding: '0.875rem 1rem',
                    border: isSelected ? '2px solid var(--color-primary)' : '1px solid var(--border-light)',
                    borderRadius: '12px',
                    background: isSelected ? 'var(--brand-primary-50)' : 'white',
                    color: isSelected ? 'var(--brand-primary-700)' : 'var(--text-main)',
                    fontWeight: isSelected ? 700 : 500,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: isSelected ? '0 2px 8px rgba(5, 150, 105, 0.15)' : 'none'
                  }}
                >
                  <span>{cat.name}</span>
                  {isSelected && <CheckCircle2 size={16} color="var(--color-primary)" />}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              type="button"
              onClick={() => setAuthStep('form')}
              className="btn-secondary"
              style={{ flex: 1, padding: '0.875rem', borderRadius: '12px', justifyContent: 'center' }}
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleSavePreferences}
              disabled={loading}
              className="btn-primary"
              style={{
                flex: 1.5,
                padding: '0.875rem',
                borderRadius: '12px',
                justifyContent: 'center',
                boxShadow: '0 6px 18px rgba(5, 150, 105, 0.3)'
              }}
            >
              {loading ? <Loader2 size={18} className="spin" /> : t('continue')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.875rem 1rem 0.875rem 2.75rem',
    border: '1.5px solid var(--border-light)',
    borderRadius: '12px',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    backgroundColor: 'var(--bg-main, #fafbfc)',
    color: 'var(--text-main, #0f172a)'
  }

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    e.target.style.borderColor = 'var(--color-primary)'
    e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.12)'
  }

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    e.target.style.borderColor = 'var(--border-light)'
    e.target.style.boxShadow = 'none'
  }

  // Main Auth Card (Sign In / Register)
  return (
    <div className="auth-page-wrapper">
      <SEO title="Sign In or Register | MudayHub" noindex={true} />
      <div
        className={`auth-card-container ${
          isRegister
            ? (accountType === 'vendor' ? 'auth-card-container--vendor' : 'auth-card-container--register')
            : ''
        }`}
      >
        {/* Decorative Top Accent Stripe */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '5px',
            background: 'linear-gradient(90deg, var(--brand-terracotta) 0%, var(--brand-amber) 100%)'
          }}
        />

        {/* Header & Logo */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '58px',
              height: '58px',
              background: 'linear-gradient(135deg, var(--brand-terracotta), var(--brand-amber))',
              borderRadius: '16px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              boxShadow: '0 8px 18px rgba(15, 118, 110, 0.22)',
              color: 'white'
            }}
          >
            <ShoppingBag size={30} />
          </div>
          <h1
            style={{
              fontSize: '1.75rem',
              fontWeight: 800,
              color: 'var(--text-main)',
              letterSpacing: '-0.02em',
              marginBottom: '0.35rem'
            }}
          >
            {isRegister
              ? (accountType === 'vendor' ? 'Register as Seller / ሻጭ' : t('createAccount'))
              : t('welcomeBack')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem' }}>
            {isRegister
              ? (accountType === 'vendor' ? 'Sell your products across every category to local & global buyers' : t('joinGebeya'))
              : t('signInToContinue')}
          </p>
        </div>

        {/* Segmented Control Tabs (Sign In / Register) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'var(--surface-tertiary, var(--gray-100))',
            border: '1px solid var(--border-light)',
            padding: '4px',
            borderRadius: '14px',
            marginBottom: '1.25rem',
            userSelect: 'none'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setIsRegister(false)
              setError('')
              setIsRateLimited(false)
              setSuccess('')
            }}
            style={{
              padding: '0.625rem',
              borderRadius: '10px',
              border: 'none',
              fontSize: '0.925rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: !isRegister ? 'var(--bg-card)' : 'transparent',
              color: !isRegister ? 'var(--text-main)' : 'var(--text-muted)',
              boxShadow: !isRegister ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {t('signIn')}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true)
              setError('')
              setIsRateLimited(false)
              setSuccess('')
            }}
            style={{
              padding: '0.625rem',
              borderRadius: '10px',
              border: 'none',
              fontSize: '0.925rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: isRegister ? 'var(--bg-card)' : 'transparent',
              color: isRegister ? 'var(--text-main)' : 'var(--text-muted)',
              boxShadow: isRegister ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {t('createAccount')}
          </button>
        </div>

        {/* Account Type Selector (Buyer vs Vendor) when creating account */}
        {isRegister && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginBottom: '1.5rem',
              background: 'var(--surface-tertiary, var(--gray-100))',
              padding: '4px',
              borderRadius: '12px',
              border: '1px solid var(--border-light)'
            }}
          >
            <button
              type="button"
              onClick={() => {
                setAccountType('buyer')
                setError('')
              }}
              style={{
                padding: '0.625rem 0.5rem',
                borderRadius: '9px',
                border: 'none',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                background: accountType === 'buyer' ? 'var(--bg-card)' : 'transparent',
                color: accountType === 'buyer' ? 'var(--text-main)' : 'var(--text-muted)',
                boxShadow: accountType === 'buyer' ? '0 2px 6px rgba(0,0,0,0.12)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              <User size={15} />
              <span>Buyer (ሸማች)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountType('vendor')
                setError('')
              }}
              style={{
                padding: '0.625rem 0.5rem',
                borderRadius: '9px',
                border: 'none',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                background: accountType === 'vendor' ? 'var(--bg-card)' : 'transparent',
                color: accountType === 'vendor' ? 'var(--text-main)' : 'var(--text-muted)',
                boxShadow: accountType === 'vendor' ? '0 2px 6px rgba(0,0,0,0.12)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              <Store size={15} />
              <span>Seller / Vendor (ሻጭ)</span>
            </button>
          </div>
        )}

        {/* Error / Rate Limit Alert Banner */}
        {error && (
          <div
            style={{
              background: '#fef2f2',
              color: '#b91c1c',
              padding: '0.875rem 1rem',
              borderRadius: '12px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid #fecaca',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem' }}>
              <AlertCircle size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ flex: 1, lineHeight: 1.45 }}>{error}</div>
            </div>
            {isRateLimited && (
              <button
                type="button"
                onClick={handleResetRateLimit}
                style={{
                  alignSelf: 'flex-start',
                  marginTop: '0.25rem',
                  marginLeft: '1.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: '#991b1b',
                  background: 'white',
                  border: '1px solid #fca5a5',
                  padding: '0.25rem 0.625rem',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                <RotateCcw size={12} />
                Reset Rate Limit
              </button>
            )}
          </div>
        )}

        {/* Success Alert Banner */}
        {success && (
          <div
            style={{
              background: '#f0fdf4',
              color: '#15803d',
              padding: '0.875rem 1rem',
              borderRadius: '12px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.625rem'
            }}
          >
            <CheckCircle2 size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>{success}</div>
          </div>
        )}

        {/* Form Inputs */}
        {isRegister && accountType === 'vendor' ? (
          <form onSubmit={handleVendorRegister}>
            {/* Vendor Program Summary */}
            <div
              style={{
                background: 'linear-gradient(135deg, #ecfdf5, #f0fdf4)',
                border: '1px solid #bbf7d0',
                borderRadius: '12px',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem',
                fontSize: '0.8125rem',
                color: '#166534',
                lineHeight: 1.45
              }}
            >
              <Sparkles size={18} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>MudayHub Seller Program:</strong> 0% initial listing fee • Seller review before publishing • Payout requests after approval
              </div>
            </div>

            {/* Shop Name */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Shop / Brand Name (የሱቅ / የድርጅት ስም) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <Store size={18} />
                </span>
                <input
                  type="text"
                  value={vendorData.shopName}
                  onChange={e => setVendorData({ ...vendorData, shopName: e.target.value })}
                  required
                  placeholder="e.g. Horizon Store"
                  style={inputStyle}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
              </div>
            </div>

            {/* Owner Full Name */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Owner / Artisan Full Name (የባለቤቱ ስም) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <User size={18} />
                </span>
                <input
                  type="text"
                  value={vendorData.ownerName}
                  onChange={e => setVendorData({ ...vendorData, ownerName: e.target.value })}
                  required
                  placeholder="e.g. Almaz Bekele"
                  style={inputStyle}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
              </div>
            </div>

            {/* Business Email */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Business Email (የስራ ኢሜይል) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  value={vendorData.email}
                  onChange={e => setVendorData({ ...vendorData, email: e.target.value })}
                  required
                  placeholder="shop@example.com"
                  style={inputStyle}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
              </div>
            </div>

            {/* Business Phone */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Business Phone (ስልክ ቁጥር) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <Phone size={18} />
                </span>
                <input
                  type="tel"
                  value={vendorData.phone}
                  onChange={e => setVendorData({ ...vendorData, phone: e.target.value })}
                  required
                  placeholder="0911234567 or +251 9..."
                  style={inputStyle}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
              </div>
            </div>

            {/* Category / Business Type */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Primary Store Category (ዋና የምርት ዘርፍ) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <Building2 size={18} />
                </span>
                <select
                  value={vendorData.businessType}
                  onChange={e => setVendorData({ ...vendorData, businessType: e.target.value })}
                  style={{ ...inputStyle, appearance: 'auto', cursor: 'pointer' }}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                >
                  <option value="General Retail & Multi-Category">🏬 General Retail & Multi-Category</option>
                  <option value="Electronics & Gadgets">💻 Electronics & Gadgets</option>
                  <option value="Fashion & Apparel">👗 Fashion & Apparel</option>
                  <option value="Home, Kitchen & Living">🛋️ Home, Kitchen & Living</option>
                  <option value="Groceries, Coffee & Specialty Foods">☕ Groceries, Coffee & Specialty Foods</option>
                  <option value="Beauty & Personal Care">✨ Beauty & Personal Care</option>
                  <option value="Leather Goods & Accessories">👜 Leather Goods & Accessories</option>
                  <option value="Handicrafts, Art & Cultural Goods">🏺 Handicrafts, Art & Cultural Goods</option>
                  <option value="Books, Office & Media">📚 Books, Office & Media</option>
                  <option value="Sports & Outdoors">🏃 Sports & Outdoors</option>
                </select>
              </div>
            </div>

            {/* City */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                City / Region (ከተማ / አካባቢ) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <MapPin size={18} />
                </span>
                <input
                  type="text"
                  required
                  list="auth-vendor-cities"
                  value={vendorData.city}
                  onChange={e => setVendorData({ ...vendorData, city: e.target.value })}
                  placeholder="e.g. Addis Ababa, Nairobi, Dubai, London"
                  style={inputStyle}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
                <datalist id="auth-vendor-cities">
                  <option value="Addis Ababa" />
                  <option value="Dire Dawa" />
                  <option value="Hawassa" />
                  <option value="Bahir Dar" />
                  <option value="Nairobi" />
                  <option value="Dubai" />
                  <option value="London" />
                  <option value="New York" />
                </datalist>
              </div>
            </div>

            {/* Workshop / Sub-city */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Workshop / Sub-city (ክፍለ ከተማ / አድራሻ) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <input
                type="text"
                value={vendorData.location}
                onChange={e => setVendorData({ ...vendorData, location: e.target.value })}
                required
                placeholder="e.g. Bole, Piazza, Merkato"
                style={inputStyle}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>

            {/* TIN / License (Optional) */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                TIN Number / Trade License (የግብር መለያ ቁጥር - optional)
              </label>
              <input
                type="text"
                value={vendorData.taxId}
                onChange={e => setVendorData({ ...vendorData, taxId: e.target.value })}
                placeholder="Optional for home cottage artisans"
                style={inputStyle}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>

            <p style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', marginBottom: '1.15rem' }}>
              Payout details can be added from your seller dashboard after your shop is approved.
            </p>

            {/* Store Description / Craft Story */}
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Artisan Story & Products (ስለ ምርቶችዎ ማብራሪያ) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <textarea
                value={vendorData.description}
                onChange={e => setVendorData({ ...vendorData, description: e.target.value })}
                required
                rows={3}
                placeholder="Describe your handmade crafts, cultural heritage, and products..."
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  minHeight: '80px',
                  fontFamily: 'inherit'
                }}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem', color: 'var(--gray-700)' }}>
                Password (የይለፍ ቃል) <span style={{ color: 'var(--error-500)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', display: 'flex' }}>
                  <Lock size={18} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={vendorData.password}
                  onChange={e => setVendorData({ ...vendorData, password: e.target.value })}
                  required
                  minLength={12}
                  placeholder="12+ characters, mixed case, number, symbol"
                  autoComplete="new-password"
                  style={{ ...inputStyle, paddingRight: '2.85rem' }}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--gray-400)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.35rem',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '1.025rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.625rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 8px 20px -3px rgba(5, 150, 105, 0.4)',
                border: 'none',
                marginTop: '1.25rem'
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="spin" />
                  <span>Registering Vendor Shop...</span>
                </>
              ) : (
                <>
                  <Store size={18} />
                  <span>Register as MudayHub Vendor / ሻጭ ሁን</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleAuth}>
              {isRegister && (
                <>
                  <div style={{ marginBottom: '1.15rem' }}>
                    <label
                      style={{
                        display: 'block',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        marginBottom: '0.45rem',
                        color: 'var(--gray-700)'
                      }}
                    >
                      {t('fullName')}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: '1rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--gray-400)',
                          display: 'flex'
                        }}
                      >
                        <User size={18} />
                      </span>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        required
                        placeholder="Abebe Bikila"
                        autoComplete="name"
                        style={inputStyle}
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.15rem' }}>
                    <label
                      style={{
                        display: 'block',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        marginBottom: '0.45rem',
                        color: 'var(--gray-700)'
                      }}
                    >
                      {t('phone')} (optional)
                    </label>
                    <div style={{ position: 'relative' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: '1rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--gray-400)',
                          display: 'flex'
                        }}
                      >
                        <Phone size={18} />
                      </span>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="0911234567 or +251 911..."
                        autoComplete="tel"
                        style={inputStyle}
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                      />
                    </div>
                  </div>
                </>
              )}

              <div style={{ marginBottom: '1.15rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    marginBottom: '0.45rem',
                    color: 'var(--gray-700)'
                  }}
                >
                  {t('email')}
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '1rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--gray-400)',
                      display: 'flex'
                    }}
                  >
                    <Mail size={18} />
                  </span>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    required
                    placeholder="you@example.com"
                    autoComplete="email"
                    style={inputStyle}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                  />
                </div>
              </div>

              <div style={{ marginBottom: isRegister ? '1.5rem' : '0.85rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.45rem'
                  }}
                >
                  <label
                    style={{
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      color: 'var(--gray-700)'
                    }}
                  >
                    {t('password')}
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthStep('forgot-password')
                        setError('')
                        setIsRateLimited(false)
                        setSuccess('')
                      }}
                      style={{
                        color: 'var(--color-primary)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontSize: '0.825rem',
                        background: 'none',
                        border: 'none',
                        padding: 0
                      }}
                    >
                      {t('forgotPassword')}
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '1rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--gray-400)',
                      display: 'flex'
                    }}
                  >
                    <Lock size={18} />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={isRegister ? 12 : undefined}
                    placeholder={isRegister ? '12+ characters, mixed case, number, symbol' : 'Enter your password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    style={{ ...inputStyle, paddingRight: '2.85rem' }}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.85rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--gray-400)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0.35rem',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '1rem',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '1.025rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.625rem',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 8px 20px -3px rgba(5, 150, 105, 0.4)',
                  border: 'none',
                  marginTop: '1.25rem',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                }}
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="spin" />
                    {t('pleaseWait')}
                  </>
                ) : isRegister ? (
                  t('createAccount')
                ) : (
                  t('signIn')
                )}
              </button>
            </form>

            {/* Social Login Divider */}
            <div style={{ display: 'flex', alignItems: 'center', margin: '1.5rem 0 1.25rem', gap: '0.75rem' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-light, #e5e7eb)' }} />
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6b7280)', fontWeight: 500 }}>
                or continue with
              </span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-light, #e5e7eb)' }} />
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                border: '1.5px solid var(--border-light, #e5e7eb)',
                background: 'white',
                color: 'var(--gray-800, #1f2937)',
                fontSize: '0.95rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background 0.2s ease, border-color 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f9fafb'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'white'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isRegister ? 'Sign up with Google' : 'Sign in with Google'}</span>
            </button>
          </>
        )}

        {/* Bottom Switch Link */}
        <p
          style={{
            textAlign: 'center',
            marginTop: '1.75rem',
            color: 'var(--text-muted)',
            fontSize: '0.925rem'
          }}
        >
          {isRegister ? t('alreadyHaveAccount') : t('dontHaveAccount')}{' '}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister)
              setError('')
              setIsRateLimited(false)
              setSuccess('')
              setAuthStep('form')
            }}
            style={{
              color: 'var(--color-primary)',
              fontWeight: 700,
              cursor: 'pointer',
              background: 'none',
              border: 'none',
              padding: 0
            }}
          >
            {isRegister ? t('signIn') : t('createAccount')}
          </button>
        </p>
      </div>
    </div>
  )
}
