'use client'
// app/admin/AdminClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { Video } from '@/lib/supabase/types'
import { formatRupees } from '@/lib/supabase/types'

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠',
}

const CHECKLIST_ITEMS = [
  'Resolution 1080p or above',
  'Audio clean — no background noise',
  'No third-party watermarks',
  'Product clearly visible',
  'Creator confirmed ownership',
]

export default function AdminClient({ queue: initial }: { queue: any[] }) {
  const supabase = createClient()
  const router = useRouter()
  const [queue, setQueue] = useState(initial)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [checks, setChecks] = useState<Record<number, boolean>>({ 0: true, 1: true, 4: true })
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectInput, setShowRejectInput] = useState(false)
  const [processing, setProcessing] = useState(false)

  const current = queue[selectedIdx]

  async function approve() {
    if (!current) return
    setProcessing(true)
    const { error } = await supabase
      .from('videos')
      .update({ status: 'live' })
      .eq('id', current.id)

    if (error) { toast.error('Failed to approve'); setProcessing(false); return }

    // Notify creator
    await supabase.from('notifications').insert({
      user_id: current.creator_id,
      type: 'approved',
      title: 'Video approved! 🎉',
      body: `"${current.title}" is now live on Cliporra.`,
      data: { video_id: current.id },
    })

    toast.success('Approved and live!')
    const newQueue = queue.filter(v => v.id !== current.id)
    setQueue(newQueue)
    setSelectedIdx(Math.min(selectedIdx, newQueue.length - 1))
    setProcessing(false)
  }

  async function reject() {
    if (!current || !rejectionReason.trim()) {
      toast.error('Please enter a rejection reason')
      return
    }
    setProcessing(true)
    const { error } = await supabase
      .from('videos')
      .update({ status: 'rejected', rejection_reason: rejectionReason })
      .eq('id', current.id)

    if (error) { toast.error('Failed to reject'); setProcessing(false); return }

    await supabase.from('notifications').insert({
      user_id: current.creator_id,
      type: 'rejected',
      title: 'Video needs changes',
      body: `"${current.title}" was rejected: ${rejectionReason}`,
      data: { video_id: current.id },
    })

    toast('Rejected and creator notified')
    const newQueue = queue.filter(v => v.id !== current.id)
    setQueue(newQueue)
    setSelectedIdx(Math.min(selectedIdx, newQueue.length - 1))
    setRejectionReason('')
    setShowRejectInput(false)
    setProcessing(false)
  }

  function toggleCheck(i: number) {
    setChecks(prev => ({ ...prev, [i]: !prev[i] }))
  }

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <div className="glass-heavy px-4 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold">Review queue</h1>
          <span className="badge-amber">{queue.length} pending</span>
        </div>
        <button onClick={() => router.push('/home')}>
          <span className="material-symbols-outlined text-xl text-[var(--t2)]">close</span>
        </button>
      </div>

      <div className="scroller pb-safe">
        {queue.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-center px-8">
            <div className="text-5xl">✅</div>
            <h3 className="text-lg font-bold">Queue is empty!</h3>
            <p className="text-sm text-[var(--t2)]">All videos have been reviewed.</p>
          </div>
        ) : (
          <div className="px-4 pt-4 flex flex-col gap-5 pb-6">
            {/* Queue list */}
            <div className="flex flex-col gap-2.5">
              {queue.map((v, i) => {
                const creator = v.profiles
                return (
                  <div
                    key={v.id}
                    onClick={() => { setSelectedIdx(i); setChecks({ 0: true, 1: true, 4: true }) }}
                    className="glass-heavy rounded-[18px] p-3 flex items-center gap-3 cursor-pointer transition-all"
                    style={i === selectedIdx ? { borderLeft: '4px solid var(--a1)' } : { opacity: 0.75 }}>
                    <div className={`th-${v.niche} w-12 h-12 rounded-[10px] flex items-center justify-center text-xl flex-shrink-0`}>
                      {NICHE_EMOJI[v.niche] ?? '🎬'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold truncate">{creator?.display_name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="glass rounded-full px-2 py-0.5 text-[10px] text-[var(--t2)]">{v.niche}</span>
                      </div>
                      <div className="text-[11px] text-[var(--t3)] mt-0.5">
                        {new Date(v.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <span className="badge-amber">Pending</span>
                  </div>
                )
              })}
            </div>

            {/* Currently reviewing */}
            {current && (
              <>
                <div className="text-sm font-bold text-[var(--t3)] uppercase tracking-wide">Currently reviewing</div>

                {/* Video preview */}
                <div className={`th-${current.niche} rounded-[20px] relative overflow-hidden flex items-center justify-center`}
                  style={{ height: 220 }}>
                  {current.video_key ? (
                    <video className="w-full h-full object-cover" controls preload="metadata"
                      src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/videos-preview/${current.video_key}`}/>
                  ) : (
                    <>
                      <div className="text-6xl opacity-30">{NICHE_EMOJI[current.niche] ?? '🎬'}</div>
                      <div className="watermark"><span>Cliporra Preview</span></div>
                      <div className="glass absolute w-14 h-14 rounded-full flex items-center justify-center cursor-pointer">
                        <span className="material-symbols-outlined text-white text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Video info */}
                <div>
                  <h2 className="text-base font-bold">{current.title}</h2>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="glass rounded-full px-3 py-1 text-xs text-[var(--t2)]">
                      {current.profiles?.display_name}
                    </span>
                    <span className="glass rounded-full px-3 py-1 text-xs text-[var(--t2)]">{current.niche}</span>
                    {current.content_type && (
                      <span className="glass rounded-full px-3 py-1 text-xs text-[var(--t2)]">{current.content_type}</span>
                    )}
                    <span className="badge-green">{current.resolution}</span>
                  </div>
                  <div className="flex gap-4 mt-3 text-xs text-[var(--t2)]">
                    <span>Personal: {formatRupees(current.price_personal)}</span>
                    <span>Commercial: {formatRupees(current.price_commercial)}</span>
                    <span>Ads: {formatRupees(current.price_paid_ads)}</span>
                  </div>
                </div>

                {/* Checklist */}
                <div className="glass-heavy rounded-[20px] p-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--t3)] mb-4">Quality checklist</p>
                  <div className="flex flex-col gap-4">
                    {CHECKLIST_ITEMS.map((item, i) => (
                      <label key={i} className="flex items-center justify-between cursor-pointer">
                        <span className="text-sm font-medium">{item}</span>
                        <input
                          type="checkbox"
                          checked={!!checks[i]}
                          onChange={() => toggleCheck(i)}
                          className="w-5 h-5 rounded cursor-pointer"
                          style={{ accentColor: 'var(--green)' }}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Reject reason input */}
                {showRejectInput && (
                  <div className="flex flex-col gap-2">
                    <textarea
                      className="glass rounded-[16px] px-4 py-3 text-sm resize-none outline-none"
                      style={{ border: '1px solid rgba(255,107,74,.3)', fontFamily: 'inherit', color: 'var(--t1)', background: 'rgba(255,255,255,.28)', minHeight: 80 }}
                      placeholder="Reason for rejection (creator will see this)…"
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button onClick={() => setShowRejectInput(false)} className="btn-glass h-10 text-sm flex-1">Cancel</button>
                      <button onClick={reject} disabled={processing} className="btn-primary h-10 text-sm flex-1"
                        style={{ background: 'linear-gradient(135deg,#EF4444,#DC2626)', boxShadow: 'none' }}>
                        {processing ? 'Rejecting…' : 'Confirm Reject'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                {!showRejectInput && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowRejectInput(true)}
                      className="btn-glass flex-1 h-12 text-sm"
                      style={{ color: '#DC2626', border: '1px solid rgba(220,38,38,.2)' }}>
                      Reject
                    </button>
                    <button
                      onClick={approve}
                      disabled={processing}
                      className="btn-primary flex-[2] h-12 text-sm"
                      style={{ background: 'linear-gradient(135deg,#00C48C,#00A375)', boxShadow: '0 4px 16px rgba(0,196,140,.35)' }}>
                      {processing ? 'Approving…' : '✓ Approve'}
                    </button>
                  </div>
                )}

                {/* Next video */}
                {selectedIdx < queue.length - 1 && (
                  <button onClick={() => setSelectedIdx(i => i + 1)}
                    className="text-center text-sm font-semibold py-2"
                    style={{ color: 'var(--a1)', background: 'none', border: 'none', cursor: 'pointer' }}>
                    Next video →
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
