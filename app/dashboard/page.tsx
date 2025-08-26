import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/header'
import { UserProfile } from '@/components/dashboard/user-profile'
import { GitHubConnection } from '@/components/dashboard/github-connection'
import { PRStats } from '@/components/dashboard/pr-stats'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { RecentReports } from '@/components/dashboard/recent-reports'

async function getGitHubStatus(userId: string) {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/github/status`, {
      headers: {
        'Cache-Control': 'no-cache',
      },
    })
    
    if (response.ok) {
      return await response.json()
    }
  } catch (error) {
    console.error('Error fetching GitHub status:', error)
  }
  
  return {
    connected: false,
    username: null,
    avatar_url: null,
    pr_count: 0,
  }
}

export default async function Dashboard() {
  const user = await requireAuth()
  const supabase = createClient()

  // Get user stats and recent reports in parallel
  const [userStats, recentReports] = await Promise.all([
    supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('reports')
      .select('id, title, pr_count, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(3)
  ])

  // Get GitHub status (this should ideally be done server-side)
  const githubStatus = {
    connected: false,
    username: null,
    avatar_url: null,
    pr_count: userStats.data?.total_prs || 0,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} />
      
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="mt-2 text-gray-600">
              Manage your GitHub connections and generate AI-powered contribution reports
            </p>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <UserProfile user={user} stats={userStats.data} />
              <GitHubConnection />
              <PRStats stats={userStats.data} />
              <QuickActions />
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-6">
              <RecentReports reports={recentReports.data || []} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}