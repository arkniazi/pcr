'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Eye, Trash2, Calendar, BarChart3 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Report {
  id: string
  title: string | null
  report_text: string
  pr_count: number
  created_at: string
  updated_at: string
}

interface ReportsGridProps {
  reports: Report[]
}

export function ReportsGrid({ reports }: ReportsGridProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()

  const handleDelete = async (reportId: string) => {
    setDeletingId(reportId)
    try {
      const response = await fetch(`/api/reports/list?id=${reportId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Report deleted successfully',
        })
        router.refresh()
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: data.error || 'Failed to delete report',
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred',
      })
    } finally {
      setDeletingId(null)
    }
  }

  if (reports.length === 0) {
    return (
      <Card>
        <CardContent className="pt-16 pb-16">
          <div className="text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reports yet</h3>
            <p className="text-gray-600 mb-6">
              Generate your first contribution report to get started
            </p>
            <div className="space-y-2 text-sm text-gray-500">
              <p>1. Connect your GitHub account</p>
              <p>2. Sync your pull requests</p>
              <p>3. Generate an AI-powered report</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {reports.map((report) => (
        <Card key={report.id} className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg line-clamp-2">
                  {report.title || `Report ${report.id.slice(0, 8)}`}
                </CardTitle>
                <CardDescription className="flex items-center space-x-4 mt-2">
                  <span className="flex items-center space-x-1">
                    <BarChart3 className="w-4 h-4" />
                    <span>{report.pr_count} PRs</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(report.created_at).toLocaleDateString()}</span>
                  </span>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 line-clamp-3">
                {report.report_text.substring(0, 200)}...
              </p>
              
              <div className="flex items-center justify-between">
                <Link href={`/reports/${report.id}`}>
                  <Button size="sm" className="flex items-center space-x-2">
                    <Eye className="w-4 h-4" />
                    <span>View Report</span>
                  </Button>
                </Link>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(report.id)}
                  disabled={deletingId === report.id}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {deletingId === report.id ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-red-600" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}