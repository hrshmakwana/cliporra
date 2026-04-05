// app/saved/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { TabBar } from '@/components/layout/TabBar'
import SavedClient from './SavedClient'

export default async function SavedPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: saves } = await supabase
    .from('saves')
    .select('video_id, videos(*, profiles:creator_id(id, display_name, avatar_url, is_verified))')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const videos = (saves ?? [])
    .map(s => (s as any).videos)
    .filter(Boolean)

  return <SavedClient videos={videos} userId={user.id} />
}
