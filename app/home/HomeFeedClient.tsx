'use client'
// app/home/HomeFeedClient.tsx
import { useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { TabBar } from '@/components/layout/TabBar'
import { VideoCard } from '@/components/video/VideoCard'
import type { VideoWithCreator } from '@/lib/supabase/types'

const NICHE_COLORS: Record<string, string> = {
  skincare: '#FF9B6B', kitchen: '#6BA8FF', fitness: '#6BDFAA',
  fashion: '#FF6BAA', tech: '#C46BFF', food: '#FFD06B',
  travel: '#6BD4FF', home: '#A8E6A3', supplements: '#FFB347',
  baby: '#FFE4E1', pets: '#C8A2C8', auto: '#B0C4DE',
}

interface Props {
  videos: VideoWithCreator[]
  niches: { slug: string; label: string; emoji: string; color: string }[]
  savedIds: Set<string>
  userId: string
}

export default function HomeFeedClient({ videos: initial, niches, savedIds: initSaved, userId }: Props) {
  const supabase = createClient()
  const router = useRouter()
  const [activeNiche, setActiveNiche] = useState<string | null>(null)
  const [videos, setVideos] = useState(initial)
  const [savedIds, setSavedIds] = useState(initSaved)
  const [loading, setLoading] = useState(false)

  const filtered = activeNiche ? videos.filter(v => v.niche === activeNiche) : videos

  const handleNiche = useCallback(async (slug: string | null) => {
    setActiveNiche(slug)
    if (!slug) { setVideos(initial); return }
    setLoading(true)
    const { data } = await supabase
      .from('videos')
      .select('*, profiles:creator_id(id, display_name, avatar_url, is_verified)')
      .eq('status', 'live').eq('niche', slug)
      .order('sale_count', { ascending: false }).limit(20)
    setVideos(data || [])
    setLoading(false)
  }, [supabase, initial])

  const toggleSave = useCallback(async (videoId: string) => {
    const isSaved = savedIds.has(videoId)
    if (isSaved) {
      await supabase.from('saves').delete().match({ user_id: userId, video_id: videoId })
      setSavedIds(prev => { const s = new Set(prev); s.delete(videoId); return s })
      toast('Removed from saved')
    } else {
      await supabase.from('saves').insert({ user_id: userId, video_id: videoId })
      setSavedIds(prev => new Set([...prev, videoId]))
      toast.success('Saved!')
    }
  }, [supabase, userId, savedIds])

  // Split into two columns for staggered layout
  const col1 = filtered.filter((_, i) => i % 2 === 0)
  const col2 = filtered.filter((_, i) => i % 2 === 1)

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <header className="glass-heavy px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <span className="text-xl font-black grad-text tracking-tight">Cliporra</span>
        <div className="flex gap-2">
          <Link href="/search" className="glass w-9 h-9 rounded-full flex items-center justify-center">
            <span className="material-symbols-outlined text-[var(--t2)] text-xl">search</span>
          </Link>
          <Link href="/notifications" className="glass w-9 h-9 rounded-full flex items-center justify-center relative">
            <span className="material-symbols-outlined text-[var(--t2)] text-xl">notifications</span>
            <div className="absolute top-1 right-1 w-2 h-2 rounded-full grad"/>
          </Link>
        </div>
      </header>

      {/* Niche chips */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3" style={{ scrollbarWidth: 'none' }}>
        <button onClick={() => handleNiche(null)}
          className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${!activeNiche ? 'chip-active' : 'chip-inactive'}`}>
          All
        </button>
        {niches.map(n => (
          <button key={n.slug} onClick={() => handleNiche(n.slug)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${activeNiche === n.slug ? 'chip-active' : 'chip-inactive'}`}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: n.color, display: 'inline-block', flexShrink: 0 }}/>
            {n.label}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="scroller pb-safe">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-[var(--t3)]">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <span className="text-4xl">🎬</span>
            <p className="text-sm text-[var(--t2)]">No videos in this category yet.</p>
          </div>
        ) : (
          <div className="px-4 pb-4 flex gap-3">
            <div className="flex-1 flex flex-col gap-3">
              {col1.map(v => (
                <VideoCard key={v.id} video={v} isSaved={savedIds.has(v.id)} onSave={toggleSave} onPress={() => router.push(`/video/${v.id}`)} />
              ))}
            </div>
            <div className="flex-1 flex flex-col gap-3 mt-8">
              {col2.map(v => (
                <VideoCard key={v.id} video={v} isSaved={savedIds.has(v.id)} onSave={toggleSave} onPress={() => router.push(`/video/${v.id}`)} />
              ))}
            </div>
          </div>
        )}
      </div>

      <TabBar active="home" />
    </div>
  )
}
