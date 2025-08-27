# Enhanced PR Fetching System

## Overview
The enhanced PR fetching system now captures ALL your GitHub contributions, including pull requests from organizations, repositories where you're a collaborator, and various types of involvement beyond just authorship.

## What's New

### 🎯 **Comprehensive Coverage**
- **Personal Repositories**: PRs from repositories you own
- **Organization Repositories**: PRs from organizations you're a member of
- **Collaborator Repositories**: PRs from repositories where you're a collaborator
- **All Involvement Types**: Not just authorship, but all ways you contribute

### 🔍 **Enhanced Search Strategies**

#### **User-Specific Searches**
- `author:username type:pr` - PRs you authored
- `author:username is:pr` - PRs you authored (alternative syntax)
- `involves:username type:pr` - PRs where you're involved
- `assignee:username type:pr` - PRs assigned to you
- `review-requested:username type:pr` - PRs where you're requested as reviewer
- `commenter:username type:pr` - PRs where you've commented
- `user:username type:pr` - PRs in repositories you have access to

#### **Organization-Specific Searches**
For each organization you're a member of:
- `org:orgname author:username type:pr`
- `org:orgname involves:username type:pr`
- `org:orgname assignee:username type:pr`
- `org:orgname review-requested:username type:pr`
- `org:orgname commenter:username type:pr`

#### **Repository-Specific Searches**
- Direct repository API calls for repositories where you're a collaborator
- Fetches all PRs and filters for your involvement

## How It Works

### 1. **Organization Discovery**
```typescript
// Fetch user's organizations
const orgResponse = await fetch('https://api.github.com/user/orgs')
const organizations = orgs.map(org => org.login)
```

### 2. **Multi-Strategy Search**
The system tries multiple search strategies and combines results:
- Collects PRs from all strategies instead of stopping at the first one
- Removes duplicates based on PR ID
- Handles rate limiting with built-in delays

### 3. **Repository-Level Fetching**
For repositories where you're a collaborator:
```typescript
// Fetch all PRs from specific repository
const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=all`)

// Filter for user involvement
const userPRs = pulls.filter(pull => 
  pull.user?.login === username ||
  pull.assignees?.some(assignee => assignee.login === username) ||
  pull.requested_reviewers?.some(reviewer => reviewer.login === username)
)
```

### 4. **Comprehensive Data Collection**
Each PR includes:
- **Basic Info**: Title, description, URL, state, dates
- **Repository Context**: Language, stars, forks, description
- **Impact Metrics**: Lines added/deleted, files changed, commits, comments
- **Collaboration Data**: Labels, assignees, reviewers, draft status

## Types of Contributions Captured

### ✅ **Direct Contributions**
- PRs you authored
- PRs you created
- PRs you submitted

### ✅ **Team Involvement**
- PRs assigned to you
- PRs where you're requested as reviewer
- PRs where you've provided feedback
- PRs where you've commented

### ✅ **Organization Work**
- PRs in organization repositories
- PRs across different teams
- Cross-project contributions

### ✅ **Collaboration**
- PRs in repositories where you're a collaborator
- Open source contributions
- Community projects

## Example Search Queries

### For a user "john-doe" in organization "acme-corp":

**Personal Contributions:**
```
author:john-doe type:pr
involves:john-doe type:pr
assignee:john-doe type:pr
review-requested:john-doe type:pr
commenter:john-doe type:pr
```

**Organization Contributions:**
```
org:acme-corp author:john-doe type:pr
org:acme-corp involves:john-doe type:pr
org:acme-corp assignee:john-doe type:pr
org:acme-corp review-requested:john-doe type:pr
org:acme-corp commenter:john-doe type:pr
```

## Benefits

### 📊 **Complete Picture**
- No missing contributions from organizations
- Captures all types of involvement
- Comprehensive repository coverage

### 🏢 **Professional Context**
- Organization-specific analysis
- Team collaboration patterns
- Cross-project impact assessment

### 🔍 **Detailed Insights**
- Repository popularity context
- Technology stack diversity
- Collaboration patterns across projects

### 📈 **Career Development**
- Complete contribution history
- Organization-specific achievements
- Team leadership evidence

## Rate Limiting & Performance

### **Built-in Safeguards**
- 500ms delays between search strategies
- 1000ms delays between repository fetches
- Limited to first 10 collaborator repositories
- Graceful error handling

### **Optimization**
- Deduplication of PRs across strategies
- Efficient API usage
- Caching of organization data
- Progressive loading

## Example Output

```
Starting to fetch all PRs for user: john-doe
Found 3 organizations: acme-corp, open-source-org, side-project-org

Trying search strategy: author:john-doe type:pr
Strategy "author:john-doe type:pr" found: 45 total PRs, 45 in this page
Successfully found 45 PRs with strategy: author:john-doe type:pr

Trying search strategy: involves:john-doe type:pr
Strategy "involves:john-doe type:pr" found: 67 total PRs, 67 in this page
Successfully found 67 PRs with strategy: involves:john-doe type:pr

Trying search strategy: org:acme-corp author:john-doe type:pr
Strategy "org:acme-corp author:john-doe type:pr" found: 23 total PRs, 23 in this page
Successfully found 23 PRs with strategy: org:acme-corp author:john-doe type:pr

Fetching PRs from collaborator repositories...
Found 15 repositories where user is a collaborator
Found 8 PRs in collaborator/repo-1
Found 12 PRs in collaborator/repo-2

Final result: Found 155 PRs total
After deduplication: 142 unique PRs
```

## Migration Notes

### **Database Impact**
- More PRs will be stored
- Enhanced repository information
- Better organization context

### **Performance Considerations**
- Longer fetch times due to comprehensive search
- More API calls to GitHub
- Larger data storage requirements

### **User Experience**
- More comprehensive reports
- Better organization-specific insights
- Complete contribution history

## Troubleshooting

### **Common Issues**

**Rate Limiting:**
- System includes built-in delays
- Reduces search strategies if needed
- Graceful degradation

**Organization Access:**
- Requires proper GitHub permissions
- Falls back to user repositories only
- Logs access issues

**Repository Permissions:**
- Only fetches accessible repositories
- Respects GitHub privacy settings
- Handles permission errors gracefully

The enhanced PR fetching system ensures you capture ALL your GitHub contributions, providing the most comprehensive analysis for your reports.
