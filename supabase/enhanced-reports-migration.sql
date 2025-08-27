-- Migration to add enhanced reports table for storing detailed repository analyses
-- Run this in your Supabase SQL editor

-- Create enhanced_reports table
CREATE TABLE IF NOT EXISTS public.enhanced_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  repository_analyses JSONB NOT NULL,
  overall_expertise JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_enhanced_reports_report_id ON public.enhanced_reports(report_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_reports_user_id ON public.enhanced_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_reports_created_at ON public.enhanced_reports(created_at);

-- Enable Row Level Security
ALTER TABLE public.enhanced_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for enhanced_reports table
-- Users can only view their own enhanced reports
CREATE POLICY "Users can view own enhanced reports" ON public.enhanced_reports
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only insert their own enhanced reports
CREATE POLICY "Users can insert own enhanced reports" ON public.enhanced_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own enhanced reports
CREATE POLICY "Users can update own enhanced reports" ON public.enhanced_reports
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own enhanced reports
CREATE POLICY "Users can delete own enhanced reports" ON public.enhanced_reports
  FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger for enhanced_reports
CREATE TRIGGER handle_updated_at_enhanced_reports
    BEFORE UPDATE ON public.enhanced_reports
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Add some useful functions for querying enhanced report data

-- Function to get repository analysis for a specific report
CREATE OR REPLACE FUNCTION public.get_repository_analysis(report_uuid UUID)
RETURNS JSONB AS $$
DECLARE
    analysis JSONB;
BEGIN
    SELECT repository_analyses INTO analysis
    FROM public.enhanced_reports
    WHERE report_id = report_uuid
    AND user_id = auth.uid();
    
    RETURN analysis;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get overall expertise for a specific report
CREATE OR REPLACE FUNCTION public.get_overall_expertise(report_uuid UUID)
RETURNS JSONB AS $$
DECLARE
    expertise JSONB;
BEGIN
    SELECT overall_expertise INTO expertise
    FROM public.enhanced_reports
    WHERE report_id = report_uuid
    AND user_id = auth.uid();
    
    RETURN expertise;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_repository_analysis(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_overall_expertise(UUID) TO authenticated;
