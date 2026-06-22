import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Store, MapPin, Phone, Mail, ArrowLeft, CheckCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function BecomeVendor() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    shop_name: '',
    description: '',
    location: '',
    city: 'Addis Ababa',
    phone: '',
    email: user?.email || ''
  })

  const cities = ['Addis Ababa', 'Dire Dawa', 'Bahir Dar', 'Gondar', 'Mekelle', 'Hawassa', 'Jimma', 'Harar']

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      navigate('/auth?redirect=/become-vendor')
      return
    }

    setLoading(true)
    const slug = generateSlug(formData.shop_name)

    const { error } = await supabase
      .from('vendors')
      .insert({
        user_id: user.id,
        shop_name: formData.shop_name,
        shop_slug: slug,
        description: formData.description,
        location: formData.location,
        city: formData.city,
        phone: formData.phone,
        email: formData.email
      })

    setLoading(false)
    if (!error) {
      setSubmitted(true)
    } else {
      alert('Error creating application. Please try again.')
    }
  }

  if (submitted) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '500px',
          background: 'white',
          padding: '3rem',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'var(--success-500)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <CheckCircle size={40} color="white" />
          </div>
          <h2 style={{ marginBottom: '1rem' }}>Application Submitted!</h2>
          <p style={{ color: 'var(--gray-600)', marginBottom: '2rem', lineHeight: 1.6 }}>
            Thank you for applying to become a vendor on Gebeya. Our team will review your application within 24-48 hours. You'll receive an email once approved.
          </p>
          <Link to="/">
            <button style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--primary-600)',
              color: 'white',
              borderRadius: '8px',
              fontWeight: 600
            }}>
              Return Home
            </button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--gray-50)', minHeight: 'calc(100vh - 64px)', padding: '2rem 0' }}>
      <div className="container" style={{ maxWidth: '700px' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--gray-600)' }}>
          <ArrowLeft size={20} />
          Back to Home
        </Link>

        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '2rem',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'var(--primary-100)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem'
            }}>
              <Store size={28} color="var(--primary-600)" />
            </div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Become a Vendor</h1>
            <p style={{ color: 'var(--gray-500)' }}>Start selling your products on Ethiopia's marketplace</p>
          </div>

          {!user ? (
            <div style={{ textAlign: 'center', padding: '2rem', background: 'var(--gray-50)', borderRadius: '12px' }}>
              <p style={{ marginBottom: '1rem' }}>You need an account to become a vendor</p>
              <Link to="/auth?redirect=/become-vendor">
                <button style={{
                  padding: '0.75rem 2rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 600
                }}>
                  Sign In / Sign Up
                </button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                  Shop Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.shop_name}
                  onChange={e => setFormData({ ...formData, shop_name: e.target.value })}
                  placeholder="e.g., Addis Coffee Roasters"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                  Shop Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Tell customers about your shop and products..."
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    <MapPin size={14} style={{ marginRight: '0.25rem' }} />
                    City *
                  </label>
                  <select
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      background: 'white'
                    }}
                  >
                    {cities.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    Specific Area/Location
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Bole Road"
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    <Phone size={14} style={{ marginRight: '0.25rem' }} />
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+251 9X XXX XXXX"
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    <Mail size={14} style={{ marginRight: '0.25rem' }} />
                    Business Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="shop@example.com"
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>

              <div style={{
                background: 'var(--primary-50)',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1.5rem'
              }}>
                <h4 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>What happens next?</h4>
                <ul style={{ color: 'var(--gray-600)', fontSize: '0.875rem', paddingLeft: '1.25rem' }}>
                  <li>Our team reviews your application (24-48 hours)</li>
                  <li>Once approved, you can add products immediately</li>
                  <li>Set up your payment details for payouts</li>
                  <li>Start selling to customers across Ethiopia!</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'var(--gray-900)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '1rem',
                  cursor: loading ? 'wait' : 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
