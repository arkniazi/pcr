-- Complete Database Schema for GitHub PR Report Generator
-- Run this entire file in Supabase SQL Editor

-- Create enhanced prs table with comprehensive project information
CREATE TABLE IF NOT EXISTS public.prs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Basic PR information
  repo TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  number INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'open',
  merged_at TIMESTAMP WITH TIME ZONE,
  pr_closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  
  -- Enhanced repository information
  repo_full_name TEXT,
  repo_owner TEXT,
  repo_name TEXT,
  repo_description TEXT,
  repo_language TEXT,
  repo_stars INTEGER,
  repo_forks INTEGER,
  
  -- Enhanced PR metrics
  pr_additions INTEGER,
  pr_deletions INTEGER,
  pr_changed_files INTEGER,
  pr_labels TEXT[],
  pr_assignees TEXT[],
  pr_reviewers TEXT[],
  pr_commits INTEGER,
  pr_comments INTEGER,
  is_draft BOOLEAN DEFAULT FALSE,
  github_pr_id INTEGER,
  
  -- Unique constraint using github_pr_id
  UNIQUE(user_id, github_pr_id)
);

-- Create reports table
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  report_text TEXT NOT NULL,
  pr_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create comprehensive indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prs_user_id ON public.prs(user_id);
CREATE INDEX IF NOT EXISTS idx_prs_created_at ON public.prs(created_at);
CREATE INDEX IF NOT EXISTS idx_prs_state ON public.prs(state);
CREATE INDEX IF NOT EXISTS idx_prs_repo_full_name ON public.prs(repo_full_name);
CREATE INDEX IF NOT EXISTS idx_prs_repo_owner ON public.prs(repo_owner);
CREATE INDEX IF NOT EXISTS idx_prs_repo_language ON public.prs(repo_language);
CREATE INDEX IF NOT EXISTS idx_prs_merged_at ON public.prs(merged_at);
CREATE INDEX IF NOT EXISTS idx_prs_github_pr_id ON public.prs(github_pr_id);
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at);

-- Enable Row Level Security
ALTER TABLE public.prs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for prs table
-- Users can only view their own PRs
CREATE POLICY "Users can view own prs" ON public.prs
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only insert their own PRs
CREATE POLICY "Users can insert own prs" ON public.prs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own PRs
CREATE POLICY "Users can update own prs" ON public.prs
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own PRs
CREATE POLICY "Users can delete own prs" ON public.prs
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for reports table
-- Users can only view their own reports
CREATE POLICY "Users can view own reports" ON public.reports
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only insert their own reports
CREATE POLICY "Users can insert own reports" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own reports
CREATE POLICY "Users can update own reports" ON public.reports
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own reports
CREATE POLICY "Users can delete own reports" ON public.reports
  FOR DELETE USING (auth.uid() = user_id);

-- Create helper function to get GitHub access token from user identities
CREATE OR REPLACE FUNCTION get_github_access_token(user_uuid UUID)
RETURNS TEXT AS $$
DECLARE
  access_token TEXT;
BEGIN
  SELECT identity_data->>'access_token' INTO access_token
  FROM auth.identities
  WHERE user_id = user_uuid AND provider = 'github'
  LIMIT 1;
  
  RETURN access_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get PR statistics for a user
CREATE OR REPLACE FUNCTION get_pr_stats(user_uuid UUID)
RETURNS TABLE(
  total_prs INTEGER,
  merged_prs INTEGER,
  open_prs INTEGER,
  draft_prs INTEGER,
  total_additions INTEGER,
  total_deletions INTEGER,
  languages_used TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_prs,
    COUNT(*) FILTER (WHERE merged_at IS NOT NULL)::INTEGER as merged_prs,
    COUNT(*) FILTER (WHERE state = 'open')::INTEGER as open_prs,
    COUNT(*) FILTER (WHERE is_draft = TRUE)::INTEGER as draft_prs,
    COALESCE(SUM(pr_additions), 0)::INTEGER as total_additions,
    COALESCE(SUM(pr_deletions), 0)::INTEGER as total_deletions,
    array_agg(DISTINCT repo_language) FILTER (WHERE repo_language IS NOT NULL) as languages_used
  FROM public.prs
  WHERE user_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get repository summary for a user
CREATE OR REPLACE FUNCTION get_repo_summary(user_uuid UUID)
RETURNS TABLE(
  repo_full_name TEXT,
  repo_language TEXT,
  pr_count INTEGER,
  total_additions INTEGER,
  total_deletions INTEGER,
  avg_stars NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.repo_full_name,
    p.repo_language,
    COUNT(*)::INTEGER as pr_count,
    COALESCE(SUM(p.pr_additions), 0)::INTEGER as total_additions,
    COALESCE(SUM(p.pr_deletions), 0)::INTEGER as total_deletions,
    AVG(p.repo_stars) as avg_stars
  FROM public.prs p
  WHERE p.user_id = user_uuid
  GROUP BY p.repo_full_name, p.repo_language
  ORDER BY pr_count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;