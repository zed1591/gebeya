import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ShoppingBag, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { checkRateLimit, recordClientAttempt } from '../lib/rateLimiter'

type AuthStep = 'form' | 'preferences' | 'success' | 'forgot-password'

export default function Auth() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { signIn, signUp, user, loading: authLoading } = useAuth()
  const { showToast } = useToast()
  const { t } = useLanguage()
  const redirectPath = searchParams.get('redirect') || '/'
  const [isRegister, setIsRegister] = useState(searchParams.get('mode') === 'register')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [authStep, setAuthStep] = useState<AuthStep>('form')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: ''
  })
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])

  useEffect(() => {
    if (user && !authLoading && authStep === 'success') {
      navigate(redirectPath)
    }
  }, [user, authLoading, navigate, authStep, redirectPath])

  useEffect(() => {
    if (!loading) return
    const timeout = setTimeout(() => {
      setLoading(false)
    }, 10000)
    return () => clearTimeout(timeout)
  }, [loading])

  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), 4000)
    return () => clearTimeout(timer)
  }, [])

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
    setSuccess('')

    try {
      const rateType = isRegister ? 'signup' : 'login'
      const rate = await checkRateLimit(formData.email.toLowerCase(), rateType)
      if (!rate.allowed) {
        throw new Error(
          `Too many attempts. Please wait ${Math.ceil(rate.retryAfterMs / 60000)} minutes and try again.`
        )
      }

      if (isRegister) {
        if (!formData.fullName.trim()) {
          throw new Error('Please enter your full name')
        }
        if (formData.password.length < 6) {
          throw new Error('Password must be at least 6 characters')
        }
        const { error } = await signUp(formData.email, formData.password, formData.fullName)
        if (error) {
          recordClientAttempt(formData.email.toLowerCase(), rateType, false)
          if (error.message.includes('already registered')) {
            throw new Error('An account with this email already exists. Please sign in instead.')
          }
          throw error
        }
        recordClientAttempt(formData.email.toLowerCase(), rateType, true)
        setAuthStep('preferences')
        showToast('success', t('accountCreated'))
      } else {
        const { error } = await signIn(formData.email, formData.password)
        if (error) {
          recordClientAttempt(formData.email.toLowerCase(), rateType, false)
          if (error.message.includes('Invalid login credentials')) {
             throw new Error(t('invalidCredentials'))
          }
          throw error
        }
        recordClientAttempt(formData.email.toLowerCase(), rateType, true)
        setLoading(false)
        navigate(redirectPath)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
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
    } catch (err) {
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
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: window.location.origin + '/auth'
      })

      if (error) throw error
      setSuccess('Password reset link sent! Check your email and follow the instructions.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset link')
    } finally {
      setLoading(false)
    }
  }

  const toggleCategory = (catId: string) => {
    setSelectedCategories(prev =>
      prev.includes(catId)
        ? prev.filter(id => id !== catId)
        : [...prev, catId]
    )
  }

  if (authLoading && !showForm) {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Loader2 size={32} className="spin" />
      </div>
    )
  }

  if (authStep === 'success') {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
        background: 'linear-gradient(135deg, var(--primary-50), var(--secondary-50))'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
          padding: '2.5rem',
          width: '100%',
          maxWidth: '420px',
          textAlign: 'center'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'var(--success-100)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem'
          }}>
            <ShoppingBag size={32} color="var(--success-600)" />
          </div>
           <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('welcomeToGebeya')}</h1>
           <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
             {t('personalizeExperience')}
           </p>
           <button
             onClick={() => navigate('/')}
             className="btn-primary"
             style={{ width: '100%', padding: '1rem' }}
           >
             {t('startShopping')}
           </button>
        </div>
      </div>
    )
  }

  if (authStep === 'forgot-password') {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
        background: 'linear-gradient(135deg, var(--primary-50), var(--secondary-50))'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
          padding: '2.5rem',
          width: '100%',
          maxWidth: '420px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
             <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('resetPassword')}</h1>
             <p style={{ color: 'var(--gray-500)' }}>
               {t('resetPasswordDesc')}
             </p>
          </div>

          {error && (
            <div style={{
              background: '#fee2e2',
              color: '#dc2626',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid #fecaca'
            }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{
              background: '#dcfce7',
              color: '#16a34a',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid #bbf7d0'
            }}>
              {success}
            </div>
          )}

          <form onSubmit={handleForgotPassword}>
            <div style={{ marginBottom: '1.5rem' }}>
               <label style={{
                 display: 'block',
                 fontWeight: 500,
                 marginBottom: '0.5rem',
                 color: 'var(--gray-700)'
               }}>
                 {t('email')}
               </label>
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  border: '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = 'var(--primary-500)'}
                onBlur={e => e.target.style.borderColor = 'var(--gray-200)'}
                placeholder="you@example.com"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '1.25rem',
                background: loading ? 'var(--gray-400)' : 'var(--color-primary)',
                color: 'white',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '1.125rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(5, 150, 105, 0.4)',
                border: 'none',
                marginTop: '0.5rem'
              }}
            >
               {loading ? (
                 <>
                   <Loader2 size={22} className="spin" />
                   {t('sending')}
                 </>
               ) : t('sendResetLink')}
            </button>
          </form>

          <p style={{
            textAlign: 'center',
            marginTop: '1.5rem',
            color: 'var(--gray-500)',
            fontSize: '0.9375rem'
          }}>
             {t('rememberPassword')}{' '}
             <button
              onClick={() => {
                setAuthStep('form')
                setError('')
                setSuccess('')
              }}
              style={{
                color: 'var(--primary-600)',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '1rem',
                textDecoration: 'underline',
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

  if (authStep === 'preferences') {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
        background: 'linear-gradient(135deg, var(--primary-50), var(--secondary-50))'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
          padding: '2.5rem',
          width: '100%',
          maxWidth: '500px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
             <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('customizeExperience')}</h1>
             <p style={{ color: 'var(--gray-500)' }}>
               {t('selectCategories')}
             </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: '0.75rem',
            marginBottom: '2rem'
          }}>
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                style={{
                  padding: '0.75rem',
                  border: selectedCategories.includes(cat.id) ? '2px solid var(--primary-600)' : '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  background: selectedCategories.includes(cat.id) ? 'var(--primary-50)' : 'white',
                  color: selectedCategories.includes(cat.id) ? 'var(--primary-700)' : 'var(--gray-700)',
                  fontWeight: selectedCategories.includes(cat.id) ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              type="button"
              onClick={() => setAuthStep('form')}
              className="btn-secondary"
              style={{ flex: 1, padding: '1rem', justifyContent: 'center' }}
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleSavePreferences}
              disabled={loading}
              className="btn-primary"
              style={{ flex: 1, padding: '1rem', justifyContent: 'center' }}
            >
               {loading ? <Loader2 size={20} className="spin" /> : t('continue')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem',
      background: 'linear-gradient(135deg, var(--primary-50), var(--secondary-50))'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        padding: '2.5rem',
        width: '100%',
        maxWidth: '420px'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--primary-600), var(--secondary-500))',
            borderRadius: '12px',
            padding: '12px',
            display: 'inline-flex',
            marginBottom: '1rem'
          }}>
            <ShoppingBag size={32} color="white" />
          </div>
           <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
             {isRegister ? t('createAccount') : t('welcomeBack')}
           </h1>
           <p style={{ color: 'var(--gray-500)' }}>
             {isRegister
               ? t('joinGebeya')
               : t('signInToContinue')}
           </p>
        </div>

        {error && (
          <div style={{
            background: '#fee2e2',
            color: '#dc2626',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            fontSize: '0.875rem',
            border: '1px solid #fecaca'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            background: '#dcfce7',
            color: '#16a34a',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            fontSize: '0.875rem',
            border: '1px solid #bbf7d0'
          }}>
            {success}
          </div>
        )}

        <form onSubmit={handleAuth}>
          {isRegister && (
            <div style={{ marginBottom: '1rem' }}>
               <label style={{
                 display: 'block',
                 fontWeight: 500,
                 marginBottom: '0.5rem',
                 color: 'var(--gray-700)'
               }}>
                 {t('fullName')}
               </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  border: '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = 'var(--primary-500)'}
                onBlur={e => e.target.style.borderColor = 'var(--gray-200)'}
                placeholder="Enter your full name"
              />
            </div>
          )}

          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'block',
              fontWeight: 500,
              marginBottom: '0.5rem',
              color: 'var(--gray-700)'
            }}>
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              required
              style={{
                width: '100%',
                padding: '0.875rem 1rem',
                border: '1px solid var(--gray-200)',
                borderRadius: '8px',
                fontSize: '1rem',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = 'var(--primary-500)'}
              onBlur={e => e.target.style.borderColor = 'var(--gray-200)'}
              placeholder="you@example.com"
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
               <label style={{
                 display: 'block',
                 fontWeight: 500,
                 marginBottom: '0.5rem',
                 color: 'var(--gray-700)'
               }}>
                 {t('password')}
               </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  paddingRight: '3rem',
                  border: '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = 'var(--primary-500)'}
                onBlur={e => e.target.style.borderColor = 'var(--gray-200)'}
                placeholder={isRegister ? "At least 6 characters" : "Enter your password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--gray-400)',
                  background: 'none',
                  padding: '0.25rem'
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {!isRegister && (
            <p style={{
              textAlign: 'right',
              marginBottom: '1.5rem'
            }}>
              <button
                type="button"
                onClick={() => {
                  setAuthStep('forgot-password')
                  setError('')
                  setSuccess('')
                }}
                style={{
                  color: 'var(--primary-600)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  textDecoration: 'underline',
                  background: 'none',
                  border: 'none',
                  padding: 0
                }}
              >
                Forgot password?
              </button>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '1.25rem',
              background: loading ? 'var(--gray-400)' : 'var(--color-primary)',
              color: 'white',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '1.125rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(5, 150, 105, 0.4)',
              border: 'none',
              marginTop: '0.5rem'
            }}
          >
             {loading ? (
               <>
                 <Loader2 size={22} className="spin" />
                 {t('pleaseWait')}
               </>
             ) : isRegister ? t('createAccount') : t('signIn')}
          </button>
        </form>

        <p style={{
          textAlign: 'center',
          marginTop: '1.5rem',
          color: 'var(--gray-500)',
          fontSize: '0.9375rem'
        }}>
           {isRegister ? t('alreadyHaveAccount') : t('dontHaveAccount')}{' '}
          <button
            onClick={() => {
              setIsRegister(!isRegister)
              setError('')
              setSuccess('')
              setAuthStep('form')
            }}
            style={{
              color: 'var(--primary-600)',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '1rem',
              textDecoration: 'underline',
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
