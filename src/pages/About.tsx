import { Award, Users, Globe, Heart, ShoppingBag, Target } from 'lucide-react'

export default function About() {
  const stats = [
    { value: '10,000+', label: 'Happy Customers' },
    { value: '500+', label: 'Products' },
    { value: '50+', label: 'Artisan Partners' },
    { value: '10', label: 'Categories' }
  ]

  const values = [
    { icon: Heart, title: 'Authenticity', desc: 'Every product tells a story of Ethiopian heritage and craftsmanship.' },
    { icon: Users, title: 'Community', desc: 'Supporting local artisans and farmers across Ethiopia.' },
    { icon: Globe, title: 'Sustainability', desc: 'Eco-friendly practices and fair trade principles.' },
    { icon: Award, title: 'Quality', desc: 'Rigorous quality checks ensure only the best reaches you.' }
  ]

  const team = [
    { name: 'Abebe Bekele', role: 'Founder & CEO', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300' },
    { name: 'Sara Tesfaye', role: 'Head of Operations', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300' },
    { name: 'Dawit Haile', role: 'Head of Products', image: 'https://images.unsplash.com/photo-1472099625465-1234d1d0a0e4?w=300' },
    { name: 'Meron Alemayehu', role: 'Customer Success', image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300' }
  ]

  return (
    <div style={{ background: 'var(--gray-50)' }}>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, var(--primary-700), var(--primary-500))',
        padding: 'clamp(3rem, 8vw, 5rem) 0',
        color: 'white',
        textAlign: 'center'
      }}>
        <div className="container">
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 700, marginBottom: '1rem' }}>
            Our Story
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.9, maxWidth: '600px', margin: '0 auto' }}>
            Connecting Ethiopia's finest artisans and farmers with the world, one authentic product at a time.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section style={{ padding: '2rem 0', background: 'white' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '2rem',
            textAlign: 'center'
          }}>
            {stats.map((stat, idx) => (
              <div key={idx}>
                <p style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--primary-600)', marginBottom: '0.25rem' }}>
                  {stat.value}
                </p>
                <p style={{ color: 'var(--gray-500)' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section style={{ padding: 'clamp(3rem, 8vw, 5rem) 0' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '3rem',
            alignItems: 'center'
          }}>
            <div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>
                Our Mission
              </h2>
              <p style={{ color: 'var(--gray-600)', lineHeight: 1.8, marginBottom: '1rem' }}>
                Gebeya was born from a simple idea: Ethiopian artisans and farmers create some of the world's most beautiful and delicious products, but they often lack access to global markets.
              </p>
              <p style={{ color: 'var(--gray-600)', lineHeight: 1.8, marginBottom: '1rem' }}>
                We bridge that gap by providing a platform where authentic Ethiopian products - from world-renowned coffee to traditional clothing - can reach customers who appreciate quality and heritage.
              </p>
              <p style={{ color: 'var(--gray-600)', lineHeight: 1.8 }}>
                Every purchase on Gebeya directly supports local communities, preserves traditional craftsmanship, and shares Ethiopia's rich culture with the world.
              </p>
            </div>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary-100), var(--secondary-100))',
              borderRadius: '16px',
              padding: '2rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: 'white',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Target size={40} color="var(--primary-600)" />
              </div>
              <h3 style={{ textAlign: 'center', fontWeight: 600 }}>Our Vision</h3>
              <p style={{ textAlign: 'center', color: 'var(--gray-600)' }}>
                To be Africa's leading marketplace for authentic, ethically-sourced products, empowering artisans and delighting customers worldwide.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section style={{ padding: 'clamp(3rem, 8vw, 5rem) 0', background: 'white' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', textAlign: 'center' }}>
            Our Values
          </h2>
          <p style={{ color: 'var(--gray-500)', textAlign: 'center', marginBottom: '3rem' }}>
            The principles that guide everything we do
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '2rem'
          }}>
            {values.map((value, idx) => (
              <div key={idx} style={{
                textAlign: 'center',
                padding: '1.5rem'
              }}>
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
                  <value.icon size={28} color="var(--primary-600)" />
                </div>
                <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{value.title}</h3>
                <p style={{ color: 'var(--gray-600)', fontSize: '0.9rem' }}>{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section style={{ padding: 'clamp(3rem, 8vw, 5rem) 0' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', textAlign: 'center' }}>
            Meet Our Team
          </h2>
          <p style={{ color: 'var(--gray-500)', textAlign: 'center', marginBottom: '3rem' }}>
            Passionate about Ethiopian products and customer happiness
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '2rem',
            maxWidth: '900px',
            margin: '0 auto'
          }}>
            {team.map((member, idx) => (
              <div key={idx} style={{
                textAlign: 'center'
              }}>
                <div style={{
                  width: '120px',
                  height: '120px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  margin: '0 auto 1rem',
                  border: '3px solid var(--primary-200)'
                }}>
                  <img
                    src={member.image}
                    alt={member.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{member.name}</h3>
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: 'clamp(3rem, 8vw, 5rem) 0', background: 'var(--primary-700)', color: 'white' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>
            Join Our Journey
          </h2>
          <p style={{ opacity: 0.9, marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
            Discover authentic Ethiopian products and become part of our story.
          </p>
          <a href="/products">
            <button style={{
              padding: '1rem 2rem',
              background: 'white',
              color: 'var(--primary-700)',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '1rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <ShoppingBag size={20} />
              Explore Products
            </button>
          </a>
        </div>
      </section>
    </div>
  )
}
