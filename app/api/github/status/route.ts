import { createClient } from '@/lib/supabase/server'
import { GitHubClient } from '@/lib/github'
import { NextRequest, NextResponse } from 'next/server'
import { Logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    Logger.info('GITHUB_STATUS', 'GitHub status check started')
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      Logger.error('GITHUB_STATUS', 'Authentication error', authError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    Logger.info('GITHUB_STATUS', 'User authenticated', {
      user_id: user.id,
      email: user.email,
      metadata_keys: Object.keys(user.user_metadata || {})
    })

    // Check if user has GitHub data in metadata (from manual OAuth)
    if (user.user_metadata?.github_access_token) {
      Logger.info('GITHUB_STATUS', 'GitHub connection found in metadata')
      
      const githubToken = user.user_metadata.github_access_token
      const githubUsername = user.user_metadata.github_username
      const githubAvatarUrl = user.user_metadata.github_avatar_url
      const githubName = user.user_metadata.github_name

      // Get PR count from database
      Logger.info('GITHUB_STATUS', 'Getting PR count from database')
      const { count: prCount, error: dbError } = await supabase
        .from('prs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      if (dbError) {
        Logger.error('GITHUB_STATUS', 'Database error getting PR count', dbError)
      }

      const result = {
        connected: true,
        username: githubUsername,
        avatar_url: githubAvatarUrl,
        name: githubName,
        public_repos: null, // We don't store this in metadata
        pr_count: prCount || 0,
      }

      Logger.info('GITHUB_STATUS', 'GitHub status from metadata', result)
      return NextResponse.json(result)
    }

    // Fallback: Check user identities for Supabase-linked GitHub
    const { data: { identities }, error: identityError } = await supabase.auth.getUserIdentities()
    
    Logger.info('GITHUB_STATUS', 'No metadata GitHub, checking identities', {
      identities: identities?.map(i => ({ provider: i.provider, id: i.id, created_at: i.created_at })),
      identity_error: identityError
    })

    // Find GitHub identity
    const githubIdentity = identities?.find(identity => identity.provider === 'github')
    
    if (!githubIdentity) {
      Logger.info('GITHUB_STATUS', 'No GitHub connection found anywhere')
      return NextResponse.json({
        connected: false,
        username: null,
        avatar_url: null,
        pr_count: 0,
      })
    }

    // Try multiple ways to get the GitHub token
    let githubToken = user.user_metadata?.github_access_token || githubIdentity.access_token
    
    // If not found, try session provider token
    if (!githubToken) {
      Logger.info('GITHUB_STATUS', 'No token in metadata or identity, checking session provider token')
      const { data: { session } } = await supabase.auth.getSession()
      githubToken = session?.provider_token
    }

    Logger.info('GITHUB_STATUS', 'GitHub token search results', {
      identity_id: githubIdentity.id,
      has_metadata_token: !!user.user_metadata?.github_access_token,
      has_identity_token: !!githubIdentity.access_token,
      has_session_token: !!githubToken,
      github_username_in_metadata: user.user_metadata?.github_username,
      created_at: githubIdentity.created_at
    })

    if (!githubToken) {
      Logger.error('GITHUB_STATUS', 'No GitHub access token found anywhere', {
        metadata_keys: Object.keys(user.user_metadata || {}),
        identity_data: githubIdentity.identity_data
      })
      return NextResponse.json({
        connected: false,
        username: null,
        avatar_url: null,
        pr_count: 0,
        error: 'GitHub connection exists but no access token found. Please reconnect GitHub.',
        needs_reconnect: true
      })
    }

    // Get GitHub user info
    let githubUser = null
    try {
      Logger.info('GITHUB_STATUS', 'Testing GitHub API connection with token')
      const githubClient = new GitHubClient(githubToken)
      githubUser = await githubClient.getUser()
      Logger.info('GITHUB_STATUS', 'GitHub user retrieved successfully', {
        login: githubUser.login,
        id: githubUser.id,
        name: githubUser.name,
        email: githubUser.email
      })
    } catch (error) {
      Logger.error('GITHUB_STATUS', 'GitHub API error', {
        message: error.message,
        status: error.status,
        response: error.response?.data,
        stack: error.stack
      })
      return NextResponse.json({
        connected: false,
        username: null,
        avatar_url: null,
        pr_count: 0,
        error: `GitHub API Error: ${error.message}`
      })
    }

    // Get PR count from database
    Logger.info('GITHUB_STATUS', 'Getting PR count from database')
    const { count: prCount, error: dbError } = await supabase
      .from('prs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    if (dbError) {
      Logger.error('GITHUB_STATUS', 'Database error getting PR count', dbError)
    }

    const result = {
      connected: true,
      username: githubUser.login,
      avatar_url: githubUser.avatar_url,
      name: githubUser.name,
      public_repos: githubUser.public_repos,
      pr_count: prCount || 0,
    }

    Logger.info('GITHUB_STATUS', 'GitHub status check completed successfully', result)
    return NextResponse.json(result)
  } catch (error) {
    Logger.error('GITHUB_STATUS', 'Unexpected error in status check', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 })
  }
}