import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { Logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get full user session details
    const { data: { session } } = await supabase.auth.getSession()
    
    // Get user identities
    const { data: { identities }, error: identityError } = await supabase.auth.getUserIdentities()
    
    const debugInfo = {
      user: {
        id: user.id,
        email: user.email,
        metadata_keys: Object.keys(user.user_metadata || {}),
        metadata: user.user_metadata
      },
      session: {
        expires_at: session?.expires_at,
        provider: session?.provider,
        has_provider_token: !!session?.provider_token,
        has_provider_refresh_token: !!session?.provider_refresh_token,
        provider_token_length: session?.provider_token?.length || 0,
        access_token_length: session?.access_token?.length || 0
      },
      identities: identities?.map(identity => ({
        provider: identity.provider,
        id: identity.id,
        created_at: identity.created_at,
        updated_at: identity.updated_at,
        has_access_token: !!identity.access_token,
        identity_data_keys: Object.keys(identity.identity_data || {}),
        identity_data: identity.identity_data
      })),
      identity_error: identityError
    }

    Logger.info('SUPABASE_DEBUG', 'Full Supabase auth state', debugInfo)

    return NextResponse.json(debugInfo)
  } catch (error) {
    Logger.error('SUPABASE_DEBUG', 'Error getting debug info', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}