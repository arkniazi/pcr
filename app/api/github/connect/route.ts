import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { Logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    Logger.info('GITHUB_CONNECT', 'GitHub connection request started')
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      Logger.error('GITHUB_CONNECT', 'Authentication error', authError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    Logger.info('GITHUB_CONNECT', 'User authenticated, initiating GitHub linking', {
      user_id: user.id,
      email: user.email,
      redirect_to: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
    })

    // Use Supabase linkIdentity for GitHub connection
    const { data, error } = await supabase.auth.linkIdentity({
      provider: 'github',
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
      }
    })

    if (error) {
      Logger.error('GITHUB_CONNECT', 'GitHub identity linking failed', {
        error_code: error.code,
        error_message: error.message,
        error_status: error.status,
        full_error: error
      })
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    Logger.info('GITHUB_CONNECT', 'GitHub linking initiated successfully', {
      oauth_url: data.url,
      provider: data.provider
    })

    return NextResponse.json({ url: data.url })
  } catch (error) {
    Logger.error('GITHUB_CONNECT', 'Unexpected error in GitHub connection', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}