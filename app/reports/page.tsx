import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/header'
import { ReportsGrid } from '@/components/reports/reports-grid'
import { GenerateReportCard } from '@/components/reports/generate-report-card'

export default async function ReportsPage() {
  const user = await requireAuth()
  const supabase = createClient()

  // Get all reports
  const { data: reports } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // Get GitHub connection and PR count
  const { data: githubAccount } = await supabase
    .from('github_accounts')
    .select('username')
    .eq('user_id', user.id)
    .single()

  const { count: prCount } = await supabase
    .from('prs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const hasGitHubConnection = !!githubAccount
  const hasPRs = (prCount || 0) > 0

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} />
      
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Contribution Reports</h1>
            <p className="mt-2 text-gray-600">
              View and manage your AI-generated contribution reports
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <GenerateReportCard 
                hasGitHubConnection={hasGitHubConnection}
                hasPRs={hasPRs}
                prCount={prCount || 0}
              />
            </div>
            
            <div className="lg:col-span-3">
              <ReportsGrid reports={reports || []} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}