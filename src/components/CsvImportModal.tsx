import { useState } from 'react'
import { Upload, Download, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { parseProductCsv, downloadCsvTemplate, type ParsedCsvProduct } from '../lib/csvCatalog'
import type { Category } from '../types/database'

interface CsvImportModalProps {
  vendorId: string
  categories: Category[]
  onClose: () => void
  onImported: () => void
}

export default function CsvImportModal({ vendorId, categories, onClose, onImported }: CsvImportModalProps) {
  const { showToast } = useToast()
  const [rows, setRows] = useState<ParsedCsvProduct[]>([])
  const [importing, setImporting] = useState(false)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const parsed = parseProductCsv(text)
    if (parsed.length === 0) {
      showToast('error', 'No product rows found. Check the CSV template format.')
      return
    }
    setRows(parsed)
  }

  const validRows = rows.filter(r => r.valid)

  const handleImport = async () => {
    if (validRows.length === 0) return
    setImporting(true)
    try {
      const payload = validRows.map(r => {
        const matchedCat = categories.find(
          c => c.name.toLowerCase() === r.category.toLowerCase() || c.name.toLowerCase().includes(r.category.toLowerCase())
        )
        return {
          vendor_id: vendorId,
          category_id: matchedCat?.id || categories[0]?.id || null,
          name: r.name,
          price: r.price,
          stock: r.stock,
          description: r.description || null,
          image_url: r.image_url || null,
        }
      })
      const { error } = await supabase.from('products').insert(payload)
      if (error) throw error
      showToast('success', `Imported ${validRows.length} product${validRows.length === 1 ? '' : 's'} successfully!`)
      onImported()
      onClose()
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Bulk import failed.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="compare-modal-backdrop" onClick={onClose}>
      <div className="compare-modal" role="dialog" aria-modal="true" aria-label="Bulk CSV product import" onClick={e => e.stopPropagation()} style={{ maxWidth: '720px' }}>
        <div className="compare-modal__head">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Upload size={18} /> Bulk CSV Product Import
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Upload hundreds of Electronics, Industrial, or Retail SKUs in one step.
            </p>
          </div>
          <button type="button" className="compare-modal__close" onClick={onClose} aria-label="Close import modal">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '1.25rem' }}>
          <button type="button" className="btn-secondary" onClick={downloadCsvTemplate} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Download size={15} /> Download CSV Template
          </button>
          <label className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
            <Upload size={15} /> Choose .csv File
            <input type="file" accept=".csv,text/csv" onChange={handleFile} style={{ display: 'none' }} />
          </label>
        </div>

        {rows.length > 0 && (
          <>
            <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
              Parsed <strong>{rows.length}</strong> rows — <span style={{ color: 'var(--success-600)', fontWeight: 600 }}>{validRows.length} valid</span>
              {rows.length - validRows.length > 0 && (
                <>, <span style={{ color: 'var(--error-600)', fontWeight: 600 }}>{rows.length - validRows.length} invalid</span></>
              )}
            </div>
            <div className="compare-table-wrap" style={{ maxHeight: '280px', overflowY: 'auto' }}>
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        {r.valid ? (
                          <CheckCircle2 size={16} color="var(--success-600)" />
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--error-600)', fontSize: '0.78rem' }}>
                            <AlertCircle size={14} /> {r.error}
                          </span>
                        )}
                      </td>
                      <td>{r.name || '—'}</td>
                      <td>{r.price > 0 ? r.price.toLocaleString() : '—'}</td>
                      <td>{r.stock}</td>
                      <td>{r.category || 'Default'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="btn-primary" disabled={validRows.length === 0 || importing} onClick={handleImport}>
                {importing ? 'Importing...' : `Import ${validRows.length} Products`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
