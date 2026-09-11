import { useState } from 'react'
import { Mail, Phone, MapPin, Clock, Send, MessageCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'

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

  const contactInfo = [
    { icon: Phone, label: t('phone'), value: '+251 11 234 5678', subtext: t('monSat') },
    { icon: Mail, label: t('email'), value: 'support@gebeya.et', subtext: t('twentyFourSupport') },
    { icon: MapPin, label: t('location'), value: 'Bole Road, Addis Ababa', subtext: 'Ethiopia' },
    { icon: Clock, label: t('workingHours'), value: 'Mon-Sat: 8AM-8PM', subtext: 'Sunday: 10AM-6PM' }
  ]

  return (
    <div style={{ padding: '2rem 0', background: 'var(--gray-50)', minHeight: 'calc(100vh - 64px)' }}>
      <div className="container">
         <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem', textAlign: 'center' }}>
           {t('contactUs')}
         </h1>
         <p style={{ color: 'var(--gray-500)', textAlign: 'center', marginBottom: '3rem' }}>
           {t('contactDesc')}
         </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '2rem',
          maxWidth: '1000px',
          margin: '0 auto'
        }}>
          {/* Contact Form */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '2rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
          }}>
             <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               <MessageCircle size={24} color="var(--primary-600)" />
               {t('sendUsMessage')}
             </h2>

            {submitted ? (
              <div style={{
                textAlign: 'center',
                padding: '2rem',
                background: 'var(--success-500)10',
                borderRadius: '12px'
              }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  background: 'var(--success-500)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem'
                }}>
                  <Send size={24} color="white" />
                </div>
                 <h3 style={{ color: 'var(--success-600)', marginBottom: '0.5rem' }}>{t('messageSent')}</h3>
                 <p style={{ color: 'var(--gray-600)' }}>{t('wellGetBack')}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                 <div style={{ marginBottom: '1rem' }}>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--gray-700)' }}>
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
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                     placeholder={t('enterYourName')}
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--gray-700)' }}>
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
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                    placeholder="you@example.com"
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--gray-700)' }}>
                     {t('subjectLabel')}
                   </label>
                   <select
                     value={formData.subject}
                     onChange={e => setFormData({ ...formData, subject: e.target.value })}
                     required
                     style={{
                       width: '100%',
                       padding: '0.75rem 1rem',
                       border: '1px solid var(--gray-200)',
                       borderRadius: '8px',
                       fontSize: '1rem',
                       background: 'white'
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
                   <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--gray-700)' }}>
                     {t('messageLabel')}
                   </label>
                   <textarea
                     required
                     value={formData.message}
                     onChange={e => setFormData({ ...formData, message: e.target.value })}
                     style={{
                       width: '100%',
                       padding: '0.75rem 1rem',
                       border: '1px solid var(--gray-200)',
                       borderRadius: '8px',
                       fontSize: '1rem',
                       minHeight: '120px',
                       resize: 'vertical'
                     }}
                     placeholder={t('howCanWeHelp')}
                   />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: saving ? 'var(--gray-400)' : 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1
                  }}
                >
                   {saving ? t('sending') : <><Send size={18} /> {t('sendMessage')}</>}
                </button>
              </form>
            )}
          </div>

          {/* Contact Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {contactInfo.map((info, idx) => (
              <div key={idx} style={{
                background: 'white',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '1rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'var(--primary-100)',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <info.icon size={24} color="var(--primary-600)" />
                </div>
                <div>
                  <p style={{ fontWeight: 500, color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                    {info.label}
                  </p>
                  <p style={{ fontWeight: 600, color: 'var(--gray-900)', marginBottom: '0.25rem' }}>
                    {info.value}
                  </p>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                    {info.subtext}
                  </p>
                </div>
              </div>
            ))}

            {/* FAQ Link */}
            <div style={{
              background: 'linear-gradient(135deg, var(--primary-600), var(--secondary-500))',
              borderRadius: '12px',
              padding: '1.5rem',
              color: 'white',
              textAlign: 'center'
            }}>
               <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{t('faq')}</h3>
               <p style={{ opacity: 0.9, fontSize: '0.9rem', marginBottom: '1rem' }}>
                 {t('faqDesc')}
               </p>
               <button style={{
                padding: '0.75rem 1.5rem',
                background: 'white',
                color: 'var(--primary-700)',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: 'pointer'
               }}>
                 {t('viewFaq')}
               </button>
            </div>
          </div>
        </div>

        {/* Map placeholder */}
        <div style={{
          marginTop: '3rem',
          background: 'white',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
             <div style={{
               height: '300px',
               background: 'var(--gray-200)',
               display: 'flex',
               alignItems: 'center',
               justifyContent: 'center',
               flexDirection: 'column',
               gap: '1rem'
             }}>
               <MapPin size={48} color="var(--primary-600)" />
               <div style={{ textAlign: 'center' }}>
                 <p style={{ fontWeight: 600, color: 'var(--gray-700)' }}>{t('gebeyaStoreLocation')}</p>
                 <p style={{ color: 'var(--gray-500)' }}>{t('boleRoad')}</p>
               </div>
             </div>
        </div>
      </div>
    </div>
  )
}
