const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function testReportGeneration() {
  try {
    console.log('🧪 Testing Report Generation...')
    
    // Get a sample user
    const { data: users, error: userError } = await supabase
      .from('auth.users')
      .select('id, email')
      .limit(1)
    
    if (userError || !users || users.length === 0) {
      console.error('No users found:', userError)
      return
    }
    
    const user = users[0]
    console.log(`Testing with user: ${user.email}`)
    
    // Check if user has PRs
    const { data: prs, error: prError } = await supabase
      .from('prs')
      .select(`
        title, description, repo, url, state, merged_at, created_at,
        repo_full_name, repo_owner, repo_name, repo_description, repo_language, repo_stars, repo_forks,
        pr_additions, pr_deletions, pr_changed_files, pr_commits, pr_comments, is_draft, pr_closed_at,
        pr_labels, pr_assignees, pr_reviewers
      `)
      .eq('user_id', user.id)
      .limit(5)
    
    if (prError) {
      console.error('Error fetching PRs:', prError)
      return
    }
    
    if (!prs || prs.length === 0) {
      console.log('No PRs found for user')
      return
    }
    
    console.log(`Found ${prs.length} PRs for testing`)
    
    // Log sample PR data
    const samplePR = prs[0]
    console.log('\n📊 Sample PR Data:')
    console.log('- Title:', samplePR.title)
    console.log('- Repository:', samplePR.repo_full_name || samplePR.repo)
    console.log('- Language:', samplePR.repo_language)
    console.log('- Additions:', samplePR.pr_additions)
    console.log('- Deletions:', samplePR.pr_deletions)
    console.log('- Files Changed:', samplePR.pr_changed_files)
    console.log('- Labels:', samplePR.pr_labels)
    console.log('- Is Draft:', samplePR.is_draft)
    
    // Test the report generation API
    console.log('\n🚀 Testing Report Generation API...')
    
    const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/reports/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`
      }
    })
    
    if (response.ok) {
      const result = await response.json()
      console.log('✅ Report generation successful!')
      console.log('- Report ID:', result.report_id)
      console.log('- Title:', result.title)
      console.log('- PR Count:', result.pr_count)
    } else {
      const error = await response.text()
      console.error('❌ Report generation failed:', error)
    }
    
  } catch (error) {
    console.error('Test failed:', error)
  }
}

testReportGeneration()
