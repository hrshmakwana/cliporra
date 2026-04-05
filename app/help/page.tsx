'use client'
// app/help/page.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

const ISSUE_TYPES = [
  'Wrong file delivered',
  'Quality doesn\'t match preview',
  'Creator not responding',
  'Payment issue',
  'Other',
]

export default function GetHelpPage() {
  const supabase = createClient()
  const router = useRouter()
  const [selectedIssue, setSelectedIssue] = useState('Wrong file delivered')
  const [description, setDescription] = useState('')
  const [orderId, setOrderId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    if (!orderId.trim()) { toast.error('Please enter your order ID'); return }
    if (!description.trim()) { toast.error('Please describe the issue'); return }

    setSubmitting(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    // Find purchase by order ID fragment
    const { data: purchase } = await supabase
      .from('purchases')
      .select('id')
      .eq('buyer_id', user.id)
      .eq('payment_status', 'paid')
      .ilike('id', `%${orderId.replace('CLQ-', '')}%`)
      .maybeSingle()

    if (!purchase) {
      toast.error('Order not found. Check your order ID and try again.')
      setSubmitting(false)
      return
    }

    const { error } = await supabase.from('disputes').insert({
      purchase_id: purchase.id,
      raised_by: user.id,
      issue_type: selectedIssue,
      description,
    })

    if (error) { toast.error('Failed to submit. Try again.'); setSubmitting(false); return }

    toast.success('Dispute submitted! We\'ll respond within 48 hours.')
    router.push('/purchases')
  }

  return (
    <div className="app-shell flex flex-col overflow-y-auto" style={{ paddingBottom: 100 }}>
      {/* Header */}
      <div className="glass-heavy px-4 py-4 flex items-start gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <button onClick={() => router.back()} className="mt-0.5">
          <span className="material-symbols-outlined text-2xl" style={{ color: 'var(--a1)' }}>arrow_back</span>
        </button>
        <div>
          <h1 className="text-xl font-bold">Get help</h1>
          <p className="text-xs text-[var(--t2)] mt-0.5">We'll resolve this within 48 hours.</p>
        </div>
      </div>

      <div className="px-4 pt-5 flex flex-col gap-6">
        {/* Order lookup */}
        <div>
          <div className="input-glass flex items-center gap-2.5 h-12">
            <span className="material-symbols-outlined text-xl text-[var(--t3)]">search</span>
            <input
              type="text"
              placeholder="Enter order ID (e.g. CLQ-20847)"
              className="flex-1 bg-transparent border-none outline-none text-sm"
              style={{ fontFamily: 'inherit', color: 'var(--t1)' }}
              value={orderId}
              onChange={e => setOrderId(e.target.value)}
            />
          </div>
        </div>

        {/* Issue type */}
        <div>
          <h3 className="text-base font-bold mb-3">What went wrong?</h3>
          <div className="flex flex-wrap gap-2">
            {ISSUE_TYPES.map(issue => (
              <button
                key={issue}
                onClick={() => setSelectedIssue(issue)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${selectedIssue === issue ? 'chip-active' : 'chip-inactive'}`}>
                {issue}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <textarea
          className="glass rounded-[18px] px-4 py-3.5 text-sm resize-none outline-none"
          style={{ border: '1px solid rgba(255,255,255,.38)', fontFamily: 'inherit', color: 'var(--t1)', background: 'rgba(255,255,255,.28)', minHeight: 100 }}
          placeholder="Describe the issue in detail…"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
        />

        {/* Screenshot upload */}
        <div className="border-2 border-dashed rounded-[18px] py-8 flex flex-col items-center gap-2 cursor-pointer"
          style={{ borderColor: 'rgba(0,0,0,.10)' }}>
          <span className="material-symbols-outlined text-4xl text-[var(--t3)]">add_a_photo</span>
          <span className="text-sm text-[var(--t2)]">Add screenshot (optional)</span>
        </div>

        {/* Trust note */}
        <div className="glass rounded-[18px] p-4 flex gap-3 items-start"
          style={{ background: 'rgba(0,196,140,.05)', border: '1px solid rgba(0,196,140,.2)' }}>
          <span className="material-symbols-outlined flex-shrink-0" style={{ color: 'var(--green)', fontVariationSettings: "'FILL' 1" }}>shield</span>
          <p className="text-xs text-emerald-800 leading-relaxed">
            Funds are held safely in escrow until the dispute is resolved. No money leaves until you confirm.
          </p>
        </div>

        {/* Submit */}
        <button onClick={handleSubmit} disabled={submitting} className="btn-primary h-14 text-base">
          {submitting ? 'Submitting…' : 'Submit dispute'}
        </button>

        <div className="text-center pb-4">
          <span className="text-xs text-[var(--t2)] cursor-pointer">Contact support by email ✉</span>
        </div>
      </div>
    </div>
  )
}
