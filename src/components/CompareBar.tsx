import { Link } from 'react-router-dom'
import { Scale, X, ShoppingCart } from 'lucide-react'
import { useCompare } from '../lib/compare'
import { useCurrency } from '../lib/currency'
import { useCart } from '../hooks/useCart'
import { useToast } from '../hooks/useToast'
import { resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import ImageWithFallback from './ImageWithFallback'

export default function CompareBar() {
  const { items, modalOpen, setModalOpen, removeItem, clearAll } = useCompare()
  const { formatPrice } = useCurrency()
  const { addToCart } = useCart()
  const { showToast } = useToast()

  if (items.length === 0) return null

  const handleAdd = async (id: string, name: string) => {
    const ok = await addToCart(id, 1)
    showToast(ok ? 'success' : 'error', ok ? `${name} added to cart` : 'Could not add item to cart.')
  }

  return (
    <>
      <div className="compare-bar" role="region" aria-label="Product comparison bar">
        <div className="compare-bar__items">
          <span className="compare-bar__label">
            <Scale size={16} />
            <span>Compare ({items.length}/4)</span>
          </span>
          <div className="compare-bar__thumbs">
            {items.map(item => (
              <div key={item.id} className="compare-bar__thumb" title={item.name}>
                <ImageWithFallback
                  src={resolveMarketplaceImageUrl(item.image_url, `${item.categoryName || ''} ${item.name}`)}
                  alt={item.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <button
                  type="button"
                  className="compare-bar__thumb-rm"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.name} from compare`}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="compare-bar__actions">
          <button type="button" className="compare-bar__clear" onClick={clearAll}>
            Clear
          </button>
          <button
            type="button"
            className="compare-bar__btn"
            onClick={() => setModalOpen(true)}
            disabled={items.length < 2}
          >
            Compare now
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="compare-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="compare-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Compare products side by side"
            onClick={e => e.stopPropagation()}
          >
            <div className="compare-modal__head">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Scale size={20} /> Side-by-Side Comparison
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Comparing {items.length} products across price, availability, and seller ratings.
                </p>
              </div>
              <button type="button" className="compare-modal__close" onClick={() => setModalOpen(false)} aria-label="Close comparison">
                <X size={20} />
              </button>
            </div>

            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th className="compare-table__label">Feature</th>
                    {items.map(item => (
                      <th key={item.id}>
                        <div className="compare-col-head">
                          <button type="button" className="compare-col-rm" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}>
                            <X size={14} />
                          </button>
                          <Link to={`/product/${item.id}`} onClick={() => setModalOpen(false)}>
                            <ImageWithFallback
                              src={resolveMarketplaceImageUrl(item.image_url, `${item.categoryName || ''} ${item.name}`)}
                              alt={item.name}
                              className="compare-col-img"
                            />
                            <div className="compare-col-title">{item.name}</div>
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="compare-table__label">Price</td>
                    {items.map(item => (
                      <td key={item.id} style={{ fontWeight: 700, fontSize: '1rem' }}>
                        {formatPrice(item.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Discount</td>
                    {items.map(item => {
                      const pct = item.compare_at_price && item.compare_at_price > item.price
                        ? Math.round((1 - item.price / item.compare_at_price) * 100)
                        : 0
                      return <td key={item.id}>{pct > 0 ? `${pct}% off` : '—'}</td>
                    })}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Category</td>
                    {items.map(item => <td key={item.id}>{item.categoryName || 'General'}</td>)}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Seller</td>
                    {items.map(item => <td key={item.id}>{item.vendorName || 'MudayHub Verified'}</td>)}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Rating</td>
                    {items.map(item => (
                      <td key={item.id}>
                        {item.ratingCount ? `${(item.ratingAvg || 0).toFixed(1)} / 5 (${item.ratingCount})` : 'No ratings yet'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Availability</td>
                    {items.map(item => (
                      <td key={item.id} style={{ color: item.stock > 0 ? 'var(--success-600)' : 'var(--error-600)', fontWeight: 600 }}>
                        {item.stock > 0 ? `In stock (${item.stock})` : 'Out of stock'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="compare-table__label">Action</td>
                    {items.map(item => (
                      <td key={item.id}>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={item.stock <= 0}
                          onClick={() => handleAdd(item.id, item.name)}
                          style={{ width: '100%', padding: '0.5rem 0.75rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', borderRadius: '999px' }}
                        >
                          <ShoppingCart size={14} /> Add
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
