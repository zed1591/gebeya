import { useState, useEffect } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { sanitizeText } from '../lib/utils'

interface ProductQuestion {
  id: string
  product_id: string
  author_name: string
  question: string
  answer?: string | null
  answered_by?: string | null
  created_at: string
}

export default function ProductQA({ productId }: { productId: string }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [questions, setQuestions] = useState<ProductQuestion[]>([])
  const [questionText, setQuestionText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('product_questions')
          .select('id, product_id, author_name, question, answer, answered_by, created_at')
          .eq('product_id', productId)
          .order('created_at', { ascending: false })
        if (!error && data && active) {
          setQuestions(data as ProductQuestion[])
          return
        }
      } catch {
        // Fallback to local questions below
      }
      try {
        const raw = localStorage.getItem(`mudayhub_qa_${productId}`)
        if (raw && active) setQuestions(JSON.parse(raw) as ProductQuestion[])
      } catch {}
    }
    load()
    return () => { active = false }
  }, [productId])

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = questionText.trim()
    if (clean.length < 5) {
      showToast('error', 'Please enter a clearer question (at least 5 characters).')
      return
    }
    setSubmitting(true)
    const authorName = user?.email?.split('@')[0] || 'Buyer'
    const optimistic: ProductQuestion = {
      id: `local-${Date.now()}`,
      product_id: productId,
      author_name: authorName,
      question: clean,
      created_at: new Date().toISOString(),
    }

    let savedRemotely = false
    if (user) {
      try {
        const { data, error } = await supabase
          .from('product_questions')
          .insert({
            product_id: productId,
            user_id: user.id,
            author_name: authorName,
            question: clean,
          })
          .select('id, product_id, author_name, question, answer, answered_by, created_at')
          .single()
        if (!error && data) {
          setQuestions(prev => [data as ProductQuestion, ...prev])
          savedRemotely = true
        }
      } catch {}
    }

    if (!savedRemotely) {
      const next = [optimistic, ...questions]
      setQuestions(next)
      try { localStorage.setItem(`mudayhub_qa_${productId}`, JSON.stringify(next.slice(0, 20))) } catch {}
    }

    setQuestionText('')
    setSubmitting(false)
    showToast(
      'success',
      savedRemotely
        ? 'Your question is now posted!'
        : user
        ? 'Question saved locally — run the Supabase migration to publish publicly.'
        : 'Question noted locally. Sign in to publish questions to the seller.'
    )
  }

  return (
    <section className="pdp-qa-section">
      <div className="pdp-qa-head">
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MessageSquare size={18} /> Questions & Answers
          </h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Ask about specs, compatibility, bulk availability, or shipping.
          </p>
        </div>
      </div>

      <form onSubmit={handleAsk} className="pdp-qa-form">
        <input
          type="text"
          value={questionText}
          onChange={e => setQuestionText(e.target.value)}
          placeholder="Have a question? Ask the seller or community..."
          maxLength={400}
          aria-label="Ask a product question"
        />
        <button type="submit" className="btn-primary" disabled={submitting}>
          <Send size={14} />
          <span>{submitting ? 'Posting...' : 'Ask'}</span>
        </button>
      </form>

      {questions.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '1rem' }}>
          No questions yet. Be the first to ask about this product.
        </p>
      ) : (
        <div className="pdp-qa-list">
          {questions.map(q => (
            <div key={q.id} className="pdp-qa-item">
              <div className="pdp-qa-q">
                <span className="pdp-qa-tag">Q</span>
                <div>
                  <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)' }}>{sanitizeText(q.question)}</p>
                  <small style={{ color: 'var(--text-muted)' }}>
                    {q.author_name} · {new Date(q.created_at).toLocaleDateString()}
                  </small>
                </div>
              </div>
              {q.answer ? (
                <div className="pdp-qa-a">
                  <span className="pdp-qa-tag pdp-qa-tag--a">A</span>
                  <div>
                    <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{sanitizeText(q.answer)}</p>
                    <small style={{ color: 'var(--text-muted)' }}>{q.answered_by || 'Seller'}</small>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '2rem', marginTop: '0.35rem' }}>
                  Awaiting seller response
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
