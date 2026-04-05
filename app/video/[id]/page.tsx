// app/video/[id]/page.tsx
import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import VideoDetailClient from './VideoDetailClient'

export default async function VideoDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: video } = await supabase
    .from('videos')
    .select('*, profiles:creator_id(id, display_name, avatar_url, is_verified, follower_count, total_sales, bio)')
    .eq('id', params.id)
    .single()

  if (!video || video.status !== 'live') notFound()

  // Increment view count (fire & forget)
  supabase.from('videos').update({ view_count: video.view_count + 1 }).eq('id', params.id)

  // Check if user already purchased
  const { data: existingPurchase } = await supabase
    .from('purchases')
    .select('id, license_type')
    .eq('buyer_id', user.id)
    .eq('video_id', params.id)
    .eq('payment_status', 'paid')
    .maybeSingle()

  // Check if saved
  const { data: save } = await supabase
    .from('saves')
    .select('video_id')
    .eq('user_id', user.id)
    .eq('video_id', params.id)
    .maybeSingle()

  // More from creator
  const { data: moreVideos } = await supabase
    .from('videos')
    .select('id, title, thumbnail_key, price_personal, price_commercial, price_paid_ads, niche')
    .eq('creator_id', video.creator_id)
    .eq('status', 'live')
    .neq('id', params.id)
    .limit(4)

  return (
    <VideoDetailClient
      video={video}
      userId={user.id}
      existingPurchase={existingPurchase}
      isSaved={!!save}
      moreVideos={moreVideos || []}
    />
  )
}
