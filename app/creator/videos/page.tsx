// app/creator/videos/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { TabBar } from '@/components/layout/TabBar'
import CreatorVideosClient from './CreatorVideosClient'

export default async function CreatorVideosPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: videos } = await supabase
    .from('videos')
    .select('*')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })

  return <CreatorVideosClient videos={videos ?? []} />
}
