# Database Migration Guide

## Issue
The application is encountering a database error when trying to store GitHub PR data:
```
Error inserting PRs batch: {
  code: '22003',
  message: 'value "2340852865" is out of range for type integer'
}
```

This happens because GitHub uses 64-bit integers for PR IDs, but the database schema uses 32-bit integers.

## Solution

### Option 1: Run Migration Script (Recommended)
```bash
npm run migrate
```

### Option 2: Manual Migration
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard/projects)
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `supabase/migration.sql`
4. Click **Run** to execute the migration

## What the Migration Does

The migration adds the following fields to the `prs` table:

### GitHub PR ID (Fixed)
- `github_pr_id BIGINT` - Stores GitHub's 64-bit PR IDs correctly

### Enhanced Repository Information
- `repo_full_name TEXT` - Full repository name (owner/repo)
- `repo_owner TEXT` - Repository owner
- `repo_name TEXT` - Repository name
- `repo_description TEXT` - Repository description
- `repo_language TEXT` - Primary programming language
- `repo_stars INTEGER` - Number of stars
- `repo_forks INTEGER` - Number of forks

### Enhanced PR Information
- `pr_additions INTEGER` - Lines added
- `pr_deletions INTEGER` - Lines deleted
- `pr_changed_files INTEGER` - Number of files changed
- `pr_commits INTEGER` - Number of commits
- `pr_comments INTEGER` - Number of comments
- `is_draft BOOLEAN` - Whether PR is a draft
- `pr_closed_at TIMESTAMP` - When PR was closed

### Arrays for Metadata
- `pr_labels TEXT[]` - PR labels
- `pr_assignees TEXT[]` - PR assignees
- `pr_reviewers TEXT[]` - Requested reviewers

### Performance Improvements
- Additional indexes for better query performance
- Updated unique constraints for better data integrity

## After Migration

Once the migration is complete:
1. Your existing PR data will remain intact
2. New PR fetches will include comprehensive repository and PR information
3. The application will be able to store GitHub's 64-bit PR IDs correctly
4. Enhanced analytics and reporting will be available

## Verification

After running the migration, you can verify it worked by:
1. Going to your Supabase Dashboard
2. Navigating to **Table Editor**
3. Checking that the `prs` table has all the new columns
4. Trying to fetch PRs again in the application

The error should be resolved and PR data should store successfully.
