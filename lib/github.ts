export interface GitHubPR {
  id: number
  number: number
  title: string
  body: string | null
  html_url: string
  created_at: string
  updated_at: string
  merged_at: string | null
  closed_at: string | null
  state: 'open' | 'closed'
  draft: boolean
  additions?: number
  deletions?: number
  changed_files?: number
  commits?: number
  comments?: number
  labels?: Array<{
    name: string
    color: string
  }>
  assignees?: Array<{
    login: string
  }>
  requested_reviewers?: Array<{
    login: string
  }>
  repository: {
    id: number
    full_name: string
    name: string
    description: string | null
    language: string | null
    stargazers_count: number
    forks_count: number
    owner: {
      login: string
    }
  }
}

export interface GitHubUser {
  login: string
  avatar_url: string
  name: string | null
  email: string | null
  public_repos: number
  followers: number
  following: number
  bio: string | null
  location: string | null
  company: string | null
}

export class GitHubClient {
  constructor(private accessToken: string) {}

  async getUser(): Promise<GitHubUser> {
    console.log('GitHubClient: Fetching user info...')
    const response = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'PR-Report-App/1.0',
      },
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('GitHub API error response:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: errorData
      })
      throw new Error(`GitHub API error: ${response.status} ${response.statusText} - ${errorData}`)
    }

    const data = await response.json()
    console.log('GitHub user data received:', { 
      login: data.login, 
      id: data.id,
      email: data.email 
    })
    return data
  }

  async getPullRequests(
    username: string, 
    page = 1, 
    perPage = 100
  ): Promise<{ items: GitHubPR[]; hasMore: boolean }> {
    // Use GitHub Search API to find PRs authored by the user
    const searchQuery = `author:${username}+type:pr`
    const url = `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}&page=${page}&per_page=${perPage}&sort=created&order=desc`
    
    console.log(`Searching GitHub PRs: ${url}`)
    console.log(`Search query: ${searchQuery}`)
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'PR-Report-App/1.0',
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`GitHub Search API error: ${response.status} ${response.statusText}`)
      console.error(`Error response: ${errorText}`)
      throw new Error(`GitHub API error: ${response.status} ${response.statusText} - ${errorText}`)
    }

    const data = await response.json()
    console.log(`GitHub search results: ${data.total_count} total PRs found, ${data.items.length} items in this page`)

    if (data.items.length > 0) {
      console.log('Sample PR:', {
        title: data.items[0].title,
        url: data.items[0].html_url,
        repository: data.items[0].repository_url
      })
    }
    
    // Transform the search results to match our GitHubPR interface
    const transformedItems = data.items.map((item: any) => {
      // Extract repository info from repository_url (e.g. https://api.github.com/repos/owner/repo)
      const repoUrlParts = item.repository_url.split('/')
      const owner = repoUrlParts[repoUrlParts.length - 2]
      const name = repoUrlParts[repoUrlParts.length - 1]
      
      return {
        id: item.id,
        number: item.number,
        title: item.title,
        body: item.body,
        html_url: item.html_url,
        created_at: item.created_at,
        updated_at: item.updated_at,
        merged_at: item.pull_request?.merged_at || null,
        closed_at: item.closed_at || null,
        state: item.state,
        draft: item.draft || false,
        repository: {
          id: 0, // Will be filled by detailed fetch if needed
          full_name: `${owner}/${name}`,
          name: name,
          description: null, // Will be filled by detailed fetch if needed
          language: null, // Will be filled by detailed fetch if needed
          stargazers_count: 0, // Will be filled by detailed fetch if needed
          forks_count: 0, // Will be filled by detailed fetch if needed
          owner: {
            login: owner,
          }
        }
      }
    })

    console.log(`Transformed ${transformedItems.length} PRs`)
    return {
      items: transformedItems,
      hasMore: data.items.length === perPage
    }
  }

  async getAllPullRequests(username: string, maxPages = 10): Promise<GitHubPR[]> {
    console.log(`Starting to fetch all PRs for user: ${username}`)
    let allPRs: GitHubPR[] = []
    let page = 1
    const perPage = 100

    // Try multiple search strategies to find PRs
    const searchStrategies = [
      `author:${username} type:pr`,
      `author:${username} is:pr`,
      `involves:${username} type:pr`,
    ]

    for (const strategy of searchStrategies) {
      console.log(`Trying search strategy: ${strategy}`)
      
      try {
        // Reset for each strategy
        page = 1
        let strategyPRs: GitHubPR[] = []

        while (page <= maxPages) {
          const searchQuery = strategy
          const url = `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}&page=${page}&per_page=${perPage}&sort=created&order=desc`
          
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${this.accessToken}`,
              Accept: 'application/vnd.github.v3+json',
              'User-Agent': 'PR-Report-App/1.0',
            },
          })

          if (!response.ok) {
            console.error(`Search failed for strategy "${strategy}":`, response.status, response.statusText)
            break
          }

          const data = await response.json()
          console.log(`Strategy "${strategy}" found: ${data.total_count} total PRs, ${data.items.length} in this page`)

          if (data.items.length === 0) {
            break
          }

          // Transform and add to strategy PRs
          const transformedItems = data.items.map((item: any) => {
            const repoUrlParts = item.repository_url.split('/')
            const owner = repoUrlParts[repoUrlParts.length - 2]
            const name = repoUrlParts[repoUrlParts.length - 1]
            
            return {
              id: item.id,
              number: item.number,
              title: item.title,
              body: item.body,
              html_url: item.html_url,
              created_at: item.created_at,
              updated_at: item.updated_at,
              merged_at: item.pull_request?.merged_at || null,
              closed_at: item.closed_at || null,
              state: item.state,
              draft: item.draft || false,
              repository: {
                id: 0,
                full_name: `${owner}/${name}`,
                name: name,
                description: null,
                language: null,
                stargazers_count: 0,
                forks_count: 0,
                owner: { login: owner },
              }
            }
          })

          strategyPRs = [...strategyPRs, ...transformedItems]

          if (data.items.length < perPage) {
            break
          }

          page++
          await new Promise(resolve => setTimeout(resolve, 500))
        }

        // If this strategy found PRs, use them
        if (strategyPRs.length > 0) {
          console.log(`Successfully found ${strategyPRs.length} PRs with strategy: ${strategy}`)
          allPRs = strategyPRs
          break // Use the first strategy that works
        }

      } catch (error) {
        console.error(`Error with search strategy "${strategy}":`, error)
        continue
      }
    }

    console.log(`Final result: Found ${allPRs.length} PRs total`)

    // Remove duplicates based on PR ID
    const uniquePRs = allPRs.filter((pr, index, self) => 
      index === self.findIndex(p => p.id === pr.id)
    )

    console.log(`After deduplication: ${uniquePRs.length} unique PRs`)
    return uniquePRs
  }

  async getDetailedPullRequest(owner: string, repo: string, prNumber: number): Promise<GitHubPR | null> {
    try {
      console.log(`Fetching detailed PR: ${owner}/${repo}#${prNumber}`)
      
      // Fetch PR details
      const prResponse = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'PR-Report-App/1.0',
          },
        }
      )

      if (!prResponse.ok) {
        console.error(`Failed to fetch PR details: ${prResponse.status} ${prResponse.statusText}`)
        return null
      }

      const pr = await prResponse.json()
      
      // Also fetch repository details for comprehensive info
      const repoResponse = await fetch(
        `https://api.github.com/repos/${owner}/${repo}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'PR-Report-App/1.0',
          },
        }
      )

      let repositoryData = pr.base?.repo || {}
      if (repoResponse.ok) {
        const repoData = await repoResponse.json()
        repositoryData = {
          ...repositoryData,
          description: repoData.description,
          language: repoData.language,
          stargazers_count: repoData.stargazers_count,
          forks_count: repoData.forks_count,
        }
      }

      return {
        id: pr.id,
        number: pr.number,
        title: pr.title,
        body: pr.body,
        html_url: pr.html_url,
        created_at: pr.created_at,
        updated_at: pr.updated_at,
        merged_at: pr.merged_at,
        closed_at: pr.closed_at,
        state: pr.state,
        draft: pr.draft || false,
        additions: pr.additions,
        deletions: pr.deletions,
        changed_files: pr.changed_files,
        commits: pr.commits,
        comments: pr.comments,
        labels: pr.labels?.map((label: any) => ({
          name: label.name,
          color: label.color,
        })),
        assignees: pr.assignees?.map((assignee: any) => ({
          login: assignee.login,
        })),
        requested_reviewers: pr.requested_reviewers?.map((reviewer: any) => ({
          login: reviewer.login,
        })),
        repository: {
          id: repositoryData.id || 0,
          full_name: repositoryData.full_name || `${owner}/${repo}`,
          name: repositoryData.name || repo,
          description: repositoryData.description,
          language: repositoryData.language,
          stargazers_count: repositoryData.stargazers_count || 0,
          forks_count: repositoryData.forks_count || 0,
          owner: {
            login: repositoryData.owner?.login || owner,
          },
        },
      }
    } catch (error) {
      console.error(`Error fetching detailed PR ${owner}/${repo}#${prNumber}:`, error)
      return null
    }
  }

  async getRateLimit(): Promise<any> {
    const response = await fetch('https://api.github.com/rate_limit', {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'PR-Report-App/1.0',
      },
    })

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.statusText}`)
    }

    return response.json()
  }
}