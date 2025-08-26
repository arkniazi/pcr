import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { Logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    Logger.info('GITHUB_RECONNECT', 'Manual GitHub reconnection started')
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      Logger.error('GITHUB_RECONNECT', 'Authentication error', authError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // First, try to unlink any existing GitHub identity
    try {
      const { data: { identities } } = await supabase.auth.getUserIdentities()
      const githubIdentity = identities?.find(i => i.provider === 'github')
      
      if (githubIdentity) {
        Logger.info('GITHUB_RECONNECT', 'Unlinking existing GitHub identity', { identity_id: githubIdentity.id })
        const { error: unlinkError } = await supabase.auth.unlinkIdentity(githubIdentity)
        if (unlinkError) {
          Logger.error('GITHUB_RECONNECT', 'Failed to unlink GitHub identity', unlinkError)
        }
      }
    } catch (unlinkError) {
      Logger.error('GITHUB_RECONNECT', 'Error during unlinking', unlinkError)
    }

    // Create a custom GitHub OAuth URL with explicit scopes - use auth callback with special state
    const githubOAuthUrl = `https://github.com/login/oauth/authorize?` +
      `client_id=${process.env.GITHUB_CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`)}&` +
      `scope=${encodeURIComponent('user:email read:user repo')}&` +
      `state=manual_${user.id}&` +
      `allow_signup=true`

    Logger.info('GITHUB_RECONNECT', 'Creating manual GitHub OAuth URL', {
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      user_id: user.id,
      state: `manual_${user.id}`
    })

    return NextResponse.json({ 
      url: githubOAuthUrl,
      message: 'Manual GitHub OAuth initiated'
    })

  } catch (error) {
    Logger.error('GITHUB_RECONNECT', 'Unexpected error', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}