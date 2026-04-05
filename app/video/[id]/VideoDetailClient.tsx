'use client'
// app/video/[id]/VideoDetailClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { formatRupees } from '@/lib/supabase/types'
import type { LicenseType } from '@/lib/supabase/types'

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠', supplements:'💊',
}

const LICENSE_TIERS: { type: LicenseType; label: string; desc: string; icon: string }[] = [
  { type: 'personal',   label: 'Personal Use',   desc: 'For personal projects',  icon: 'person' },
  { type: 'commercial', label: 'Commercial Use',  desc: 'For business use',        icon: 'work' },
  { type: 'paid_ads',   label: 'Paid Ads',        desc: 'For ad campaigns',        icon: 'campaign' },
]

export default function VideoDetailClient({ video, userId, existingPurchase, isSaved: initSaved, moreVideos }: any) {
  const router = useRouter()
  const supabase = createClient()
  const [selectedLicense, setSelectedLicense] = useState<LicenseType>('commercial')
  const [saved, setSaved] = useState(initSaved)
  const [loading, setLoading] = useState(false)
  const creator = video.profiles

  const priceMap: Record<LicenseType, number> = {
    personal:   video.price_personal,
    commercial: video.price_commercial,
    paid_ads:   video.price_paid_ads,
  }
  const selectedPrice = priceMap[selectedLicense]

  async function handleToggleSave() {
    if (saved) {
      await supabase.from('saves').delete().match({ user_id: userId, video_id: video.id })
      toast('Removed from saved')
    } else {
      await supabase.from('saves').insert({ user_id: userId, video_id: video.id })
      toast.success('Saved!')
    }
    setSaved(!saved)
  }

  async function handleBuy() {
    if (existingPurchase) {
      router.push(`/purchases`)
      return
    }
    setLoading(true)
    try {
      // 1. Create Razorpay order via our API route
      const res = await fetch('/api/purchases/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id, licenseType: selectedLicense }),
      })
      const { orderId, amount, currency, error } = await res.json()
      if (error) { toast.error(error); setLoading(false); return }

      // 2. Open Razorpay checkout
      const Razorpay = (window as any).Razorpay
      if (!Razorpay) {
        // Load Razorpay script dynamically
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script')
          s.src = 'https://checkout.razorpay.com/v1/checkout.js'
          s.onload = () => resolve()
          s.onerror = () => reject()
          document.head.appendChild(s)
        })
      }

      const rzp = new (window as any).Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount, currency, order_id: orderId,
        name: 'Cliporra',
        description: `${video.title} — ${selectedLicense.replace('_', ' ')} license`,
        theme: { color: '#FF6B4A' },
        handler: async (response: any) => {
          // 3. Verify payment on server
          const verifyRes = await fetch('/api/purchases/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          })
          const { purchaseId, error } = await verifyRes.json()
          if (error) { toast.error('Payment verification failed'); return }
          router.push(`/confirmation/${purchaseId}`)
        },
        modal: { ondismiss: () => setLoading(false) },
      })
      rzp.open()
    } catch {
      toast.error('Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div className="app-shell flex flex-col overflow-y-auto" style={{ paddingBottom: 140 }}>
      {/* Header */}
      <div className="sticky top-0 z-50 flex items-center justify-between px-4 py-3"
        style={{ background: 'rgba(255,255,255,.72)', backdropFilter: 'blur(20px)' }}>
        <button onClick={() => router.back()}
          className="glass w-9 h-9 rounded-full flex items-center justify-center">
          <span className="material-symbols-outlined text-xl" style={{ color: 'var(--a1)' }}>arrow_back</span>
        </button>
        <span className="text-base font-semibold">Video Details</span>
        <button className="glass w-9 h-9 rounded-full flex items-center justify-center">
          <span className="material-symbols-outlined text-xl text-[var(--t1)]">share</span>
        </button>
      </div>

      {/* Video preview */}
      <div className={`th-${video.niche} relative flex items-center justify-center`} style={{ height: 280 }}>
        {video.video_key ? (
          <video className="w-full h-full object-cover" controls preload="metadata"
            src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/videos-preview/${video.video_key}`}/>
        ) : (
          <>
            <div className="text-6xl opacity-30">{NICHE_EMOJI[video.niche] ?? '🎬'}</div>
            <div className="watermark"><span>Cliporra Preview</span></div>
            <div className="glass absolute w-16 h-16 rounded-full flex items-center justify-center cursor-pointer">
              <span className="material-symbols-outlined text-white text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="px-4 pt-4 flex flex-col gap-5">
        {/* Creator strip */}
        <div className="glass-heavy rounded-[16px] p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full grad flex items-center justify-center text-white font-bold text-lg">
              {creator?.display_name?.[0] ?? '?'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold">{creator?.display_name}</span>
                {creator?.is_verified && (
                  <span className="badge-green text-[9px]">✓ Verified</span>
                )}
              </div>
              <span className="text-xs text-[var(--t2)]">
                {creator?.follower_count?.toLocaleString()} followers
              </span>
            </div>
          </div>
          <button className="btn-glass" style={{ width: 'auto', padding: '0 16px', height: 34, fontSize: 13 }}>
            Follow
          </button>
        </div>

        {/* Title & tags */}
        <div>
          <h2 className="text-base font-semibold leading-snug mb-3">{video.title}</h2>
          <div className="flex flex-wrap gap-2">
            {[video.niche, video.content_type].filter(Boolean).map(tag => (
              <span key={tag} className="glass rounded-full px-3 py-1 text-xs text-[var(--t2)]">{tag}</span>
            ))}
          </div>
        </div>

        {/* Already purchased */}
        {existingPurchase && (
          <div className="rounded-[16px] p-4 text-center" style={{ background: 'rgba(0,196,140,.08)', border: '1px solid rgba(0,196,140,.3)' }}>
            <div className="text-sm font-semibold text-[var(--green)] mb-1">✓ Already purchased ({existingPurchase.license_type})</div>
            <button onClick={() => router.push('/purchases')} className="text-xs text-[var(--green)] underline">Go to My Purchases</button>
          </div>
        )}

        {/* License tiers */}
        {!existingPurchase && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)] mb-3">Choose License</p>
            <div className="flex flex-col gap-2.5">
              {LICENSE_TIERS.map(tier => {
                const price = priceMap[tier.type]
                const isSelected = selectedLicense === tier.type
                return (
                  <div key={tier.type} onClick={() => setSelectedLicense(tier.type)}
                    className="rounded-[16px] p-3.5 flex items-center gap-3 cursor-pointer relative transition-all"
                    style={isSelected
                      ? { background: 'rgba(255,107,74,.08)', border: '2px solid var(--a1)' }
                      : { background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,.35)' }
                    }>
                    {isSelected && tier.type === 'commercial' && (
                      <div className="absolute -top-2.5 right-3 grad text-white text-[9px] font-black px-2 py-0.5 rounded-full">POPULAR</div>
                    )}
                    <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: isSelected ? 'rgba(255,107,74,.15)' : 'rgba(0,0,0,.06)' }}>
                      <span className="material-symbols-outlined text-lg"
                        style={{ color: isSelected ? 'var(--a1)' : 'var(--t2)', fontVariationSettings: isSelected ? "'FILL' 1" : "'FILL' 0" }}>
                        {tier.icon}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-bold">{tier.label}</div>
                      <div className="text-xs text-[var(--t2)]">{tier.desc}</div>
                    </div>
                    <span className="text-base font-bold" style={{ color: isSelected ? 'var(--a1)' : 'var(--t1)' }}>
                      {formatRupees(price)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* More from creator */}
        {moreVideos.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)] mb-3">
              More from {creator?.display_name?.split(' ')[0]}
            </p>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {moreVideos.map((v: any) => (
                <div key={v.id} onClick={() => router.push(`/video/${v.id}`)}
                  className={`flex-shrink-0 w-36 h-52 rounded-[16px] relative overflow-hidden cursor-pointer th-${v.niche}`}>
                  <div className="watermark"><span>Cliporra</span></div>
                  <div className="absolute inset-0 flex items-center justify-center text-3xl opacity-40">
                    {NICHE_EMOJI[v.niche] ?? '🎬'}
                  </div>
                  <div className="card-info">
                    <span className="text-[10px] font-bold text-white truncate">{v.title}</span>
                    <span className="price-badge text-[9px]">{formatRupees(v.price_personal)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky bottom */}
      <div className="fixed bottom-0 z-50 px-4 pb-6 pt-3 w-full max-w-[430px]"
        style={{ left: '50%', transform: 'translateX(-50%)', background: 'rgba(255,255,255,.8)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(255,255,255,.3)' }}>
        <button onClick={handleBuy} disabled={loading} className="btn-primary h-14 text-base mb-2.5">
          {loading ? 'Processing…' : existingPurchase ? 'View My Purchase' : `Buy now — ${formatRupees(selectedPrice)}`}
        </button>
        <button onClick={handleToggleSave} className="btn-glass h-11 text-sm gap-2">
          <span className="material-symbols-outlined text-lg"
            style={{ fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0" }}>bookmark</span>
          {saved ? 'Saved' : 'Save for later'}
        </button>
      </div>
    </div>
  )
}
