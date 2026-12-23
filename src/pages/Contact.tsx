import { useState } from 'react'
import { Mail, Phone, MapPin, Clock, Send, MessageCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import SEO from '../components/SEO'

export default function Contact() {
  const { showToast } = useToast()
  const { t } = useLanguage()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { error } = await supabase.from('contacts').insert({
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message
      })

      if (error) throw error

      setSubmitted(true)
      showToast('success', t('messageSentSuccess'))
      setFormData({ name: '', email: '', subject: '', message: '' })
      setTimeout(() => {
        setSubmitted(false)
      }, 5000)
    } catch (err) {
      showToast('error', t('failedSendMessage'))
    } finally {
      setSaving(false)
    }
  }

  const contactPhone = import.meta.env.VITE_PUBLIC_CONTACT_PHONE?.trim() || ''
  const contactEmail = import.meta.env.VITE_PUBLIC_CONTACT_EMAIL?.trim() || 'support@mudayhub.com'
  const contactAddress = import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS?.trim() || ''
  const telegramLink = import.meta.env.VITE_TELEGRAM_LINK?.trim() || 'https://t.me/mudayhub'

  const contactInfo = [
    {
      icon: MessageCircle,
      label: t('telegramSupport'),
      value: telegramLink.replace('https://t.me/', '@'),
      subtext: t('chatDirectlyTelegram'),
      link: telegramLink
    },
    ...(contactPhone ? [{ icon: Phone, label: t('phone'), value: contactPhone, subtext: t('monSat') }] : []),
    { icon: Mail, label: t('email'), value: contactEmail, subtext: t('twentyFourSupport') },
    { icon: MapPin, label: t('location'), value: contactAddress || 'Online & Worldwide', subtext: 'Local & Global Marketplace Support' },
    { icon: Clock, label: t('workingHours'), value: 'Mon-Sat: 8AM-8PM', subtext: 'Sunday: 10AM-6PM' }
  ]

  return (
    <div style={{ padding: '3rem 0 4rem', background: 'var(--bg-main)', minHeight: 'calc(100vh - 64px)' }}>
      <SEO
        title="Contact & Customer Support | MudayHub | ሙዳይ ሀብ"
        description="Contact MudayHub customer support. Ask about orders, products, seller onboarding, local or international shipping, payment status, and returns."
        canonical="/contact"
      />
      <div className="container">
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.5rem', textAlign: 'center', color: 'var(--text-primary)' }}>
          {t('contactUs')}
        </h1>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '3rem', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto 3rem' }}>
          {t('contactDesc')}
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          maxWidth: '1050px',
          margin: '0 auto'
        }}>
          {/* Contact Form */}
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '2rem',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.625rem', color: 'var(--text-main)' }}>
              <div style={{ background: 'var(--brand-primary-50)', color: 'var(--brand-primary)', padding: '6px', borderRadius: '8px', display: 'flex' }}>
                <MessageCircle size={20} />
              </div>
              {t('sendUsMessage')}
            </h2>

            {submitted ? (
              <div style={{
                textAlign: 'center',
                padding: '2.5rem 1.5rem',
                background: 'var(--brand-primary-50)',
                borderRadius: '12px',
                border: '1px solid var(--brand-primary-100, #d1fae5)'
              }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  background: 'var(--brand-primary)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem'
                }}>
                  <Send size={24} color="white" />
                </div>
                <h3 style={{ color: 'var(--brand-primary)', fontWeight: 700, marginBottom: '0.5rem' }}>{t('messageSent')}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>{t('wellGetBack')}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1.15rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {t('yourName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid var(--border-light, var(--gray-300))',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      background: 'var(--surface-primary, white)',
                      color: 'var(--text-primary)'
                    }}
                    placeholder={t('enterYourName')}
                  />
                </div>

                <div style={{ marginBottom: '1.15rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {t('emailAddress')}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid var(--border-light, var(--gray-300))',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      background: 'var(--surface-primary, white)',
                      color: 'var(--text-primary)'
                    }}
                    placeholder="you@example.com"
                  />
                </div>

                <div style={{ marginBottom: '1.15rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {t('subjectLabel')}
                  </label>
                  <select
                    value={formData.subject}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid var(--border-light, var(--gray-300))',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      background: 'var(--surface-primary, white)',
                      color: 'var(--text-primary)'
                    }}
                  >
                    <option value="">{t('selectSubject')}</option>
                    <option value="order">{t('orderInquiry')}</option>
                    <option value="product">{t('productQuestion')}</option>
                    <option value="delivery">{t('deliveryIssue')}</option>
                    <option value="return">{t('returnExchange')}</option>
                    <option value="feedback">{t('feedback')}</option>
                    <option value="other">{t('other')}</option>
                  </select>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {t('messageLabel')}
                  </label>
                  <textarea
                    required
                    value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid var(--border-light, var(--gray-300))',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      minHeight: '130px',
                      resize: 'vertical',
                      background: 'var(--surface-primary, white)',
                      color: 'var(--text-primary)'
                    }}
                    placeholder={t('howCanWeHelp')}
                  />
                </div>

                {/* Prominent Send Message Button */}
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1.5rem',
                    background: saving ? 'var(--gray-400)' : 'var(--brand-primary)',
                    color: '#ffffff',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                    boxShadow: '0 4px 14px rgba(223, 138, 51, 0.28)',
                    border: 'none',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {saving ? t('sending') : <><Send size={18} color="white" /> {t('sendMessage')}</>}
                </button>
              </form>
            )}
          </div>

          {/* Contact Info Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {contactInfo.map((info, idx) => (
              <div key={idx} style={{
                background: 'var(--bg-card)',
                borderRadius: '12px',
                padding: '1.25rem 1.5rem',
                border: '1px solid var(--border-light)',
                boxShadow: 'var(--shadow-xs)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '1rem'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  background: 'var(--brand-primary-50)',
                  color: 'var(--brand-primary)',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <info.icon size={22} color="var(--brand-primary)" />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.8125rem', marginBottom: '0.2rem' }}>
                    {info.label}
                  </p>
                  <p style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem', fontSize: '0.95rem' }}>
                    {info.link ? (
                      <a href={info.link} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand-primary)', textDecoration: 'none' }}>
                        {info.value} ↗
                      </a>
                    ) : info.value}
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', margin: 0 }}>
                    {info.subtext}
                  </p>
                </div>
              </div>
            ))}

            {/* Community Support Card */}
            <div style={{
              background: 'linear-gradient(135deg, var(--brand-terracotta), var(--brand-primary))',
              borderRadius: '12px',
              padding: '1.5rem',
              color: 'white',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(189, 93, 56, 0.25)'
            }}>
              <h3 style={{ fontWeight: 700, marginBottom: '0.5rem', fontSize: '1.1rem', color: 'white' }}>
                {t('telegramCommunityTitle')}
              </h3>
              <p style={{ opacity: 0.94, fontSize: '0.875rem', marginBottom: '1rem', color: '#f8fafc', lineHeight: 1.45 }}>
                {t('telegramCommunityDesc')}
              </p>
              <a
                href={import.meta.env.VITE_TELEGRAM_LINK?.trim() || 'https://t.me/mudayhub'}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: '#ffffff',
                  color: '#9a3412',
                  padding: '0.6rem 1.25rem',
                  borderRadius: '100px',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)'
                }}
              >
                <MessageCircle size={16} />
                <span>{t('joinMudayHubTelegram')}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
