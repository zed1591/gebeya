import { Award, Users, Globe, Heart, ShoppingBag, Target } from 'lucide-react'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import StatCard from '../components/ui/StatCard'
import ValueCard from '../components/ui/ValueCard'
import SectionHeader from '../components/ui/SectionHeader'
import Button from '../components/ui/Button'
import SEO from '../components/SEO'

const fmt = (n: number) => n.toLocaleString('en-US')

export default function About() {
  const { t } = useLanguage()

  const values = [
    { icon: Heart, title: t('authenticity'), desc: t('authenticityDesc') },
    { icon: Users, title: t('community'), desc: t('communityDesc') },
    { icon: Globe, title: t('sustainability'), desc: t('sustainabilityDesc') },
    { icon: Award, title: t('quality'), desc: t('qualityDesc') },
  ]
  const [stats, setStats] = useState([
    { value: '0+', label: t('happyCustomers') },
    { value: '0+', label: t('productsLabel') },
    { value: '0+', label: t('artisanPartners') },
    { value: '0+', label: t('categoriesLabel') },
  ])

  useEffect(() => {
    const load = async () => {
      const [rpc, p, v, c] = await Promise.all([
        supabase.rpc('get_site_stats'),
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('vendor_public_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('categories').select('*', { count: 'exact', head: true }),
      ])
      let products = p.count || 0
      let vendors = v.count || 0
      let categories = c.count || 0
      let customers = 0
      if (rpc && !rpc.error && rpc.data) {
        const d = rpc.data as { products: number; vendors: number; customers: number }
        products = Number(d.products) || products
        vendors = Number(d.vendors) || vendors
        customers = Number(d.customers) || 0
      }
       setStats([
         { value: customers > 0 ? `${fmt(customers)}+` : 'Active', label: t('happyCustomers') },
         { value: `${fmt(products)}+`, label: t('productsLabel') },
         { value: vendors > 0 ? `${fmt(vendors)}+` : 'Open', label: t('artisanPartners') },
         { value: `${fmt(categories)}`, label: t('categoriesLabel') },
       ])
    }
    load()
  }, [])

  return (
    <div>
      <SEO
        title="About MudayHub — Multi-Category Digital Marketplace | ሙዳይ ሀብ"
        description="Learn about MudayHub, a modern marketplace connecting local and international sellers, creators, and merchants with buyers across every product category."
        canonical="/about"
      />
      {/* ── Hero ── */}
      <section className="about-hero">
        <div className="container">
         <h1>{t('ourStory')}</h1>
         <p>
           {t('ourStoryDesc')}
         </p>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
        <div className="container">
          <div className="stats-grid">
            {stats.map((stat, idx) => (
              <StatCard key={idx} value={stat.value} label={stat.label} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Mission ── */}
      <section className="section-block">
        <div className="container">
          <div className="about-mission-grid">
            {/* Text */}
            <div>
               <p className="eyebrow">{t('whyWeExist')}</p>
               <h2 className="section-title" style={{ textAlign: 'left' }}>{t('ourMission')}</h2>
               <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '1rem' }}>
                 {t('gebeyaBornFrom')}
               </p>
               <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '1rem' }}>
                 {t('weBridgeGap')}
               </p>
               <p style={{ color: 'var(--text-muted)', lineHeight: 1.8 }}>
                 {t('everyPurchase')}
               </p>
            </div>

            {/* Vision box */}
            <div className="about-vision-box">
              <div className="about-vision-icon">
                <Target size={40} color="var(--color-primary)" />
              </div>
               <h3 style={{ fontWeight: 700, fontSize: '1.25rem' }}>{t('ourVision')}</h3>
               <p style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
                 {t('africasLeadingMarketplace')}
               </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
        <div className="container">
           <SectionHeader
             eyebrow={t('whatDrivesUs')}
             title={t('ourValues')}
             subtitle={t('principlesGuideUs')}
           />
          <div className="value-grid">
            {values.map((value, idx) => (
              <ValueCard key={idx} icon={value.icon} title={value.title} desc={value.desc} />
            ))}
          </div>
        </div>
      </section>


      {/* ── CTA ── */}
      <section className="about-cta">
        <div className="container">
           <h2>{t('joinOurJourney')}</h2>
           <p>{t('discoverEthiopian')}</p>
           <Button href="/products" variant="primary" size="lg" icon={ShoppingBag}
             style={{ background: '#FAF7F2', color: '#171411', borderRadius: '999px' }}>
             {t('exploreProducts')}
           </Button>
        </div>
      </section>
    </div>
  )
}
