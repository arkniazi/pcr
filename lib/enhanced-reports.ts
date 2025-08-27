import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface RepositoryAnalysis {
  repo_name: string
  repo_full_name: string
  repo_description?: string
  repo_language?: string
  repo_stars?: number
  repo_forks?: number
  total_prs: number
  merged_prs: number
  open_prs: number
  draft_prs: number
  total_additions: number
  total_deletions: number
  total_files_changed: number
  total_commits: number
  total_comments: number
  average_pr_size: number
  merge_rate: number
  prs: any[]
  summary: string
  technical_impact: string
  collaboration_patterns: string
  expertise_areas: string
}

export interface OverallExpertise {
  total_repositories: number
  total_prs: number
  total_merged_prs: number
  overall_merge_rate: number
  total_impact: {
    lines_added: number
    lines_deleted: number
    files_changed: number
    commits: number
    comments: number
  }
  technology_stack: Record<string, number>
  architecture_patterns: string[]
  coding_expertise: string[]
  collaboration_skills: string[]
  growth_areas: string[]
}

export interface EnhancedReport {
  title: string
  content: string
  repository_analyses: RepositoryAnalysis[]
  overall_expertise: OverallExpertise
}

export async function analyzeRepository(prs: any[], repoName: string): Promise<RepositoryAnalysis> {
  const repoPRs = prs.filter(pr => (pr.repo_full_name || pr.repo) === repoName)
  
  if (repoPRs.length === 0) {
    throw new Error(`No PRs found for repository: ${repoName}`)
  }

  const samplePR = repoPRs[0]
  
  // Calculate repository statistics
  const total_prs = repoPRs.length
  const merged_prs = repoPRs.filter(pr => pr.merged_at).length
  const open_prs = repoPRs.filter(pr => pr.state === 'open').length
  const draft_prs = repoPRs.filter(pr => pr.is_draft).length
  
  const total_additions = repoPRs.reduce((sum, pr) => sum + (pr.pr_additions || 0), 0)
  const total_deletions = repoPRs.reduce((sum, pr) => sum + (pr.pr_deletions || 0), 0)
  const total_files_changed = repoPRs.reduce((sum, pr) => sum + (pr.pr_changed_files || 0), 0)
  const total_commits = repoPRs.reduce((sum, pr) => sum + (pr.pr_commits || 0), 0)
  const total_comments = repoPRs.reduce((sum, pr) => sum + (pr.pr_comments || 0), 0)
  
  const average_pr_size = total_prs > 0 ? Math.round((total_additions + total_deletions) / total_prs) : 0
  const merge_rate = total_prs > 0 ? (merged_prs / total_prs) * 100 : 0

  // Generate AI analysis for this repository
  const prompt = `
Analyze the contributions to repository "${repoName}" based on the following pull request data:

**Repository Information:**
- Full Name: ${samplePR.repo_full_name || repoName}
- Language: ${samplePR.repo_language || 'Unknown'}
- Stars: ${samplePR.repo_stars || 'Unknown'}
- Forks: ${samplePR.repo_forks || 'Unknown'}
- Description: ${samplePR.repo_description || 'No description'}

**Contribution Statistics:**
- Total PRs: ${total_prs}
- Merged PRs: ${merged_prs}
- Open PRs: ${open_prs}
- Draft PRs: ${draft_prs}
- Merge Rate: ${merge_rate.toFixed(1)}%
- Total Lines Added: ${total_additions.toLocaleString()}
- Total Lines Deleted: ${total_deletions.toLocaleString()}
- Total Files Changed: ${total_files_changed.toLocaleString()}
- Total Commits: ${total_commits.toLocaleString()}
- Total Comments: ${total_comments.toLocaleString()}
- Average PR Size: ${average_pr_size} lines

**Sample PRs:**
${repoPRs.slice(0, 5).map((pr, i) => `
${i + 1}. ${pr.title}
   - State: ${pr.state}${pr.merged_at ? ' (merged)' : ''}
   - Lines: +${pr.pr_additions || 0}/-${pr.pr_deletions || 0}
   - Files: ${pr.pr_changed_files || 0}
   - Labels: ${pr.pr_labels?.join(', ') || 'None'}
   - Draft: ${pr.is_draft ? 'Yes' : 'No'}
`).join('\n')}

Please provide a JSON response with these fields:
- summary: 2-3 sentence overview of contributions to this repository
- technical_impact: 2-3 sentences on technical significance and impact
- collaboration_patterns: 2-3 sentences on collaboration style and team interaction
- expertise_areas: 2-3 sentences on specific technical expertise demonstrated

Focus on the specific context of this repository and the contributor's role within it.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a senior engineering manager analyzing repository-specific contributions. Provide structured, professional analysis in JSON format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 500,
      temperature: 0.3,
    })

    const content = response.choices[0]?.message?.content?.trim()
    
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    let analysis
    try {
      analysis = JSON.parse(content)
    } catch {
      analysis = {
        summary: `Active contributor to ${repoName} with ${total_prs} pull requests.`,
        technical_impact: 'Significant technical contributions across multiple areas.',
        collaboration_patterns: 'Good collaboration with team members and reviewers.',
        expertise_areas: 'Demonstrates expertise in the repository\'s technology stack.'
      }
    }

    return {
      repo_name: samplePR.repo_name || repoName.split('/').pop() || repoName,
      repo_full_name: samplePR.repo_full_name || repoName,
      repo_description: samplePR.repo_description,
      repo_language: samplePR.repo_language,
      repo_stars: samplePR.repo_stars,
      repo_forks: samplePR.repo_forks,
      total_prs,
      merged_prs,
      open_prs,
      draft_prs,
      total_additions,
      total_deletions,
      total_files_changed,
      total_commits,
      total_comments,
      average_pr_size,
      merge_rate,
      prs: repoPRs,
      summary: analysis.summary || 'Repository analysis completed.',
      technical_impact: analysis.technical_impact || 'Technical impact analysis completed.',
      collaboration_patterns: analysis.collaboration_patterns || 'Collaboration analysis completed.',
      expertise_areas: analysis.expertise_areas || 'Expertise analysis completed.'
    }
  } catch (error) {
    console.error(`Error analyzing repository ${repoName}:`, error)
    
    return {
      repo_name: samplePR.repo_name || repoName.split('/').pop() || repoName,
      repo_full_name: samplePR.repo_full_name || repoName,
      repo_description: samplePR.repo_description,
      repo_language: samplePR.repo_language,
      repo_stars: samplePR.repo_stars,
      repo_forks: samplePR.repo_forks,
      total_prs,
      merged_prs,
      open_prs,
      draft_prs,
      total_additions,
      total_deletions,
      total_files_changed,
      total_commits,
      total_comments,
      average_pr_size,
      merge_rate,
      prs: repoPRs,
      summary: `Active contributor to ${repoName} with ${total_prs} pull requests.`,
      technical_impact: 'Technical impact analysis unavailable.',
      collaboration_patterns: 'Collaboration analysis unavailable.',
      expertise_areas: 'Expertise analysis unavailable.'
    }
  }
}

export async function analyzeOverallExpertise(repositoryAnalyses: RepositoryAnalysis[]): Promise<OverallExpertise> {
  const total_repositories = repositoryAnalyses.length
  const total_prs = repositoryAnalyses.reduce((sum, repo) => sum + repo.total_prs, 0)
  const total_merged_prs = repositoryAnalyses.reduce((sum, repo) => sum + repo.merged_prs, 0)
  const overall_merge_rate = total_prs > 0 ? (total_merged_prs / total_prs) * 100 : 0

  const total_impact = {
    lines_added: repositoryAnalyses.reduce((sum, repo) => sum + repo.total_additions, 0),
    lines_deleted: repositoryAnalyses.reduce((sum, repo) => sum + repo.total_deletions, 0),
    files_changed: repositoryAnalyses.reduce((sum, repo) => sum + repo.total_files_changed, 0),
    commits: repositoryAnalyses.reduce((sum, repo) => sum + repo.total_commits, 0),
    comments: repositoryAnalyses.reduce((sum, repo) => sum + repo.total_comments, 0)
  }

  // Analyze technology stack
  const technology_stack: Record<string, number> = {}
  repositoryAnalyses.forEach(repo => {
    if (repo.repo_language) {
      technology_stack[repo.repo_language] = (technology_stack[repo.repo_language] || 0) + repo.total_prs
    }
  })

  // Generate AI analysis for overall expertise
  const prompt = `
Analyze the overall technical expertise and architecture knowledge based on contributions across ${total_repositories} repositories:

**Overall Statistics:**
- Total Repositories: ${total_repositories}
- Total PRs: ${total_prs}
- Merged PRs: ${total_merged_prs}
- Overall Merge Rate: ${overall_merge_rate.toFixed(1)}%
- Total Lines Added: ${total_impact.lines_added.toLocaleString()}
- Total Lines Deleted: ${total_impact.lines_deleted.toLocaleString()}
- Total Files Changed: ${total_impact.files_changed.toLocaleString()}
- Total Commits: ${total_impact.commits.toLocaleString()}
- Total Comments: ${total_impact.comments.toLocaleString()}

**Technology Stack:**
${Object.entries(technology_stack)
  .sort(([,a], [,b]) => b - a)
  .map(([lang, count]) => `- ${lang}: ${count} PRs`)
  .join('\n')}

**Repository Contributions:**
${repositoryAnalyses.map(repo => `
- ${repo.repo_full_name}: ${repo.total_prs} PRs, ${repo.merge_rate.toFixed(1)}% merge rate
  - ${repo.summary}
`).join('\n')}

Please provide a JSON response with these fields:
- architecture_patterns: Array of 3-5 architecture patterns and design principles demonstrated
- coding_expertise: Array of 3-5 specific coding skills and technical competencies
- collaboration_skills: Array of 3-5 collaboration and communication skills demonstrated
- growth_areas: Array of 3-5 areas for continued development and improvement

Focus on identifying patterns across multiple repositories and overall technical maturity.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a senior engineering manager analyzing overall technical expertise across multiple repositories. Provide structured, professional analysis in JSON format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 800,
      temperature: 0.3,
    })

    const content = response.choices[0]?.message?.content?.trim()
    
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    let analysis
    try {
      analysis = JSON.parse(content)
    } catch {
      analysis = {
        architecture_patterns: ['Demonstrates understanding of software architecture principles'],
        coding_expertise: ['Strong coding skills across multiple languages'],
        collaboration_skills: ['Effective collaboration with development teams'],
        growth_areas: ['Continued learning in emerging technologies']
      }
    }

    return {
      total_repositories,
      total_prs,
      total_merged_prs,
      overall_merge_rate,
      total_impact,
      technology_stack,
      architecture_patterns: analysis.architecture_patterns || ['Architecture analysis completed'],
      coding_expertise: analysis.coding_expertise || ['Coding expertise analysis completed'],
      collaboration_skills: analysis.collaboration_skills || ['Collaboration skills analysis completed'],
      growth_areas: analysis.growth_areas || ['Growth areas analysis completed']
    }
  } catch (error) {
    console.error('Error analyzing overall expertise:', error)
    
    return {
      total_repositories,
      total_prs,
      total_merged_prs,
      overall_merge_rate,
      total_impact,
      technology_stack,
      architecture_patterns: ['Architecture analysis unavailable'],
      coding_expertise: ['Coding expertise analysis unavailable'],
      collaboration_skills: ['Collaboration skills analysis unavailable'],
      growth_areas: ['Growth areas analysis unavailable']
    }
  }
}

