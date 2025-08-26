import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { Logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const state = requestUrl.searchParams.get('state')
  const error_param = requestUrl.searchParams.get('error')
  const error_description = requestUrl.searchParams.get('error_description')

  const isManualOAuth = state?.startsWith('manual_')

  Logger.info('AUTH_CALLBACK', 'OAuth callback received', {
    full_url: request.url,
    has_code: !!code,
    state,
    is_manual_oauth: isManualOAuth,
    error_param,
    error_description
  })

  // Handle manual GitHub OAuth flow
  if (isManualOAuth && code) {
    return handleManualGitHubCallback(requestUrl, code, state!)
  }

  // Handle OAuth errors from provider
  if (error_param) {
    Logger.error('AUTH_CALLBACK', 'OAuth provider error', { error_param, error_description })
    return NextResponse.redirect(`${requestUrl.origin}/login?error=oauth_${error_param}&description=${encodeURIComponent(error_description || '')}`)
  }

  if (!code) {
    Logger.error('AUTH_CALLBACK', 'No authorization code received')
    return NextResponse.redirect(`${requestUrl.origin}/login?error=no_code`)
  }

  const supabase = createClient()
  
  try {
    Logger.info('AUTH_CALLBACK', 'Exchanging authorization code for session')
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (error) {
      Logger.error('AUTH_CALLBACK', 'Supabase auth exchange error', {
        message: error.message,
        status: error.status,
        code: error.code,
        details: error
      })
      return NextResponse.redirect(`${requestUrl.origin}/login?error=exchange_failed&message=${encodeURIComponent(error.message)}`)
    }

    if (data.session) {
      Logger.info('AUTH_CALLBACK', 'Session created successfully', {
        user_id: data.user?.id,
        email: data.user?.email,
        expires_at: data.session.expires_at,
        provider: data.session.provider_token ? 'with_provider_token' : 'no_provider_token'
      })
      
      // Log user identities after successful auth
      try {
        const { data: { identities } } = await supabase.auth.getUserIdentities()
        Logger.info('AUTH_CALLBACK', 'User identities after auth', {
          identities: identities?.map(i => ({ 
            provider: i.provider, 
            id: i.id, 
            created_at: i.created_at,
            has_access_token: !!i.access_token 
          }))
        })
      } catch (identityError) {
        Logger.error('AUTH_CALLBACK', 'Failed to get user identities', identityError)
      }
      
      Logger.info('AUTH_CALLBACK', 'Redirecting to dashboard')
      return NextResponse.redirect(`${requestUrl.origin}/dashboard`)
    } else {
      Logger.error('AUTH_CALLBACK', 'No session created despite successful exchange')
      return NextResponse.redirect(`${requestUrl.origin}/login?error=no_session`)
    }
  } catch (error) {
    Logger.error('AUTH_CALLBACK', 'Unexpected error in auth callback', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.redirect(`${requestUrl.origin}/login?error=callback_exception&message=${encodeURIComponent(String(error))}`)
  }
}

async function handleManualGitHubCallback(requestUrl: URL, code: string, state: string) {
  const userId = state.replace('manual_', '')
  
  Logger.info('MANUAL_GITHUB_CALLBACK', 'Processing manual GitHub OAuth', {
    user_id: userId,
    has_code: !!code
  })

  try {
    const supabase = createClient()

    // Verify the user making the request
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user || user.id !== userId) {
      Logger.error('MANUAL_GITHUB_CALLBACK', 'User verification failed', {
        authError,
        userId: user?.id,
        expectedUserId: userId
      })
      return NextResponse.redirect(`${requestUrl.origin}/dashboard?error=github_unauthorized`)
    }

    // Exchange code for GitHub access token
    Logger.info('MANUAL_GITHUB_CALLBACK', 'Exchanging code for GitHub token')
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID!,
        client_secret: process.env.GITHUB_CLIENT_SECRET!,
        code,
      }),
    })

    const tokenData = await tokenResponse.json()
    Logger.info('MANUAL_GITHUB_CALLBACK', 'GitHub token exchange response', {
      has_access_token: !!tokenData.access_token,
      has_error: !!tokenData.error,
      error: tokenData.error
    })

    if (tokenData.error) {
      Logger.error('MANUAL_GITHUB_CALLBACK', 'GitHub token exchange error', tokenData)
      return NextResponse.redirect(`${requestUrl.origin}/dashboard?error=github_token_error`)
    }

    const accessToken = tokenData.access_token

    // Get GitHub user info
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/vnd.github.v3+json',
      },
    })

    const githubUser = await userResponse.json()
    Logger.info('MANUAL_GITHUB_CALLBACK', 'GitHub user info retrieved', {
      login: githubUser.login,
      id: githubUser.id,
      name: githubUser.name
    })

    // Store GitHub data in user metadata
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        github_access_token: accessToken,
        github_username: githubUser.login,
        github_id: githubUser.id,
        github_name: githubUser.name,
        github_avatar_url: githubUser.avatar_url,
        github_connected_at: new Date().toISOString()
      }
    })

    if (updateError) {
      Logger.error('MANUAL_GITHUB_CALLBACK', 'Error updating user metadata', updateError)
      return NextResponse.redirect(`${requestUrl.origin}/dashboard?error=github_metadata_update_error`)
    }

    Logger.info('MANUAL_GITHUB_CALLBACK', 'GitHub connection completed successfully')
    return NextResponse.redirect(`${requestUrl.origin}/dashboard?success=github_connected`)

  } catch (error) {
    Logger.error('MANUAL_GITHUB_CALLBACK', 'Unexpected error', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.redirect(`${requestUrl.origin}/dashboard?error=github_callback_exception`)
  }
}