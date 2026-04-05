'use client'
// app/search/page.tsx
import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { TabBar } from '@/components/layout/TabBar'
import { VideoCard } from '@/components/video/VideoCard'
import type { VideoWithCreator } from '@/lib/supabase/types'

const POPULAR = ['skincare routine unboxing','gym supplement review','kitchen gadget demo','fashion haul try-on','tech unboxing 2024']

export default function SearchPage() {
  const supabase = createClient()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [niche, setNiche] = useState('')
  const [results, setResults] = useState<VideoWithCreator[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [savedIds, setSavedIds] = useState(new Set<string>())

  const doSearch = useCallback(async (q: string, n?: string) => {
    setLoading(true)
    setSearched(true)
    const { data } = await supabase.rpc('search_videos', { query: q, niche_filter: n || null })
    // Fetch with creator profiles
    if (data && data.length > 0) {
      const ids = data.map((v: any) => v.id)
      const { data: full } = await supabase
        .from('videos')
        .select('*, profiles:creator_id(id, display_name, avatar_url, is_verified)')
        .in('id', ids)
        .eq('status', 'live')
      setResults((full ?? []) as VideoWithCreator[])
    } else {
      setResults([])
    }
    setLoading(false)
  }, [supabase])

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') doSearch(query, niche)
  }

  const toggleSave = useCallback(async (videoId: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const isSaved = savedIds.has(videoId)
    if (isSaved) {
      await supabase.from('saves').delete().match({ user_id: user.id, video_id: videoId })
      setSavedIds(prev => { const s = new Set(prev); s.delete(videoId); return s })
    } else {
      await supabase.from('saves').insert({ user_id: user.id, video_id: videoId })
      setSavedIds(prev => new Set([...prev, videoId]))
    }
  }, [supabase, savedIds])

  const col1 = results.filter((_, i) => i % 2 === 0)
  const col2 = results.filter((_, i) => i % 2 === 1)

  return (
    <div className="app-shell flex flex-col">
      {/* Search bar */}
      <div className="px-4 pt-4 pb-2">
        <div className="glass rounded-full h-12 flex items-center px-4 gap-2.5" style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}>
          <span className="material-symbols-outlined text-xl" style={{ color: 'var(--a1)', fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
          <input
            type="text"
            placeholder="Describe the video you need…"
            className="flex-1 bg-transparent border-none outline-none text-sm"
            style={{ fontFamily: 'inherit', color: 'var(--t1)' }}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
          />
          {query && (
            <button onClick={() => doSearch(query, niche)}
              className="grad rounded-full px-3 py-1 text-white text-xs font-bold">
              Search
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto mt-3 pb-1">
          {['All niches','Skincare','Kitchen','Fitness','Fashion','Tech','Food'].map(n => {
            const val = n === 'All niches' ? '' : n.toLowerCase()
            return (
              <button key={n} onClick={() => { setNiche(val); if (query) doSearch(query, val) }}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 ${niche === val ? 'chip-active' : 'chip-inactive'}`}>
                {n} <span className="material-symbols-outlined text-base leading-none">expand_more</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="scroller pb-safe">
        {!searched ? (
          <div className="px-4 pt-4">
            <h3 className="text-base font-semibold mb-3">Popular searches</h3>
            <div className="flex flex-wrap gap-2 mb-6">
              {POPULAR.map(p => (
                <button key={p} onClick={() => { setQuery(p); doSearch(p) }}
                  className="glass rounded-full px-3.5 py-2 text-xs text-[var(--t2)] cursor-pointer">
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-40 text-[var(--t3)]">Searching…</div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 px-8 text-center">
            <span className="material-symbols-outlined text-5xl text-[var(--t3)]">search_off</span>
            <p className="text-base font-bold">Nothing matched</p>
            <p className="text-sm text-[var(--t2)]">Try different words or browse by niche</p>
          </div>
        ) : (
          <div className="px-4 pt-4 pb-4 flex gap-3">
            <div className="flex-1 flex flex-col gap-3">
              {col1.map(v => <VideoCard key={v.id} video={v} isSaved={savedIds.has(v.id)} onSave={toggleSave} onPress={() => router.push(`/video/${v.id}`)} />)}
            </div>
            <div className="flex-1 flex flex-col gap-3 mt-8">
              {col2.map(v => <VideoCard key={v.id} video={v} isSaved={savedIds.has(v.id)} onSave={toggleSave} onPress={() => router.push(`/video/${v.id}`)} />)}
            </div>
          </div>
        )}
      </div>

      <TabBar active="search" />
    </div>
  )
}
