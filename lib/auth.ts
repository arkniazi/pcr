import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function getUser() {
  const supabase = createClient()
  
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  return user
}

export async function requireAuth() {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  return user
}

export async function getGitHubIdentity(userId: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .from('auth.identities')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'github')
    .single()

  if (error || !data) {
    return null
  }

  return data
}

export async function hasGitHubConnection(userId: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase.rpc('get_github_access_token', {
    user_uuid: userId
  })

  return !error && data !== null
}