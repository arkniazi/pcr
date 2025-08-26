-- Migration script to add missing fields to existing prs table
-- Run this in your Supabase SQL editor to fix the data type error

-- Add GitHub PR ID field (BIGINT for 64-bit GitHub IDs)
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS github_pr_id BIGINT;

-- Add enhanced repository information fields
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_full_name TEXT;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_owner TEXT;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_name TEXT;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_description TEXT;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_language TEXT;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_stars INTEGER DEFAULT 0;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS repo_forks INTEGER DEFAULT 0;

-- Add enhanced PR information fields
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_additions INTEGER;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_deletions INTEGER;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_changed_files INTEGER;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_commits INTEGER;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_comments INTEGER;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS is_draft BOOLEAN DEFAULT false;
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_closed_at TIMESTAMP WITH TIME ZONE;

-- Add array fields for labels, assignees, reviewers
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_labels TEXT[];
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_assignees TEXT[];
ALTER TABLE public.prs ADD COLUMN IF NOT EXISTS pr_reviewers TEXT[];

-- Create additional indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prs_github_id ON public.prs(github_pr_id);
CREATE INDEX IF NOT EXISTS idx_prs_repo_full_name ON public.prs(repo_full_name);
CREATE INDEX IF NOT EXISTS idx_prs_repo_owner ON public.prs(repo_owner);
CREATE INDEX IF NOT EXISTS idx_prs_repo_language ON public.prs(repo_language);
CREATE INDEX IF NOT EXISTS idx_prs_merged_at ON public.prs(merged_at);

-- Update the unique constraint to use github_pr_id instead of number for better uniqueness
-- First drop the existing constraint if it exists
ALTER TABLE public.prs DROP CONSTRAINT IF EXISTS prs_user_id_repo_number_key;

-- Add new unique constraint using github_pr_id
ALTER TABLE public.prs ADD CONSTRAINT prs_user_id_github_pr_id_key UNIQUE(user_id, github_pr_id);

-- Add fallback unique constraint for cases where github_pr_id might be null
ALTER TABLE public.prs ADD CONSTRAINT prs_user_id_repo_number_fallback_key UNIQUE(user_id, repo, number);
