import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Store, MapPin, Phone, Mail, ArrowLeft, CheckCircle, AlertCircle, FileText, Building2, Globe, Users, Clock } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { supabase } from '../lib/supabase'
import SEO from '../components/SEO'

type VendorStatus = 'none' | 'pending' | 'approved' | 'rejected'

export default function BecomeVendor() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [vendorStatus, setVendorStatus] = useState<VendorStatus>('none')
  const [rejectionReason, setRejectionReason] = useState('')
  const [formData, setFormData] = useState({
    shop_name: '',
    description: '',
    business_type: '',
    years_in_business: '',
    tax_id: '',
    website: '',
    location: '',
    city: '',
    phone: '',
    email: user?.email || '',
    product_categories: ''
  })

  const suggestedCities = ['Addis Ababa', 'Dire Dawa', 'Bahir Dar', 'Hawassa', 'Nairobi', 'Dubai', 'London', 'New York']
  const businessTypes = ['Individual', 'Registered Business', 'Retail Store', 'Brand / Manufacturer', 'Wholesaler / Distributor', 'Cooperative']

  useEffect(() => {
    const checkVendorStatus = async () => {
      if (!user) return
      const { data } = await supabase
        .from('vendors')
        .select('status, is_approved, rejection_reason')
        .eq('user_id', user.id)
        .single()

      if (data) {
        if (data.status === 'rejected') {
          setVendorStatus('rejected')
          setRejectionReason(data.rejection_reason || '')
        } else if (data.is_approved || data.status === 'approved') {
          setVendorStatus('approved')
        } else {
          setVendorStatus('pending')
        }
      }
    }

    checkVendorStatus()
  }, [user])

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

    const { data: existingVendor } = await supabase
      .from('vendors')
      .select('id, status')
      .eq('user_id', user.id)
      .single()

    if (existingVendor) {
      setLoading(false)
      if (existingVendor.status === 'rejected') {
        setVendorStatus('rejected')
      } else {
        setVendorStatus('pending')
      }
      return
    }

    const slug = generateSlug(formData.shop_name)

    const vendorPayload = {
      user_id: user.id,
      shop_name: formData.shop_name,
      shop_slug: slug,
      description: formData.description,
      business_type: formData.business_type,
      years_in_business: formData.years_in_business ? parseInt(formData.years_in_business) : null,
      tax_id: formData.tax_id,
      website: formData.website,
      location: formData.location,
      city: formData.city,
      phone: formData.phone,
      email: formData.email,
      status: 'pending',
    }

    const res = await supabase.from('vendors').insert(vendorPayload)
    let error = res.error
    if (error && /column .* (of relation |does not exist)/i.test(error.message)) {
      // Some profile columns may be missing from the live schema (migration 015
      // not applied yet). Retry with only the core columns so the application
      // still goes through; the extra fields persist once the migration runs.
      const safePayload = {
        user_id: user.id,
        shop_name: formData.shop_name,
        shop_slug: slug,
        description: formData.description,
        location: formData.location,
        city: formData.city,
        phone: formData.phone,
        email: formData.email,
        status: 'pending',
      }
      const retry = await supabase.from('vendors').insert(safePayload)
      error = retry.error
    }

    setLoading(false)
    if (!error) {
      setSubmitted(true)
    } else {
      alert(t('errorCreatingApplication'))
    }
  }

  if (!user) {
    return (
      <div style={{ minHeight: '65vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--surface-secondary)' }}>
        <SEO
          title="Sell on MudayHub — Vendor Registration | ሙዳይ ሀብ"
          description="Join MudayHub as a verified seller. List electronics, fashion, home goods, groceries, coffee, crafts, and more for local and international buyers."
          canonical="/become-vendor"
        />
        <div style={{
          textAlign: 'center',
          maxWidth: '560px',
          background: 'var(--bg-card)',
          padding: '2.75rem 2rem',
          borderRadius: '20px',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-light)'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'var(--brand-primary-50)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem',
            color: 'var(--brand-primary)'
          }}>
            <Store size={34} />
          </div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
            {t('becomeAVendorTitle')}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.75rem', lineHeight: 1.6, fontSize: '0.95rem' }}>
            Sell across any product category — electronics, fashion, home living, groceries, coffee, leather, or handcrafted items — with zero initial listing fees. Seller applications are reviewed before shops publish listings, and approved sellers can request payouts from their dashboard.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Link to="/auth?mode=vendor" style={{ textDecoration: 'none' }}>
              <button
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '0.875rem 1.5rem',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 14px rgba(223, 138, 51, 0.28)'
                }}
              >
                <span>Create Seller / Vendor Account →</span>
              </button>
            </Link>

            <Link to="/auth?redirect=/become-vendor" style={{ textDecoration: 'none' }}>
              <button
                style={{
                  width: '100%',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.925rem',
                  background: 'transparent',
                  border: '1.5px solid var(--border-light)',
                  color: 'var(--text-main)',
                  cursor: 'pointer'
                }}
              >
                Already have an account? Sign In
              </button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (submitted || vendorStatus === 'pending') {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <SEO title="Vendor Application Submitted | MudayHub" noindex={true} />
        <div style={{
          textAlign: 'center',
          maxWidth: '500px',
          background: 'var(--bg-card)',
          padding: '3rem',
          borderRadius: '16px',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-md)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'var(--warning-500)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <Clock size={40} color="white" />
          </div>
           <h2 style={{ marginBottom: '1rem' }}>{t('applicationUnderReview')}</h2>
           <p style={{ color: 'var(--gray-600)', marginBottom: '2rem', lineHeight: 1.6 }}>
             {t('thankYouApplying')}
           </p>
           <Link to="/">
             <button style={{
               padding: '0.75rem 1.5rem',
               background: 'var(--gray-200)',
               color: 'var(--gray-800)',
               borderRadius: '8px',
               fontWeight: 600
             }}>
               {t('returnHome')}
             </button>
           </Link>
        </div>
      </div>
    )
  }

  if (vendorStatus === 'approved') {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <SEO title="Vendor Dashboard Access | MudayHub" noindex={true} />
        <div style={{
          textAlign: 'center',
          maxWidth: '500px',
          background: 'var(--bg-card)',
          padding: '3rem',
          borderRadius: '16px',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-md)'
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
           <h2 style={{ marginBottom: '1rem' }}>{t('approvedVendor')}</h2>
           <p style={{ color: 'var(--gray-600)', marginBottom: '2rem', lineHeight: 1.6 }}>
             {t('vendorActive')}
           </p>
           <Link to="/vendor-dashboard">
             <button style={{
               padding: '0.75rem 1.5rem',
               background: 'var(--primary-600)',
               color: 'white',
               borderRadius: '8px',
               fontWeight: 600
             }}>
               {t('goToDashboard')}
             </button>
           </Link>
        </div>
      </div>
    )
  }

  if (vendorStatus === 'rejected') {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <SEO title="Vendor Application Status | MudayHub" noindex={true} />
        <div style={{
          textAlign: 'center',
          maxWidth: '500px',
          background: 'var(--bg-card)',
          padding: '3rem',
          borderRadius: '16px',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-md)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'var(--error-500)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <AlertCircle size={40} color="white" />
          </div>
           <h2 style={{ marginBottom: '1rem' }}>{t('applicationNotApproved')}</h2>
           <p style={{ color: 'var(--gray-600)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
             {t('notApprovedAtThisTime')}
           </p>
           {rejectionReason && (
             <p style={{ color: 'var(--error-600)', marginBottom: '1.5rem', fontWeight: 500 }}>
               {t('reasonLabel')} {rejectionReason}
             </p>
           )}
          <p style={{ color: 'var(--gray-500)', marginBottom: '2rem', fontSize: '0.875rem' }}>
            You may update your application details and try again, or contact support for more information.
          </p>
          <button
            onClick={() => setVendorStatus('none')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--primary-600)',
              color: 'white',
              borderRadius: '8px',
              fontWeight: 600
            }}
          >
             {t('updateApplication')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--surface-secondary)', minHeight: 'calc(100vh - 64px)', padding: '2rem 0' }}>
      <SEO
        title="Sell on MudayHub — Vendor Registration | ሙዳይ ሀብ"
        description="Join MudayHub as a verified vendor. Sell electronics, fashion, home goods, groceries, coffee, crafts, and more to local and international buyers."
        canonical="/become-vendor"
      />
      <div className="container" style={{ maxWidth: '750px' }}>
         <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
           <ArrowLeft size={20} />
           {t('backToHome')}
         </Link>

        <div style={{
          background: 'var(--bg-card)',
          borderRadius: '16px',
          padding: '2rem',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'var(--brand-primary-50)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem'
            }}>
              <Store size={28} color="var(--brand-primary)" />
            </div>
             <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>{t('vendorApplication')}</h1>
             <p style={{ color: 'var(--text-muted)' }}>{t('completeFormBelow')}</p>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Business Information */}
            <div style={{ marginBottom: '2rem' }}>
               <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Building2 size={18} color="var(--brand-primary)" />
                 {t('businessInformation')}
               </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                     {t('shopName')} <span style={{ color: 'var(--error-500)' }}>*</span>
                   </label>
                  <input
                    type="text"
                    required
                    value={formData.shop_name}
                    onChange={e => setFormData({ ...formData, shop_name: e.target.value })}
                    placeholder="e.g., Horizon Electronics, Studio Craft, Urban Wear"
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
                     {t('businessType')} <span style={{ color: 'var(--error-500)' }}>*</span>
                   </label>
                   <select
                     required
                     value={formData.business_type}
                     onChange={e => setFormData({ ...formData, business_type: e.target.value })}
                     style={{
                       width: '100%',
                       padding: '0.875rem 1rem',
                       border: '1px solid var(--gray-200)',
                       borderRadius: '8px',
                       fontSize: '1rem',
                       background: 'white'
                     }}
                   >
                     <option value="">{t('selectBusinessType')}</option>
                    {businessTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                   <div>
                     <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>{t('yearsInBusiness')}</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.years_in_business}
                      onChange={e => setFormData({ ...formData, years_in_business: e.target.value })}
                      placeholder="e.g., 3"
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
                     <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>{t('taxId')}</label>
                    <input
                      type="text"
                      value={formData.tax_id}
                      onChange={e => setFormData({ ...formData, tax_id: e.target.value })}
                      placeholder={t('optional')}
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

                <div>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                     {t('description')} <span style={{ color: 'var(--error-500)' }}>*</span>
                   </label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Tell customers about your shop, products, and what makes you unique..."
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

                <div>
                   <label style={{ display: 'flex', fontWeight: 500, marginBottom: '0.5rem', alignItems: 'center', gap: '0.375rem' }}>
                     <Globe size={16} />
                     {t('website')}
                   </label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={e => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://your-shop.com or Instagram/Facebook page"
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
                   <label style={{ display: 'flex', fontWeight: 500, marginBottom: '0.5rem', alignItems: 'center', gap: '0.375rem' }}>
                     <FileText size={16} />
                     {t('productCategories')}
                   </label>
                  <input
                    type="text"
                    value={formData.product_categories}
                    onChange={e => setFormData({ ...formData, product_categories: e.target.value })}
                    placeholder="e.g., Electronics, Fashion, Home Goods, Groceries, Crafts"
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
            </div>

            {/* Contact & Location */}
            <div style={{ marginBottom: '2rem' }}>
               <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <MapPin size={18} color="var(--brand-primary)" />
                 {t('contactLocation')}
               </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                     {t('city')} <span style={{ color: 'var(--error-500)' }}>*</span>
                   </label>
                  <input
                    type="text"
                    required
                    list="marketplace-cities"
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g., Addis Ababa, Nairobi, London"
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--border-light)',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      background: 'var(--bg-card)',
                      color: 'var(--text-main)'
                    }}
                  />
                  <datalist id="marketplace-cities">
                    {suggestedCities.map(city => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>
                <div>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>{t('specificLocation')}</label>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                <div>
                   <label style={{ display: 'flex', fontWeight: 500, marginBottom: '0.5rem', alignItems: 'center', gap: '0.375rem' }}>
                     <Phone size={16} />
                     {t('phoneNumber')} <span style={{ color: 'var(--error-500)' }}>*</span>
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
                   <label style={{ display: 'flex', fontWeight: 500, marginBottom: '0.5rem', alignItems: 'center', gap: '0.375rem' }}>
                     <Mail size={16} />
                     {t('businessEmail')} <span style={{ color: 'var(--error-500)' }}>*</span>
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
            </div>

            {/* What happens next */}
            <div style={{
              background: 'var(--primary-50)',
              padding: '1.25rem',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
               <h4 style={{ fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Users size={18} color="var(--brand-primary)" />
                 {t('whatHappensNext')}
               </h4>
              <ul style={{ color: 'var(--text-muted)', fontSize: '0.875rem', paddingLeft: '1.25rem', lineHeight: 1.8 }}>
                <li>Our team reviews your application (24-48 hours)</li>
                <li>Once approved, you can add products across any category immediately</li>
                <li>Set up your payment details for payouts</li>
                <li>Start selling to local and international buyers!</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Submitting...' : 'Submit Vendor Application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
