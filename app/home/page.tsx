// app/home/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import HomeFeedClient from './HomeFeedClient'

export default async function HomePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch initial videos (live status only)
  const { data: videos } = await supabase
    .from('videos')
    .select('*, profiles:creator_id(id, display_name, avatar_url, is_verified)')
    .eq('status', 'live')
    .order('created_at', { ascending: false })
    .limit(20)

  // Fetch niches
  const { data: niches } = await supabase.from('niches').select('*').order('slug')

  // Fetch user saves
  const { data: saves } = await supabase
    .from('saves')
    .select('video_id')
    .eq('user_id', user.id)

  const savedIds = new Set((saves || []).map(s => s.video_id))

  return <HomeFeedClient videos={videos || []} niches={niches || []} savedIds={savedIds} userId={user.id} />
}
