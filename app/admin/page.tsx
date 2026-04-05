// app/admin/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'

export default async function AdminPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Check admin role
  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()

  if (profile?.role !== 'admin') redirect('/home')

  // Fetch pending videos with creator info
  const { data: queue } = await supabase
    .from('videos')
    .select('*, profiles:creator_id(id, display_name, is_verified, total_sales)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  return <AdminClient queue={queue ?? []} />
}
