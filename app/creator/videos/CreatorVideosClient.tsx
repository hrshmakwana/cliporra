'use client'
// app/creator/videos/CreatorVideosClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { TabBar } from '@/components/layout/TabBar'
import { formatRupees } from '@/lib/supabase/types'
import type { Video } from '@/lib/supabase/types'

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠', supplements:'💊',
}

const STATUS_BADGE: Record<string, string> = {
  live: 'badge-green', pending: 'badge-amber', rejected: 'badge-red', approved: 'badge-blue',
}

const TABS = ['All', 'Live', 'Under Review', 'Rejected'] as const
type Tab = typeof TABS[number]

function toStatus(tab: Tab): string | null {
  if (tab === 'All') return null
  if (tab === 'Live') return 'live'
  if (tab === 'Under Review') return 'pending'
  if (tab === 'Rejected') return 'rejected'
  return null
}

export default function CreatorVideosClient({ videos }: { videos: Video[] }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>('All')

  const filtered = activeTab === 'All'
    ? videos
    : videos.filter(v => v.status === toStatus(activeTab))

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <div className="glass-heavy px-4 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <h1 className="text-2xl font-extrabold tracking-tight">My Videos</h1>
        <div className="glass w-9 h-9 rounded-full flex items-center justify-center">
          <span className="material-symbols-outlined text-xl text-[var(--t2)]">tune</span>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${activeTab === tab ? 'chip-active' : 'chip-inactive'}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="scroller pb-safe px-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 gap-4 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,196,140,.1)' }}>
              <span className="material-symbols-outlined text-3xl" style={{ color: 'var(--green)' }}>videocam_off</span>
            </div>
            <p className="text-base font-bold">Nothing here yet</p>
            <p className="text-sm text-[var(--t2)]">Upload your first video and start earning.</p>
            <Link href="/creator/upload"
              className="btn-primary no-underline text-sm"
              style={{ width: 'auto', padding: '0 24px', height: 42 }}>
              Upload now
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-1 pb-4">
            {filtered.map(v => (
              <div key={v.id} className="glass-heavy rounded-[20px] p-3 flex items-center gap-3">
                {/* Thumbnail */}
                <div className={`th-${v.niche} w-[72px] h-[72px] rounded-[12px] flex items-center justify-center text-2xl flex-shrink-0 relative overflow-hidden`}>
                  {v.thumbnail_key ? (
                    <img
                      src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/thumbnails/${v.thumbnail_key}`}
                      alt={v.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    NICHE_EMOJI[v.niche] ?? '🎬'
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-[var(--t3)] uppercase tracking-wide mb-0.5">
                    {v.niche}
                  </div>
                  <div className="text-sm font-bold truncate">{v.title}</div>
                  <div className="text-xs text-[var(--t2)] mt-0.5">
                    {v.sale_count} {v.sale_count === 1 ? 'sale' : 'sales'} · {formatRupees(v.sale_count * v.price_commercial)} earned
                  </div>
                  {v.rejection_reason && (
                    <div className="text-[11px] text-red-500 mt-1 truncate">⚠ {v.rejection_reason}</div>
                  )}
                </div>

                {/* Status + edit */}
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <span className={STATUS_BADGE[v.status] ?? 'badge-blue'}>
                    {v.status === 'pending' ? 'Review' : v.status}
                  </span>
                  <button
                    onClick={() => router.push(`/creator/videos/${v.id}/edit`)}
                    className="glass w-8 h-8 rounded-full flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-base text-[var(--t2)]">edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <Link href="/creator/upload"
        className="fixed z-50 flex items-center justify-center rounded-full no-underline"
        style={{
          bottom: 90, right: 20,
          width: 52, height: 52,
          background: 'linear-gradient(135deg,#FF6B4A,#FF4E8C)',
          boxShadow: '0 6px 20px rgba(255,78,140,.4)',
        }}>
        <span className="material-symbols-outlined text-white text-2xl">add</span>
      </Link>

      <TabBar active="creator-videos" mode="creator" />
    </div>
  )
}