export async function generateEnhancedReport(prs: any[], username: string): Promise<EnhancedReport> {
  if (prs.length === 0) {
    return {
      title: `Enhanced Contribution Report - ${username}`,
      content: 'No pull requests found for analysis.',
      repository_analyses: [],
      overall_expertise: {
        total_repositories: 0,
        total_prs: 0,
        total_merged_prs: 0,
        overall_merge_rate: 0,
        total_impact: { lines_added: 0, lines_deleted: 0, files_changed: 0, commits: 0, comments: 0 },
        technology_stack: {},
        architecture_patterns: [],
        coding_expertise: [],
        collaboration_skills: [],
        growth_areas: []
      }
    }
  }

  console.log(`Generating enhanced report for ${username} with ${prs.length} PRs across multiple repositories...`)

  // Group PRs by repository
  const repos = [...new Set(prs.map(pr => pr.repo_full_name || pr.repo))]
  console.log(`Found ${repos.length} repositories: ${repos.join(', ')}`)

  // Analyze each repository
  const repository_analyses: RepositoryAnalysis[] = []
  for (const repo of repos) {
    try {
      console.log(`Analyzing repository: ${repo}`)
      const analysis = await analyzeRepository(prs, repo)
      repository_analyses.push(analysis)
      
      // Add delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 1000))
    } catch (error) {
      console.error(`Error analyzing repository ${repo}:`, error)
    }
  }

  // Analyze overall expertise
  console.log('Analyzing overall expertise...')
  const overall_expertise = await analyzeOverallExpertise(repository_analyses)

  // Generate comprehensive report content
  const content = generateReportContent(repository_analyses, overall_expertise, username)

  return {
    title: `Enhanced Contribution Report - ${username} (${overall_expertise.total_prs} PRs across ${overall_expertise.total_repositories} repositories)`,
    content,
    repository_analyses,
    overall_expertise
  }
}

