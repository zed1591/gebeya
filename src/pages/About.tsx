import { Award, Users, Globe, Heart, ShoppingBag, Target } from 'lucide-react'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import StatCard from '../components/ui/StatCard'
import ValueCard from '../components/ui/ValueCard'
import TeamCard from '../components/ui/TeamCard'
import SectionHeader from '../components/ui/SectionHeader'
import Button from '../components/ui/Button'

const fmt = (n: number) => n.toLocaleString('en-US')

const values = [
  { icon: Heart, title: 'Authenticity', desc: 'Every product tells a story of Ethiopian heritage and craftsmanship.' },
  { icon: Users, title: 'Community', desc: 'Supporting local artisans and farmers across Ethiopia.' },
  { icon: Globe, title: 'Sustainability', desc: 'Eco-friendly practices and fair trade principles.' },
  { icon: Award, title: 'Quality', desc: 'Rigorous quality checks ensure only the best reaches you.' },
]

const team = [
  { name: 'Abebe Bekele', role: 'Founder & CEO', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300' },
  { name: 'Sara Tesfaye', role: 'Head of Operations', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300' },
  { name: 'Dawit Haile', role: 'Head of Products', image: 'https://images.unsplash.com/photo-1472099625465-1234d1d0a0e4?w=300' },
  { name: 'Meron Alemayehu', role: 'Customer Success', image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300' },
]

export default function About() {
  const { t } = useLanguage()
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
        supabase.from('vendors').select('*', { count: 'exact', head: true }).eq('is_approved', true),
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
         { value: `${fmt(customers)}+`, label: t('happyCustomers') },
         { value: `${fmt(products)}+`, label: t('productsLabel') },
         { value: `${fmt(vendors)}+`, label: t('artisanPartners') },
         { value: `${fmt(categories)}+`, label: t('categoriesLabel') },
       ])
    }
    load()
  }, [])

  return (
    <div>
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
      <section className="section-block" style={{ background: 'white' }}>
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
      <section className="section-block" style={{ background: 'white' }}>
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

      {/* ── Team ── */}
      <section className="section-block">
        <div className="container">
           <SectionHeader
             eyebrow={t('peopleBehindGebeya')}
             title={t('meetOurTeam')}
             subtitle={t('passionateAbout')}
           />
          <div className="team-grid">
            {team.map((member, idx) => (
              <TeamCard key={idx} name={member.name} role={member.role} image={member.image} />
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
             style={{ background: 'white', color: 'var(--primary-700)' }}>
             {t('exploreProducts')}
           </Button>
        </div>
      </section>
    </div>
  )
}
