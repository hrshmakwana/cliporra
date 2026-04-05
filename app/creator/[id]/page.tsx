// app/creator/[id]/page.tsx
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import CreatorProfileClient from './CreatorProfileClient'

export default async function CreatorProfilePage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const { data: creator } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!creator || creator.role === 'buyer') notFound()

  const { data: videos } = await supabase
    .from('videos')
    .select('*')
    .eq('creator_id', params.id)
    .eq('status', 'live')
    .order('sale_count', { ascending: false })

  // Check if current user follows this creator
  const { data: { user } } = await supabase.auth.getUser()
  const { data: followRow } = user
    ? await supabase.from('follows').select('follower_id').match({ follower_id: user.id, following_id: params.id }).maybeSingle()
    : { data: null }

  return (
    <CreatorProfileClient
      creator={creator}
      videos={videos ?? []}
      isFollowing={!!followRow}
      currentUserId={user?.id ?? null}
    />
  )
}
