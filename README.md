# GitHub PR Report Generator

A Next.js 14 application that generates AI-powered comprehensive reports from your GitHub pull requests using OpenAI and Supabase.

## ✨ Features

- **🔐 Dual OAuth Authentication**: Google login + GitHub account linking via Supabase Auth
- **🔗 GitHub Integration**: Automated PR fetching with pagination support
- **🤖 AI-Powered Reports**: GPT-4 generated contribution analysis and insights
- **📊 Analytics Dashboard**: Real-time stats and PR overview
- **🎨 Modern UI**: Responsive design with Tailwind CSS and shadcn/ui
- **🗄️ Secure Database**: Supabase PostgreSQL with Row-Level Security
- **🚀 Production Ready**: Optimized for Vercel deployment

## 🏗️ Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Authentication**: Supabase Auth with Google + GitHub OAuth
- **Database**: Supabase PostgreSQL with RLS
- **AI**: OpenAI GPT-4 for report generation
- **GitHub**: GitHub REST API for PR fetching
- **Deployment**: Vercel

## 🚀 Quick Start

### 1. Clone and Install

\`\`\`bash
git clone <your-repo-url>
cd github-pr-report
npm install
\`\`\`

### 2. Environment Setup

Copy the environment file and configure:

\`\`\`bash
cp .env.example .env.local
\`\`\`

Fill in your environment variables:

\`\`\`env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# App Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
\`\`\`

### 3. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL from `supabase/schema.sql` in your Supabase SQL editor
3. Configure OAuth providers:
   - **Google OAuth**: Add credentials in Auth → Settings
   - **GitHub OAuth**: Add credentials in Auth → Settings
   - Set redirect URLs: `http://localhost:3000/auth/callback`

### 4. OpenAI Setup

1. Get API key from [OpenAI Platform](https://platform.openai.com)
2. Ensure you have sufficient credits for GPT-4 usage
3. Add the key to your `.env.local` file

### 5. Run Development Server

\`\`\`bash
npm run dev
\`\`\`

Visit [http://localhost:3000](http://localhost:3000)

## 📱 How It Works

### User Flow

1. **Sign In**: Users log in with Google OAuth
2. **Connect GitHub**: Link GitHub account for PR access
3. **Sync PRs**: Fetch all pull requests via GitHub API
4. **Generate Reports**: AI analyzes PRs and creates comprehensive reports
5. **View Reports**: Browse and manage generated reports

### Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Next.js App  │    │    Supabase      │    │     OpenAI      │
│                 │    │                  │    │                 │
│  • Dashboard    │◄──►│  • Auth          │    │  • GPT-4        │
│  • Reports      │    │  • Database      │    │  • Analysis     │
│  • API Routes   │    │  • RLS Policies  │    │  • Reports      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌──────────────────┐
│  GitHub API     │    │     Vercel       │
│                 │    │                  │
│  • PR Fetching  │    │  • Deployment    │
│  • User Data    │    │  • Edge Runtime  │
│  • Pagination   │    │  • Analytics     │
└─────────────────┘    └──────────────────┘
```

## 🗄️ Database Schema

### Tables

- **`prs`**: Stores pull request data with user isolation
- **`reports`**: Stores AI-generated reports
- **`auth.users`**: Managed by Supabase (user accounts)
- **`auth.identities`**: Managed by Supabase (OAuth connections)

### Security

- **Row-Level Security (RLS)** enabled on all user tables
- Users can only access their own data
- GitHub tokens stored securely in Supabase
- OpenAI API keys never exposed to client

## 🔌 API Endpoints

### GitHub Integration
- `POST /api/github/connect` - Link GitHub account
- `POST /api/github/fetch-prs` - Sync pull requests
- `GET /api/github/status` - Check connection status

### Report Management
- `POST /api/reports/generate` - Generate AI report
- `GET /api/reports/list` - List user reports
- `DELETE /api/reports/list?id=X` - Delete report
- `GET /api/reports/[id]` - Get specific report

## 🚀 Deployment

### Deploy to Vercel

1. **Connect Repository**
   ```bash
   vercel --prod
   ```

2. **Environment Variables**
   Set all environment variables in Vercel dashboard

3. **Domain Configuration**
   Update Supabase Auth URLs with your production domain

### Production Checklist

- [ ] Environment variables configured
- [ ] Supabase RLS policies active
- [ ] OAuth providers configured with production URLs
- [ ] OpenAI API key active with sufficient credits
- [ ] Domain configured in Supabase Auth settings

## 📊 Features Deep Dive

### AI Report Generation

The system uses a two-phase approach:

1. **Individual PR Analysis**: Each PR is analyzed for:
   - Technical summary of changes
   - Impact assessment
   - Quality evaluation

2. **Comprehensive Report**: GPT-4 creates a structured report with:
   - Executive summary
   - Key contributions highlight
   - Technical expertise areas
   - Collaboration patterns
   - Growth recommendations

### GitHub Integration

- **Comprehensive PR Fetching**: Uses GitHub Search API for efficient querying
- **Pagination Support**: Handles large PR histories
- **Rate Limit Handling**: Built-in delays and error recovery
- **Data Transformation**: Normalizes GitHub data for database storage

### Security & Privacy

- **Zero Trust Architecture**: All data access controlled by RLS
- **Secure Token Management**: GitHub tokens encrypted in Supabase
- **API Key Protection**: OpenAI keys never exposed to client
- **User Data Isolation**: Complete separation between users

## 🛠️ Development

### Project Structure

```
github-pr-report/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── auth/              # Auth callbacks
│   ├── dashboard/         # Main dashboard
│   ├── login/             # Login page
│   └── reports/           # Reports management
├── components/            # React components
│   ├── ui/                # shadcn/ui components
│   ├── auth/              # Authentication forms
│   └── dashboard/         # Dashboard components
├── lib/                   # Utilities and configs
│   ├── supabase/          # Database clients
│   ├── auth.ts            # Auth utilities
│   ├── github.ts          # GitHub API client
│   └── openai.ts          # OpenAI integration
├── supabase/              # Database schema
└── middleware.ts          # Auth middleware
```

### Development Commands

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run lint       # Run ESLint
npm run type-check # TypeScript validation
```

## 🔧 Troubleshooting

### Common Issues

**Authentication Problems**
- Verify Supabase URLs are correct
- Check OAuth app configurations
- Ensure redirect URLs match exactly

**GitHub Connection Issues**
- Verify GitHub OAuth app setup
- Check token permissions and scopes
- Ensure GitHub API rate limits aren't exceeded

**Report Generation Failures**
- Verify OpenAI API key is valid
- Check available credits and usage limits
- Ensure PRs are synced before generating reports

**Database Issues**
- Verify RLS policies are properly configured
- Check Supabase connection strings
- Ensure database schema is up to date

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For issues and feature requests, please use the GitHub Issues tab.