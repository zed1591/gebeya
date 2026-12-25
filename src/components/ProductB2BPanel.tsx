import { useState } from 'react'
import { Briefcase, FileText, X } from 'lucide-react'
import { getBulkPricingTiers, submitRfqRequest } from '../lib/b2b'
import { useCurrency } from '../lib/currency'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'

interface ProductB2BPanelProps {
  productId: string
  productName: string
  basePrice: number
  vendorId?: string | null
  currentQty: number
  onSelectQty: (qty: number) => void
  maxStock: number
}

export default function ProductB2BPanel({
  productId,
  productName,
  basePrice,
  vendorId,
  currentQty,
  onSelectQty,
  maxStock,
}: ProductB2BPanelProps) {
  const { formatPrice } = useCurrency()
  const { showToast } = useToast()
  const { user } = useAuth()
  const tiers = getBulkPricingTiers(basePrice)

  const [rfqOpen, setRfqOpen] = useState(false)
  const [buyerName, setBuyerName] = useState('')
  const [buyerContact, setBuyerContact] = useState(user?.email || '')
  const [rfqQty, setRfqQty] = useState(25)
  const [targetPrice, setTargetPrice] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await submitRfqRequest({
        productId,
        productName,
        vendorId,
        userId: user?.id,
        buyerName,
        buyerContact,
        quantity: rfqQty,
        targetUnitPrice: targetPrice ? Number(targetPrice) : null,
        notes,
      })
      if (!res.ok) {
        showToast('error', res.error || 'Could not submit quote request.')
        return
      }
      showToast(
        'success',
        res.savedRemotely
          ? 'Quote request sent to the seller!'
          : 'Quote request saved locally — apply the SQL migration in Supabase to sync live.'
      )
      setRfqOpen(false)
      setNotes('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="b2b-panel">
      <div className="b2b-panel__head">
        <span className="b2b-panel__title">
          <Briefcase size={15} />
          Wholesale & Bulk Pricing
        </span>
        <span className="b2b-panel__badge">B2B</span>
      </div>

      <div className="b2b-tiers">
        {tiers.map(tier => {
          const active = currentQty >= tier.minQty && (tier.maxQty === null || currentQty <= tier.maxQty)
          const selectable = tier.minQty <= Math.max(1, maxStock)
          return (
            <button
              key={tier.label}
              type="button"
              className={`b2b-tier ${active ? 'b2b-tier--active' : ''}`}
              disabled={!selectable}
              onClick={() => onSelectQty(Math.min(tier.minQty, maxStock))}
              title={selectable ? `Select ${tier.minQty} units` : 'Exceeds current stock'}
            >
              <span className="b2b-tier__price">{formatPrice(tier.unitPrice)}</span>
              <span className="b2b-tier__qty">{tier.label}</span>
              {tier.discountPct > 0 && (
                <span className="b2b-tier__save">-{tier.discountPct}%</span>
              )}
            </button>
          )
        })}
      </div>

      <button type="button" className="b2b-rfq-btn" onClick={() => setRfqOpen(true)}>
        <FileText size={14} />
        <span>Request Bulk Quote (RFQ)</span>
      </button>

      {rfqOpen && (
        <div className="compare-modal-backdrop" onClick={() => setRfqOpen(false)}>
          <div
            className="b2b-rfq-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Request bulk quote"
            onClick={e => e.stopPropagation()}
          >
            <div className="compare-modal__head">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Request Bulk Quote</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {productName}
                </p>
              </div>
              <button type="button" className="compare-modal__close" onClick={() => setRfqOpen(false)} aria-label="Close RFQ modal">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRfq} className="b2b-rfq-form">
              <label>
                <span>Your Name / Company *</span>
                <input required value={buyerName} onChange={e => setBuyerName(e.target.value)} placeholder="e.g. Acme Supplies Ltd." />
              </label>
              <label>
                <span>Email or Phone *</span>
                <input required value={buyerContact} onChange={e => setBuyerContact(e.target.value)} placeholder="buyer@company.com or +251..." />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <label>
                  <span>Quantity *</span>
                  <input required type="number" min={1} value={rfqQty} onChange={e => setRfqQty(Number(e.target.value) || 1)} />
                </label>
                <label>
                  <span>Target Unit Price (ETB)</span>
                  <input type="number" min={0} value={targetPrice} onChange={e => setTargetPrice(e.target.value)} placeholder="Optional" />
                </label>
              </div>
              <label>
                <span>Specs / Delivery Notes</span>
                <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Customization, packaging, destination city, preferred deadline..." />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setRfqOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Submit Quote Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
