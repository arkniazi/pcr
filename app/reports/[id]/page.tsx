import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard/header'
import { ReportViewer } from '@/components/reports/report-viewer'

interface ReportPageProps {
  params: { id: string }
}

export default async function ReportPage({ params }: ReportPageProps) {
  const user = await requireAuth()
  const supabase = createClient()

  const { data: report, error } = await supabase
    .from('reports')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (error || !report) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} />
      
      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <ReportViewer report={report} />
      </main>
    </div>
  )
}