# Deployment Guide

This guide will walk you through deploying the GitHub Contribution Report app to production.

## Prerequisites

- Node.js 18+ installed
- Supabase account
- OpenAI API account
- Vercel account (recommended) or any Next.js compatible hosting
- GitHub account for OAuth setup

## Step 1: Supabase Setup

### 1.1 Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be fully initialized
3. Note down your project URL and anon key from the API settings

### 1.2 Database Setup

1. Go to the SQL Editor in your Supabase dashboard
2. Copy the entire content from `supabase/schema.sql`
3. Paste and execute the SQL to create all tables and policies

### 1.3 Authentication Setup

1. Go to Authentication → Settings → Auth Providers
2. Enable Google OAuth provider
3. Add your Google OAuth credentials:
   - Client ID and Client Secret from Google Cloud Console
   - Authorized redirect URI: `https://your-project.supabase.co/auth/v1/callback`

### 1.4 Production URL Configuration

1. Go to Authentication → URL Configuration
2. Set Site URL to your production domain (e.g., `https://your-app.vercel.app`)
3. Add your domain to Additional Redirect URLs

## Step 2: Google OAuth Setup

### 2.1 Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing one
3. Enable the Google+ API

### 2.2 Configure OAuth Consent Screen

1. Go to APIs & Services → OAuth consent screen
2. Choose External user type
3. Fill in required app information:
   - App name: "GitHub Contribution Report"
   - User support email
   - Developer contact information

### 2.3 Create OAuth Credentials

1. Go to APIs & Services → Credentials
2. Create OAuth 2.0 Client ID
3. Choose Web application
4. Add authorized redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback`
   - `http://localhost:3000/auth/callback` (for development)

## Step 3: OpenAI Setup

1. Create an account at [OpenAI](https://platform.openai.com)
2. Add credits to your account (GPT-4 usage required)
3. Create an API key in the API keys section
4. Store the API key securely

## Step 4: Vercel Deployment

### 4.1 Import Project

1. Connect your GitHub repository to Vercel
2. Import the project
3. Choose Next.js as the framework preset

### 4.2 Environment Variables

Add the following environment variables in Vercel:

\`\`\`
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=sk-your-openai-api-key
NEXTAUTH_SECRET=your-random-secret-string
\`\`\`

### 4.3 Deploy

1. Click Deploy
2. Wait for the build to complete
3. Test your deployment

## Step 5: DNS and Domain Setup (Optional)

### 5.1 Custom Domain

1. Add your custom domain in Vercel dashboard
2. Configure DNS records as instructed
3. Update Supabase Auth URLs with your custom domain

### 5.2 SSL Certificate

- Vercel automatically provides SSL certificates
- Ensure HTTPS is enforced

## Step 6: Post-Deployment Configuration

### 6.1 Update Supabase Settings

1. Update Site URL in Supabase Auth to your production URL
2. Add production domain to Additional Redirect URLs
3. Test authentication flow

### 6.2 Test Core Features

1. **Authentication**: Sign up/sign in with Google
2. **GitHub Connection**: Connect a GitHub account
3. **PR Syncing**: Fetch pull requests
4. **Report Generation**: Generate and view reports

### 6.3 Monitor Performance

1. Check Vercel Analytics for performance metrics
2. Monitor OpenAI API usage and costs
3. Monitor Supabase database usage

## Step 7: Security Checklist

- [ ] All environment variables are properly set
- [ ] Supabase RLS policies are enabled
- [ ] Google OAuth is configured with correct redirect URIs
- [ ] HTTPS is enforced
- [ ] API keys are not exposed in client-side code
- [ ] Rate limiting is implemented where needed

## Troubleshooting

### Common Issues

**Build Failures**
- Check that all environment variables are set
- Ensure TypeScript errors are resolved
- Verify all dependencies are properly installed

**Authentication Issues**
- Verify Google OAuth configuration
- Check Supabase Auth settings
- Ensure redirect URIs match exactly

**Database Connection Issues**
- Check Supabase connection string
- Verify RLS policies are set up correctly
- Ensure database schema is properly created

**API Failures**
- Verify OpenAI API key is valid and has credits
- Check GitHub token permissions
- Monitor API rate limits

## Monitoring and Maintenance

### Performance Monitoring

1. **Vercel Analytics**: Monitor Core Web Vitals
2. **Supabase Dashboard**: Track database performance
3. **OpenAI Usage**: Monitor API costs and usage

### Regular Maintenance

1. **Security Updates**: Keep dependencies updated
2. **Database Cleanup**: Archive old reports if needed
3. **Cost Monitoring**: Track OpenAI and Supabase costs
4. **User Feedback**: Monitor error reports and user issues

## Scaling Considerations

### Database Scaling

- Monitor Supabase database usage
- Consider upgrading Supabase plan for higher usage
- Implement data archiving for old reports

### API Rate Limiting

- Implement proper rate limiting for API endpoints
- Consider caching for frequently accessed data
- Monitor GitHub API rate limits

### Cost Optimization

- Monitor OpenAI token usage
- Implement report caching to reduce API calls
- Consider batch processing for multiple reports

## Support and Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [OpenAI API Documentation](https://platform.openai.com/docs)

For issues specific to this application, check the main README.md file or create an issue in the GitHub repository.