import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Tag } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { listActiveBundles, getBundleProducts, bundleTotal, type Bundle } from '../lib/bundles'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'

export default function Bundles() {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [productsByBundle, setProductsByBundle] = useState<Record<string, any[]>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const data = await listActiveBundles()
      setBundles(data)
      const entries = await Promise.all(
        data.map(async b => [b.id, await getBundleProducts(b.product_ids)] as const)
      )
      setProductsByBundle(Object.fromEntries(entries))
      setLoading(false)
    }
    load()
  }, [])

  const addBundleToCart = async (b: Bundle, products: any[]) => {
    for (const p of products) {
      await addToCart(p.id, 1)
    }
    showToast('success', t('bundleAddedToCart', { name: b.name }))
  }

  if (loading) {
    return <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}><div className="skeleton" style={{ height: '200px' }} /></div>
  }

  return (
    <div className="page-shell">
      <SEO
        title="Curated Gift Bundles & Product Sets | MudayHub | ሙዳይ ሀብ"
        description="Save more with curated product bundles and value sets across everyday goods, home essentials, coffee, and crafts on MudayHub."
        canonical="/bundles"
      />
      <div className="container" style={{ paddingBlock: '3rem' }}>
         <h1 style={{ fontSize: 'clamp(1.9rem, 3vw, 2.5rem)', fontWeight: 500, letterSpacing: '-0.03em', marginBottom: '0.5rem', color: 'var(--text-main)' }}>{t('bundleDeals')}</h1>
         <p style={{ color: 'var(--text-muted)', marginBottom: '2.25rem', maxWidth: '560px' }}>{t('saveMoreTogether')}</p>

        {bundles.length === 0 ? (
           <div className="empty-state">
             <h2>{t('noBundlesAvailable')}</h2>
             <Link to="/products" className="btn-primary">{t('browseProductsBtn')}</Link>
           </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {bundles.map(b => {
              const products = productsByBundle[b.id] || []
              const { subtotal, total, savings } = bundleTotal(b, products)
              return (
                <div key={b.id} className="bundle-card">
                  <div className="bundle-card__preview">
                    {products.slice(0, 4).map(p => (
                      <div key={p.id} style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', background: 'var(--surface-tertiary)' }}>
                        <ImageWithFallback src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    ))}
                  </div>
                  <div className="bundle-card__body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <Tag size={16} color="var(--brand-primary)" />
                      <h3 style={{ fontWeight: 700, fontSize: '1.125rem', color: 'var(--text-main)', margin: 0 }}>{b.name}</h3>
                    </div>
                    {b.description && <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem', lineHeight: 1.5 }}>{b.description}</p>}
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{formatPrice(subtotal)}</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>{formatPrice(total)}</div>
                       {savings > 0 && <div style={{ fontSize: '0.8125rem', color: 'var(--brand-primary-700)', fontWeight: 700 }}>{t('youSave', { amount: formatPrice(savings) })}</div>}
                    </div>
                    <button
                      className="ns-pill-btn ns-pill-btn--dark"
                      style={{ marginTop: 'auto', width: '100%', border: 'none', cursor: 'pointer', padding: '0.8rem 1.25rem' }}
                      onClick={() => addBundleToCart(b, products)}
                    >
                       <Plus size={16} /> {t('addToCart')}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
