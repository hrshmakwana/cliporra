'use client'
// app/saved/SavedClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { TabBar } from '@/components/layout/TabBar'
import { formatRupees } from '@/lib/supabase/types'
import toast from 'react-hot-toast'

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠',
}

export default function SavedClient({ videos: initial, userId }: { videos: any[]; userId: string }) {
  const supabase = createClient()
  const router = useRouter()
  const [videos, setVideos] = useState(initial)
  const [editing, setEditing] = useState(false)

  async function unsave(videoId: string) {
    await supabase.from('saves').delete().match({ user_id: userId, video_id: videoId })
    setVideos(prev => prev.filter(v => v.id !== videoId))
    toast('Removed from saved')
  }

  async function buyAll() {
    if (videos.length === 0) return
    // Navigate to first video to start purchase flow
    router.push(`/video/${videos[0].id}`)
  }

  const col1 = videos.filter((_, i) => i % 2 === 0)
  const col2 = videos.filter((_, i) => i % 2 === 1)

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <div className="glass-heavy px-4 pt-10 pb-4 flex justify-between items-end" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <h1 className="text-3xl font-extrabold tracking-tight">Saved</h1>
        <button
          onClick={() => setEditing(e => !e)}
          className="text-sm font-semibold pb-1"
          style={{ color: editing ? 'var(--a1)' : 'var(--t2)', background: 'none', border: 'none', cursor: 'pointer' }}>
          {editing ? 'Done' : 'Edit'}
        </button>
      </div>

      <div className="scroller pb-safe">
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 px-8 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,107,74,.1)' }}>
              <span className="material-symbols-outlined text-3xl" style={{ color: 'var(--a1)' }}>bookmark_border</span>
            </div>
            <h3 className="text-lg font-bold">Nothing saved yet</h3>
            <p className="text-sm text-[var(--t2)]">Tap the bookmark on any video to save it for later.</p>
            <Link href="/home" className="btn-primary no-underline text-sm" style={{ width: 'auto', padding: '0 28px', height: 44 }}>
              Browse feed
            </Link>
          </div>
        ) : (
          <>
            <div className="px-4 pt-4 pb-4 flex gap-3">
              {/* Column 1 */}
              <div className="flex-1 flex flex-col gap-3">
                {col1.map((v, i) => (
                  <div key={v.id}
                    className={`th-${v.niche} relative rounded-[20px] overflow-hidden cursor-pointer transition-transform active:scale-[.97]`}
                    style={{ height: i % 2 === 0 ? 250 : 210 }}
                    onClick={() => !editing && router.push(`/video/${v.id}`)}>
                    <div className="watermark"><span>Cliporra</span></div>
                    <div className="absolute inset-0 flex items-center justify-center text-5xl opacity-50">
                      {NICHE_EMOJI[v.niche] ?? '🎬'}
                    </div>
                    {/* Bookmark button */}
                    <button
                      onClick={e => { e.stopPropagation(); unsave(v.id) }}
                      className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg,#FF6B4A,#FF4E8C)', border: 'none' }}>
                      <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {editing ? 'close' : 'bookmark'}
                      </span>
                    </button>
                    {/* Info bar */}
                    <div className="card-info">
                      <div className="flex items-center gap-1.5">
                        <div className="cdot">{v.profiles?.display_name?.[0] ?? '?'}</div>
                        <span className="text-[10px] font-semibold text-[#1A1A1A] truncate">
                          {v.profiles?.display_name?.split(' ')[0]}
                        </span>
                      </div>
                      <div className="price-badge">from {formatRupees(v.price_personal)}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Column 2 — offset */}
              <div className="flex-1 flex flex-col gap-3 mt-8">
                {col2.map((v, i) => (
                  <div key={v.id}
                    className={`th-${v.niche} relative rounded-[20px] overflow-hidden cursor-pointer transition-transform active:scale-[.97]`}
                    style={{ height: i % 2 === 0 ? 230 : 260 }}
                    onClick={() => !editing && router.push(`/video/${v.id}`)}>
                    <div className="watermark"><span>Cliporra</span></div>
                    <div className="absolute inset-0 flex items-center justify-center text-5xl opacity-50">
                      {NICHE_EMOJI[v.niche] ?? '🎬'}
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); unsave(v.id) }}
                      className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg,#FF6B4A,#FF4E8C)', border: 'none' }}>
                      <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {editing ? 'close' : 'bookmark'}
                      </span>
                    </button>
                    <div className="card-info">
                      <div className="flex items-center gap-1.5">
                        <div className="cdot">{v.profiles?.display_name?.[0] ?? '?'}</div>
                        <span className="text-[10px] font-semibold text-[#1A1A1A] truncate">
                          {v.profiles?.display_name?.split(' ')[0]}
                        </span>
                      </div>
                      <div className="price-badge">from {formatRupees(v.price_personal)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Buy All FAB */}
            {!editing && videos.length > 1 && (
              <div className="fixed z-50" style={{ bottom: 90, right: 16, left: 'auto' }}>
                <button onClick={buyAll} className="btn-primary gap-2 text-xs font-bold"
                  style={{ width: 'auto', padding: '0 18px', height: 42, borderRadius: 9999 }}>
                  <span className="material-symbols-outlined text-base">shopping_bag</span>
                  Buy all ({videos.length})
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <TabBar active="home" />
    </div>
  )
}
