import { createClient } from '@/lib/supabase/server'
import { GitHubClient } from '@/lib/github'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    console.log('=== GITHUB FETCH PRS START ===')
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.error('Fetch PRs auth error:', authError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('User ID:', user.id)

    // Check for GitHub token in user metadata first (from manual OAuth)
    let githubToken = user.user_metadata?.github_access_token
    let githubUsername = user.user_metadata?.github_username
    
    if (githubToken && githubUsername) {
      console.log('GitHub token found in user metadata')
    } else {
      // Fallback: Check user identities for Supabase-linked GitHub
      console.log('No GitHub data in metadata, checking identities...')
      const { data: { identities }, error: identityError } = await supabase.auth.getUserIdentities()
      console.log('User identities:', identities?.map(i => ({ provider: i.provider, id: i.id })))
      
      if (identityError) {
        console.error('Error getting identities:', identityError)
        return NextResponse.json({ error: 'Failed to check GitHub connection' }, { status: 500 })
      }

      // Find GitHub identity
      const githubIdentity = identities?.find(identity => identity.provider === 'github')
      
      if (!githubIdentity) {
        console.error('No GitHub connection found anywhere')
        return NextResponse.json({ 
          error: 'GitHub account not connected. Please connect your GitHub account first.' 
        }, { status: 400 })
      }

      // Try to get token from identity or session
      githubToken = githubIdentity.access_token
      
      if (!githubToken) {
        console.log('No token in identity, checking session provider token')
        const { data: { session } } = await supabase.auth.getSession()
        githubToken = session?.provider_token
      }

      if (!githubToken) {
        console.error('No GitHub token found for PR fetching')
        return NextResponse.json({ 
          error: 'GitHub account connected but no access token found. Please reconnect your GitHub account.' 
        }, { status: 400 })
      }
    }

    console.log('GitHub token found, starting PR fetch for user:', githubUsername || 'unknown')

    console.log('GitHub token found, starting PR fetch...')

    const githubClient = new GitHubClient(githubToken)
    
    // Get GitHub username - use from metadata if available, otherwise fetch from API
    if (!githubUsername) {
      console.log('No username in metadata, fetching from GitHub API...')
      try {
        const githubUser = await githubClient.getUser()
        githubUsername = githubUser.login
      } catch (error) {
        console.error('Error fetching GitHub user:', error)
        return NextResponse.json({ 
          error: 'Failed to fetch GitHub user info. Please reconnect your GitHub account.' 
        }, { status: 400 })
      }
    }
    
    console.log('Using GitHub username for PR fetch:', githubUsername)
    
    // Fetch all PRs for the user
    let allPRs
    try {
      allPRs = await githubClient.getAllPullRequests(githubUsername)
    } catch (error) {
      console.error('Error fetching PRs:', error)
      return NextResponse.json({ 
        error: 'Failed to fetch pull requests from GitHub.' 
      }, { status: 500 })
    }

    if (allPRs.length === 0) {
      return NextResponse.json({
        success: true,
        count: 0,
        message: 'No pull requests found for your account.',
      })
    }

    // Transform PRs for database storage with enhanced project information
    const prData = allPRs.map(pr => ({
      user_id: user.id,
      repo: pr.repository.full_name,
      title: pr.title,
      description: pr.body || null,
      url: pr.html_url,
      number: pr.number,
      state: pr.state,
      merged_at: pr.merged_at,
      created_at: pr.created_at,
      updated_at: pr.updated_at,
      // Enhanced project information
      repo_full_name: pr.repository.full_name,
      repo_owner: pr.repository.owner.login,
      repo_name: pr.repository.name,
      repo_description: pr.repository.description,
      repo_language: pr.repository.language,
      repo_stars: pr.repository.stargazers_count,
      repo_forks: pr.repository.forks_count,
      // Enhanced PR information (if available)
      pr_additions: pr.additions || null,
      pr_deletions: pr.deletions || null,
      pr_changed_files: pr.changed_files || null,
      pr_labels: pr.labels?.map(label => label.name) || null,
      pr_assignees: pr.assignees?.map(assignee => assignee.login) || null,
      pr_reviewers: pr.requested_reviewers?.map(reviewer => reviewer.login) || null,
      pr_commits: pr.commits || null,
      pr_comments: pr.comments || null,
      is_draft: pr.draft || false,
      github_pr_id: pr.id,
      pr_closed_at: pr.closed_at || null,
    }))

    console.log(`Transformed ${prData.length} PRs with enhanced project data`)

    // Delete existing PRs for this user to avoid duplicates
    await supabase
      .from('prs')
      .delete()
      .eq('user_id', user.id)

    // Insert new PRs in batches to handle large datasets
    const batchSize = 1000
    let insertedCount = 0

    for (let i = 0; i < prData.length; i += batchSize) {
      const batch = prData.slice(i, i + batchSize)
      
      const { error: insertError } = await supabase
        .from('prs')
        .insert(batch)
      console.log('Inserted PRs batch:', batch)
      if (insertError) {
        console.error('Error inserting PRs batch:', insertError)
        // Continue with other batches even if one fails
      } else {
        insertedCount += batch.length
      }
    }

    return NextResponse.json({
      success: true,
      count: insertedCount,
      total: allPRs.length,
      message: `Successfully fetched and stored ${insertedCount} pull requests.`,
    })
  } catch (error) {
    console.error('Error in fetch-prs route:', error)
    return NextResponse.json({ 
      error: 'Internal server error while fetching pull requests.' 
    }, { status: 500 })
  }
}