function generateReportContent(repository_analyses: RepositoryAnalysis[], overall_expertise: OverallExpertise, username: string): string {
  return `
# Enhanced Contribution Report - ${username}

## Executive Summary
This comprehensive report analyzes ${overall_expertise.total_prs} pull requests across ${overall_expertise.total_repositories} repositories, demonstrating significant technical contributions and collaboration skills. With an overall merge rate of ${overall_expertise.overall_merge_rate.toFixed(1)}%, the contributor shows consistent code quality and team integration.

## Overall Impact Metrics
- **Total Repositories**: ${overall_expertise.total_repositories}
- **Total Pull Requests**: ${overall_expertise.total_prs}
- **Merged Pull Requests**: ${overall_expertise.total_merged_prs}
- **Overall Merge Rate**: ${overall_expertise.overall_merge_rate.toFixed(1)}%
- **Total Lines Added**: ${overall_expertise.total_impact.lines_added.toLocaleString()}
- **Total Lines Deleted**: ${overall_expertise.total_impact.lines_deleted.toLocaleString()}
- **Total Files Changed**: ${overall_expertise.total_impact.files_changed.toLocaleString()}
- **Total Commits**: ${overall_expertise.total_impact.commits.toLocaleString()}
- **Total Comments**: ${overall_expertise.total_impact.comments.toLocaleString()}

## Technology Stack
${Object.entries(overall_expertise.technology_stack)
  .sort(([,a], [,b]) => b - a)
  .map(([lang, count]) => `- **${lang}**: ${count} PRs`)
  .join('\n')}

## Repository-Specific Analysis

${repository_analyses.map((repo, index) => `
### ${index + 1}. ${repo.repo_full_name}

**Repository Overview:**
- Language: ${repo.repo_language || 'Unknown'}
- Stars: ${repo.repo_stars?.toLocaleString() || 'Unknown'}
- Forks: ${repo.repo_forks?.toLocaleString() || 'Unknown'}
- Description: ${repo.repo_description || 'No description available'}

**Contribution Statistics:**
- Total PRs: ${repo.total_prs}
- Merged PRs: ${repo.merged_prs}
- Open PRs: ${repo.open_prs}
- Draft PRs: ${repo.draft_prs}
- Merge Rate: ${repo.merge_rate.toFixed(1)}%
- Total Lines Added: ${repo.total_additions.toLocaleString()}
- Total Lines Deleted: ${repo.total_deletions.toLocaleString()}
- Total Files Changed: ${repo.total_files_changed.toLocaleString()}
- Average PR Size: ${repo.average_pr_size} lines

**Analysis:**
- **Summary**: ${repo.summary}
- **Technical Impact**: ${repo.technical_impact}
- **Collaboration Patterns**: ${repo.collaboration_patterns}
- **Expertise Areas**: ${repo.expertise_areas}
`).join('\n')}

## Overall Technical Expertise

### Architecture & Design Patterns
${overall_expertise.architecture_patterns.map(pattern => `- ${pattern}`).join('\n')}

### Coding Expertise
${overall_expertise.coding_expertise.map(expertise => `- ${expertise}`).join('\n')}

### Collaboration Skills
${overall_expertise.collaboration_skills.map(skill => `- ${skill}`).join('\n')}

### Growth Areas & Recommendations
${overall_expertise.growth_areas.map(area => `- ${area}`).join('\n')}

## Conclusion
${username} demonstrates strong technical capabilities across multiple repositories and technologies. The consistent merge rates and comprehensive contributions indicate both technical proficiency and effective collaboration skills. The diverse repository portfolio shows adaptability and willingness to work across different codebases and technology stacks.

This report provides a foundation for performance reviews, career development discussions, and technical competency assessments.
  `.trim()
}
