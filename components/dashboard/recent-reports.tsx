import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { FileText, Eye } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface Report {
  id: string
  title: string | null
  pr_count: number
  created_at: string
}

interface RecentReportsProps {
  reports: Report[]
}

export function RecentReports({ reports }: RecentReportsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <FileText className="w-5 h-5" />
          <span>Recent Reports</span>
        </CardTitle>
        <CardDescription>
          Your latest AI-generated contribution reports
        </CardDescription>
      </CardHeader>
      <CardContent>
        {reports.length === 0 ? (
          <div className="text-center py-6">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">No reports yet</p>
            <p className="text-sm text-gray-500">
              Generate your first report to get started
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div key={report.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium text-sm line-clamp-1">
                    {report.title || `Report ${report.id.slice(0, 8)}`}
                  </h4>
                  <div className="flex items-center space-x-3 text-xs text-gray-500 mt-1">
                    <span>{report.pr_count} PRs</span>
                    <span>{formatDistanceToNow(new Date(report.created_at), { addSuffix: true })}</span>
                  </div>
                </div>
                <Link href={`/reports/${report.id}`}>
                  <Button size="sm" variant="ghost">
                    <Eye className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            ))}
            {reports.length > 0 && (
              <div className="pt-2 border-t">
                <Link href="/reports">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Reports
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}