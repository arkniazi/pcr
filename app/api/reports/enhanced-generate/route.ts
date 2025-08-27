import { createClient } from '@/lib/supabase/server'
import { generateEnhancedReport } from '@/lib/enhanced-reports'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get GitHub username from user metadata or use a fallback
    let githubUsername = user.user_metadata?.github_username || 'unknown-user'
    
    // If not in metadata, try to get from stored PRs
    if (githubUsername === 'unknown-user') {
      const { data: samplePR } = await supabase
        .from('prs')
        .select('repo_owner')
        .eq('user_id', user.id)
        .limit(1)
        .single()
      
      if (samplePR?.repo_owner) {
        githubUsername = samplePR.repo_owner
      }
    }

    // Get all PRs for the user from database with enhanced data
    const { data: prs, error: prError } = await supabase
      .from('prs')
      .select(`
        title, description, repo, url, state, merged_at, created_at,
        repo_full_name, repo_owner, repo_name, repo_description, repo_language, repo_stars, repo_forks,
        pr_additions, pr_deletions, pr_changed_files, pr_commits, pr_comments, is_draft, pr_closed_at,
        pr_labels, pr_assignees, pr_reviewers
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (prError) {
      console.error('Error fetching PRs:', prError)
      return NextResponse.json({ error: 'Failed to fetch pull requests' }, { status: 500 })
    }

    if (!prs || prs.length === 0) {
      return NextResponse.json({ 
        error: 'No pull requests found. Please sync your PRs first.' 
      }, { status: 400 })
    }

    console.log(`Generating enhanced report for ${githubUsername} with ${prs.length} PRs...`)
    
    // Debug: Log sample PR data to verify we have enhanced information
    if (prs.length > 0) {
      const samplePR = prs[0]
      console.log('Sample PR data for enhanced report generation:', {
        title: samplePR.title,
        repo: samplePR.repo_full_name || samplePR.repo,
        language: samplePR.repo_language,
        additions: samplePR.pr_additions,
        deletions: samplePR.pr_deletions,
        files_changed: samplePR.pr_changed_files,
        labels: samplePR.pr_labels,
        is_draft: samplePR.is_draft
      })
    }

    // Generate the enhanced report using the new system
    const enhancedReport = await generateEnhancedReport(prs, githubUsername)

    // Store the main report in database
    const { data: report, error: reportError } = await supabase
      .from('reports')
      .insert({
        user_id: user.id,
        title: enhancedReport.title,
        report_text: enhancedReport.content,
        pr_count: prs.length,
      })
      .select()
      .single()

    if (reportError) {
      console.error('Error storing report:', reportError)
      return NextResponse.json({ error: 'Failed to store report' }, { status: 500 })
    }

    // Store repository analyses in a separate table (if it exists)
    try {
      // Check if enhanced_reports table exists, if not, we'll just return the data
      const { data: repoAnalyses, error: repoError } = await supabase
        .from('enhanced_reports')
        .insert({
          report_id: report.id,
          user_id: user.id,
          repository_analyses: enhancedReport.repository_analyses,
          overall_expertise: enhancedReport.overall_expertise,
          created_at: new Date().toISOString()
        })
        .select()
        .single()

      if (repoError) {
        console.log('Enhanced reports table not available, storing data in response only')
      }
    } catch (error) {
      console.log('Enhanced reports table not available, storing data in response only')
    }

    return NextResponse.json({
      success: true,
      report_id: report.id,
      title: enhancedReport.title,
      pr_count: prs.length,
      repository_count: enhancedReport.overall_expertise.total_repositories,
      message: 'Enhanced report generated successfully',
      repository_analyses: enhancedReport.repository_analyses,
      overall_expertise: enhancedReport.overall_expertise,
      report_content: enhancedReport.content
    })
  } catch (error) {
    console.error('Error generating enhanced report:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
