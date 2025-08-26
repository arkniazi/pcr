import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface PRSummary {
  title: string
  repo: string
  url: string
  summary: string
  technicalImpact: string
  improvements: string
}

export interface PRData {
  title: string
  description: string | null
  repo: string
  url: string
  state: string
  merged_at: string | null
  created_at: string
  // Enhanced repository information
  repo_full_name?: string
  repo_owner?: string
  repo_name?: string
  repo_description?: string
  repo_language?: string
  repo_stars?: number
  repo_forks?: number
  // Enhanced PR information
  pr_additions?: number
  pr_deletions?: number
  pr_changed_files?: number
  pr_commits?: number
  pr_comments?: number
  is_draft?: boolean
  pr_closed_at?: string | null
  // Arrays for metadata
  pr_labels?: string[]
  pr_assignees?: string[]
  pr_reviewers?: string[]
}

export async function summarizePR(pr: PRData): Promise<PRSummary> {
  const prompt = `
Analyze this GitHub pull request and provide a structured summary:

**Pull Request Details:**
- Title: ${pr.title}
- Repository: ${pr.repo_full_name || pr.repo}
- Description: ${pr.description || 'No description provided'}
- State: ${pr.state}
- ${pr.merged_at ? `Merged: ${new Date(pr.merged_at).toLocaleDateString()}` : ''}
- Created: ${new Date(pr.created_at).toLocaleDateString()}
- ${pr.is_draft ? 'Draft PR' : 'Ready for review'}

**Repository Information:**
- Language: ${pr.repo_language || 'Unknown'}
- Stars: ${pr.repo_stars || 'Unknown'}
- Forks: ${pr.repo_forks || 'Unknown'}
- Description: ${pr.repo_description || 'No description'}

**PR Metrics:**
- Lines Added: ${pr.pr_additions || 'Unknown'}
- Lines Deleted: ${pr.pr_deletions || 'Unknown'}
- Files Changed: ${pr.pr_changed_files || 'Unknown'}
- Commits: ${pr.pr_commits || 'Unknown'}
- Comments: ${pr.pr_comments || 'Unknown'}

**Metadata:**
- Labels: ${pr.pr_labels?.join(', ') || 'None'}
- Assignees: ${pr.pr_assignees?.join(', ') || 'None'}
- Reviewers: ${pr.pr_reviewers?.join(', ') || 'None'}

Please provide a JSON response with these fields:
- summary: Brief 2-3 sentence summary of what was implemented/changed
- technicalImpact: 1-2 sentences on the technical significance
- improvements: 1-2 sentences suggesting potential improvements or noting quality aspects

Keep each field concise and professional. Focus on technical details and impact.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a senior software engineer reviewing pull requests. Provide structured, professional analysis in JSON format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 300,
      temperature: 0.2,
    })

    const content = response.choices[0]?.message?.content?.trim()
    
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    // Try to parse as JSON, fallback to structured text
    let parsedResponse
    try {
      parsedResponse = JSON.parse(content)
    } catch {
      // Fallback: create structured response from text
      parsedResponse = {
        summary: content.slice(0, 200) + '...',
        technicalImpact: 'Technical analysis completed.',
        improvements: 'See detailed analysis above.'
      }
    }

    return {
      title: pr.title,
      repo: pr.repo,
      url: pr.url,
      summary: parsedResponse.summary || 'Summary not available',
      technicalImpact: parsedResponse.technicalImpact || 'Impact analysis not available',
      improvements: parsedResponse.improvements || 'No improvements suggested'
    }
  } catch (error) {
    console.error('Error summarizing PR:', error)
    
    // Fallback summary
    return {
      title: pr.title,
      repo: pr.repo,
      url: pr.url,
      summary: `Pull request in ${pr.repo}: ${pr.title}`,
      technicalImpact: 'Technical impact analysis unavailable',
      improvements: 'Analysis could not be completed'
    }
  }
}

export async function generateContributionReport(
  prs: PRData[],
  username: string
): Promise<{ title: string; content: string }> {
  if (prs.length === 0) {
    return {
      title: `Contribution Report - ${username}`,
      content: 'No pull requests found for analysis.'
    }
  }

  const totalPRs = prs.length
  const mergedPRs = prs.filter(pr => pr.merged_at).length
  const openPRs = prs.filter(pr => pr.state === 'open').length
  const draftPRs = prs.filter(pr => pr.is_draft).length
  const repos = [...new Set(prs.map(pr => pr.repo_full_name || pr.repo))].length
  
  // Calculate total impact metrics
  const totalAdditions = prs.reduce((sum, pr) => sum + (pr.pr_additions || 0), 0)
  const totalDeletions = prs.reduce((sum, pr) => sum + (pr.pr_deletions || 0), 0)
  const totalFilesChanged = prs.reduce((sum, pr) => sum + (pr.pr_changed_files || 0), 0)
  const totalCommits = prs.reduce((sum, pr) => sum + (pr.pr_commits || 0), 0)
  const totalComments = prs.reduce((sum, pr) => sum + (pr.pr_comments || 0), 0)
  
  // Get top languages and repositories
  const languages = prs
    .filter(pr => pr.repo_language)
    .reduce((acc, pr) => {
      acc[pr.repo_language!] = (acc[pr.repo_language!] || 0) + 1
      return acc
    }, {} as Record<string, number>)
  
  const topLanguages = Object.entries(languages)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([lang, count]) => `${lang} (${count} PRs)`)
    .join(', ')
  
  const recentPRs = prs.slice(0, Math.min(10, totalPRs))

  // Generate summaries for recent PRs
  console.log(`Generating summaries for ${recentPRs.length} recent PRs...`)
  
  const summaries = await Promise.all(
    recentPRs.map(async (pr, index) => {
      // Add small delay to avoid rate limits
      if (index > 0) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
      return summarizePR(pr)
    })
  )

  const prompt = `
Create a comprehensive contribution report for GitHub user "${username}" based on their pull request activity.

**STATISTICS:**
- Total Pull Requests: ${totalPRs}
- Merged Pull Requests: ${mergedPRs}
- Open Pull Requests: ${openPRs}
- Draft Pull Requests: ${draftPRs}
- Repositories Contributed To: ${repos}
- Merge Success Rate: ${totalPRs > 0 ? Math.round((mergedPRs / totalPRs) * 100) : 0}%

**IMPACT METRICS:**
- Total Lines Added: ${totalAdditions.toLocaleString()}
- Total Lines Deleted: ${totalDeletions.toLocaleString()}
- Total Files Changed: ${totalFilesChanged.toLocaleString()}
- Total Commits: ${totalCommits.toLocaleString()}
- Total Comments: ${totalComments.toLocaleString()}

**TECHNOLOGY FOCUS:**
- Top Programming Languages: ${topLanguages || 'No language data available'}

**RECENT CONTRIBUTIONS ANALYSIS:**
${summaries.map((summary, i) => `
${i + 1}. **${summary.title}** (${summary.repo})
   - Summary: ${summary.summary}
   - Technical Impact: ${summary.technicalImpact}
   - Quality Notes: ${summary.improvements}
`).join('\n')}

Please create a professional contribution report with these sections:

## Executive Summary
Provide a 2-3 sentence overview of the contributor's activity and impact.

## Key Contributions
Highlight the most significant contributions based on the PR analysis.

## Technical Expertise
Identify areas of technical strength and technology focus based on repositories and changes.

## Collaboration & Impact
Assess collaboration patterns, code quality, and overall impact on projects.

## Growth Areas & Recommendations
Suggest areas for continued development and potential focus areas.

## Conclusion
Summarize the contributor's value and potential.

Format the report in clear, professional language suitable for performance reviews or career development discussions.
  `

  try {
    console.log(`Generating comprehensive report for ${username} with ${totalPRs} PRs...`)
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a senior engineering manager writing comprehensive contribution reports. Provide detailed, professional analysis suitable for performance reviews.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.3,
    })

    const content = response.choices[0]?.message?.content?.trim()
    
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    console.log(`Successfully generated report for ${username}`)
    return {
      title: `Contribution Report - ${username} (${totalPRs} PRs)`,
      content
    }
  } catch (error) {
    console.error('Error generating contribution report:', error)
    
    // Enhanced fallback report with more statistics
    const fallbackContent = `
# Contribution Report - ${username}

## Executive Summary
This report analyzes ${totalPRs} pull requests across ${repos} repositories, with ${mergedPRs} merged contributions (${Math.round((mergedPRs / totalPRs) * 100)}% success rate).

## Key Statistics
- Total PRs: ${totalPRs}
- Merged PRs: ${mergedPRs}
- Open PRs: ${openPRs}
- Draft PRs: ${draftPRs}
- Repositories: ${repos}
- Success Rate: ${Math.round((mergedPRs / totalPRs) * 100)}%

## Impact Metrics
- Total Lines Added: ${totalAdditions.toLocaleString()}
- Total Lines Deleted: ${totalDeletions.toLocaleString()}
- Total Files Changed: ${totalFilesChanged.toLocaleString()}
- Total Commits: ${totalCommits.toLocaleString()}
- Total Comments: ${totalComments.toLocaleString()}

## Technology Focus
- Top Programming Languages: ${topLanguages || 'No language data available'}

## Recent Activity
Recent contributions span multiple repositories showing active development participation.

${summaries.slice(0, 5).map((s, i) => `
**${i + 1}. ${s.title}** (${s.repo})
${s.summary}
`).join('\n')}

## Summary
Active contributor with consistent engagement across multiple projects. This is a fallback report due to technical limitations - please regenerate for full AI analysis.
    `

    return {
      title: `Contribution Report - ${username} (${totalPRs} PRs)`,
      content: fallbackContent.trim()
    }
  }
}