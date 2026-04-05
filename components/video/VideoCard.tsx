'use client'
// components/video/VideoCard.tsx
import { useState } from 'react'
import { formatRupees } from '@/lib/supabase/types'
import type { VideoWithCreator } from '@/lib/supabase/types'

const NICHE_CLASS: Record<string, string> = {
  skincare: 'th-skin', kitchen: 'th-kitchen', fitness: 'th-fitness',
  fashion: 'th-fashion', tech: 'th-tech', food: 'th-food',
  travel: 'th-travel', home: 'th-home', default: 'th-skin',
}

const NICHE_EMOJI: Record<string, string> = {
  skincare: '🧴', kitchen: '🍳', fitness: '💪', fashion: '👗',
  tech: '📱', food: '🥗', travel: '✈️', home: '🏠',
  supplements: '💊', baby: '🍼', pets: '🐾', auto: '🚗',
}

interface Props {
  video: VideoWithCreator
  isSaved: boolean
  onSave: (id: string) => void
  onPress: () => void
  height?: number
}

export function VideoCard({ video, isSaved, onSave, onPress, height = 240 }: Props) {
  const [bookmarked, setBookmarked] = useState(isSaved)
  const cls = NICHE_CLASS[video.niche] ?? NICHE_CLASS.default
  const emoji = NICHE_EMOJI[video.niche] ?? '🎬'
  const minPrice = Math.min(video.price_personal, video.price_commercial, video.price_paid_ads)
  const creator = (video as any).profiles

  function handleBookmark(e: React.MouseEvent) {
    e.stopPropagation()
    setBookmarked(b => !b)
    onSave(video.id)
  }

  return (
    <div
      className={`relative rounded-[20px] overflow-hidden cursor-pointer transition-transform active:scale-[.97] ${cls}`}
      style={{ height }}
      onClick={onPress}
    >
      {/* Emoji placeholder (replace with <Image> once real video thumbnails exist) */}
      <div className="absolute inset-0 flex items-center justify-center text-5xl opacity-50">
        {emoji}
      </div>

      {/* Real thumbnail if available */}
      {video.thumbnail_key && (
        <img
          src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/thumbnails/${video.thumbnail_key}`}
          alt={video.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Watermark */}
      <div className="watermark"><span>Cliporra</span></div>

      {/* Niche tag */}
      <div className="absolute top-2.5 left-2.5 z-10 text-[9px] font-bold uppercase tracking-wide px-2 py-1 rounded-full"
        style={{ background: 'rgba(255,255,255,.72)', backdropFilter: 'blur(8px)', color: '#1A1A1A' }}>
        {video.niche}
      </div>

      {/* Bookmark */}
      <button
        onClick={handleBookmark}
        className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all"
        style={{
          background: bookmarked ? 'linear-gradient(135deg,#FF6B4A,#FF4E8C)' : 'rgba(255,255,255,.22)',
          backdropFilter: 'blur(12px)',
          border: bookmarked ? 'none' : '1px solid rgba(255,255,255,.4)',
        }}
      >
        <span className="material-symbols-outlined text-white text-base"
          style={{ fontVariationSettings: bookmarked ? "'FILL' 1" : "'FILL' 0" }}>
          bookmark
        </span>
      </button>

      {/* Bottom info bar */}
      <div className="card-info">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="cdot flex-shrink-0">
            {creator?.display_name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <span className="text-[10px] font-semibold text-[#1A1A1A] truncate">
            {creator?.display_name?.split(' ')[0] ?? 'Creator'}
          </span>
        </div>
        <div className="price-badge">
          from {formatRupees(minPrice)}
        </div>
      </div>
    </div>
  )
}
