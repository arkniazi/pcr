-- Enhanced PRs table with all GitHub data fields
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  
  -- GitHub PR ID (64-bit integer)
  github_pr_id BIGINT,
  
  -- Enhanced repository information
  repo_full_name TEXT,
  repo_owner TEXT,
  repo_name TEXT,
  repo_description TEXT,
  repo_language TEXT,
  repo_stars INTEGER DEFAULT 0,
  repo_forks INTEGER DEFAULT 0,
  
  -- Enhanced PR information
  pr_additions INTEGER,
  pr_deletions INTEGER,
  pr_changed_files INTEGER,
  pr_commits INTEGER,
  pr_comments INTEGER,
  is_draft BOOLEAN DEFAULT false,
  pr_closed_at TIMESTAMP WITH TIME ZONE,
  
  -- Arrays for labels, assignees, reviewers
  pr_labels TEXT[],
  pr_assignees TEXT[],
  pr_reviewers TEXT[],
  
  UNIQUE(user_id, repo, number)
);

-- Create reports table (unchanged)
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  report_text TEXT NOT NULL,
  pr_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prs_user_id ON public.prs(user_id);
CREATE INDEX IF NOT EXISTS idx_prs_created_at ON public.prs(created_at);
CREATE INDEX IF NOT EXISTS idx_prs_state ON public.prs(state);
CREATE INDEX IF NOT EXISTS idx_prs_github_id ON public.prs(github_pr_id);
CREATE INDEX IF NOT EXISTS idx_prs_repo ON public.prs(repo);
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

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create updated_at triggers
CREATE TRIGGER handle_updated_at_prs
    BEFORE UPDATE ON public.prs
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_reports
    BEFORE UPDATE ON public.reports
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Create a function to get user's GitHub access token
CREATE OR REPLACE FUNCTION public.get_github_access_token(user_uuid UUID)
RETURNS TEXT AS $$
DECLARE
    access_token TEXT;
BEGIN
    SELECT provider_token INTO access_token
    FROM auth.identities
    WHERE user_id = user_uuid
    AND provider = 'github'
    AND provider_token IS NOT NULL
    ORDER BY created_at DESC
    LIMIT 1;
    
    RETURN access_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_github_access_token(UUID) TO authenticated;

-- Create a view for user stats
CREATE OR REPLACE VIEW public.user_stats AS
SELECT 
    u.id as user_id,
    u.email,
    u.created_at as user_created_at,
    COALESCE(pr_stats.total_prs, 0) as total_prs,
    COALESCE(pr_stats.merged_prs, 0) as merged_prs,
    COALESCE(pr_stats.open_prs, 0) as open_prs,
    COALESCE(report_stats.total_reports, 0) as total_reports,
    pr_stats.latest_pr_date,
    report_stats.latest_report_date
FROM auth.users u
LEFT JOIN (
    SELECT 
        user_id,
        COUNT(*) as total_prs,
        COUNT(*) FILTER (WHERE merged_at IS NOT NULL) as merged_prs,
        COUNT(*) FILTER (WHERE state = 'open') as open_prs,
        MAX(created_at) as latest_pr_date
    FROM public.prs
    GROUP BY user_id
) pr_stats ON u.id = pr_stats.user_id
LEFT JOIN (
    SELECT 
        user_id,
        COUNT(*) as total_reports,
        MAX(created_at) as latest_report_date
    FROM public.reports
    GROUP BY user_id
) report_stats ON u.id = report_stats.user_id;

-- Enable RLS on the view (users can only see their own stats)
ALTER VIEW public.user_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own stats" ON public.user_stats
  FOR SELECT USING (auth.uid() = user_id);