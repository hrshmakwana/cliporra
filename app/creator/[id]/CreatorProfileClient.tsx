'use client'
// app/creator/[id]/CreatorProfileClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatRupees } from '@/lib/supabase/types'
import toast from 'react-hot-toast'
import type { Profile, Video } from '@/lib/supabase/types'

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠',
}

interface Props {
  creator: Profile
  videos: Video[]
  isFollowing: boolean
  currentUserId: string | null
}

export default function CreatorProfileClient({ creator, videos, isFollowing: initFollow, currentUserId }: Props) {
  const supabase = createClient()
  const router = useRouter()
  const [following, setFollowing] = useState(initFollow)
  const [activeTab, setActiveTab] = useState<'videos' | 'reviews'>('videos')

  async function toggleFollow() {
    if (!currentUserId) { router.push('/login'); return }
    if (following) {
      await supabase.from('follows').delete().match({ follower_id: currentUserId, following_id: creator.id })
      await supabase.from('profiles').update({ follower_count: Math.max(0, creator.follower_count - 1) }).eq('id', creator.id)
      toast('Unfollowed')
    } else {
      await supabase.from('follows').insert({ follower_id: currentUserId, following_id: creator.id })
      await supabase.from('profiles').update({ follower_count: creator.follower_count + 1 }).eq('id', creator.id)
      toast.success(`Following ${creator.display_name?.split(' ')[0]}!`)
    }
    setFollowing(f => !f)
  }

  const col1 = videos.filter((_, i) => i % 2 === 0)
  const col2 = videos.filter((_, i) => i % 2 === 1)

  return (
    <div className="app-shell flex flex-col overflow-y-auto" style={{ paddingBottom: 24 }}>
      {/* Header */}
      <div className="glass-heavy px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <button onClick={() => router.back()}>
          <span className="material-symbols-outlined text-2xl" style={{ color: 'var(--a1)' }}>arrow_back</span>
        </button>
        <span className="text-base font-semibold">Creator Profile</span>
        <span className="material-symbols-outlined text-xl text-[var(--t2)] cursor-pointer">share</span>
      </div>

      {/* Profile hero */}
      <div className="px-4 pt-6 pb-4 flex flex-col items-center gap-3 text-center">
        {creator.avatar_url ? (
          <img src={creator.avatar_url} alt={creator.display_name ?? ''} className="w-20 h-20 rounded-full object-cover" style={{ boxShadow: '0 8px 24px rgba(255,78,140,.3)' }}/>
        ) : (
          <div className="grad w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold" style={{ boxShadow: '0 8px 24px rgba(255,78,140,.3)' }}>
            {creator.display_name?.[0]?.toUpperCase() ?? '?'}
          </div>
        )}

        <div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-xl font-bold">{creator.display_name}</span>
            {creator.is_verified && <span className="badge-green text-[9px]">✓ Verified</span>}
          </div>
          {creator.niche_prefs.length > 0 && (
            <div className="flex gap-2 justify-center mt-2 flex-wrap">
              {creator.niche_prefs.slice(0, 3).map(n => (
                <span key={n} className="glass rounded-full px-3 py-1 text-[11px] font-semibold capitalize text-[var(--t2)]">{n}</span>
              ))}
            </div>
          )}
        </div>

        {creator.bio && (
          <p className="text-sm text-[var(--t2)] max-w-[260px] leading-relaxed">{creator.bio}</p>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {[
            { label: 'Videos', value: videos.length },
            { label: 'Sales', value: creator.total_sales },
            { label: 'Followers', value: creator.follower_count >= 1000 ? `${(creator.follower_count / 1000).toFixed(1)}K` : creator.follower_count },
          ].map(({ label, value }) => (
            <div key={label} className="glass-heavy rounded-[16px] py-3 text-center">
              <div className="text-base font-bold">{value}</div>
              <div className="text-[10px] text-[var(--t2)] mt-0.5 uppercase tracking-wide">{label}</div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-3 w-full">
          <button onClick={toggleFollow} className="btn-primary flex-1 h-11 text-sm"
            style={following ? { background: 'rgba(0,0,0,.08)', color: 'var(--t1)', boxShadow: 'none', border: '1px solid rgba(0,0,0,.1)' } : {}}>
            {following ? 'Following' : 'Follow'}
          </button>
          <button className="btn-glass w-11 h-11 flex-shrink-0" style={{ padding: 0 }}>
            <span className="material-symbols-outlined text-xl">share</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 pb-3 flex gap-2">
        <button onClick={() => setActiveTab('videos')}
          className={`px-5 py-2 rounded-full text-xs font-semibold ${activeTab === 'videos' ? 'chip-active' : 'chip-inactive'}`}>
          Videos
        </button>
        <button onClick={() => setActiveTab('reviews')}
          className={`px-5 py-2 rounded-full text-xs font-semibold ${activeTab === 'reviews' ? 'chip-active' : 'chip-inactive'}`}>
          Reviews
        </button>
      </div>

      {/* Content */}
      {activeTab === 'videos' ? (
        videos.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-[var(--t2)]">No live videos yet.</p>
          </div>
        ) : (
          <div className="px-4 flex gap-3">
            <div className="flex-1 flex flex-col gap-3">
              {col1.map((v, i) => (
                <div key={v.id} onClick={() => router.push(`/video/${v.id}`)}
                  className={`th-${v.niche} relative rounded-[20px] overflow-hidden cursor-pointer active:scale-[.97] transition-transform`}
                  style={{ height: i % 2 === 0 ? 240 : 200 }}>
                  <div className="absolute inset-0 flex items-center justify-center text-4xl opacity-50">{NICHE_EMOJI[v.niche] ?? '🎬'}</div>
                  <div className="watermark"><span>Cliporra</span></div>
                  <div className="card-info">
                    <span className="text-[10px] font-bold text-[#1A1A1A] truncate">{v.title}</span>
                    <div className="price-badge text-[9px]">from {formatRupees(v.price_personal)}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex-1 flex flex-col gap-3 mt-8">
              {col2.map((v, i) => (
                <div key={v.id} onClick={() => router.push(`/video/${v.id}`)}
                  className={`th-${v.niche} relative rounded-[20px] overflow-hidden cursor-pointer active:scale-[.97] transition-transform`}
                  style={{ height: i % 2 === 0 ? 220 : 245 }}>
                  <div className="absolute inset-0 flex items-center justify-center text-4xl opacity-50">{NICHE_EMOJI[v.niche] ?? '🎬'}</div>
                  <div className="watermark"><span>Cliporra</span></div>
                  <div className="card-info">
                    <span className="text-[10px] font-bold text-[#1A1A1A] truncate">{v.title}</span>
                    <div className="price-badge text-[9px]">from {formatRupees(v.price_personal)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="px-4 py-12 text-center">
          <div className="text-4xl mb-3">⭐</div>
          <p className="text-sm text-[var(--t2)]">Reviews coming soon.</p>
        </div>
      )}
    </div>
  )
}
