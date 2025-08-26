'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Download, Share, Calendar, BarChart3, Copy } from 'lucide-react'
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

interface ReportViewerProps {
  report: Report
}

export function ReportViewer({ report }: ReportViewerProps) {
  const [isCopying, setIsCopying] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleCopyToClipboard = async () => {
    setIsCopying(true)
    try {
      await navigator.clipboard.writeText(report.report_text)
      toast({
        title: 'Copied',
        description: 'Report content copied to clipboard',
      })
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to copy to clipboard',
      })
    } finally {
      setIsCopying(false)
    }
  }

  const handleDownload = () => {
    const blob = new Blob([report.report_text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `contribution-report-${report.id.slice(0, 8)}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: 'Downloaded',
      description: 'Report downloaded successfully',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/reports">
          <Button variant="ghost" className="flex items-center space-x-2">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Reports</span>
          </Button>
        </Link>
        
        <div className="flex items-center space-x-2">
          <Button
            onClick={handleCopyToClipboard}
            disabled={isCopying}
            variant="outline"
            size="sm"
          >
            {isCopying ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
          <Button onClick={handleDownload} variant="outline" size="sm">
            <Download className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">
            {report.title || `Contribution Report ${report.id.slice(0, 8)}`}
          </CardTitle>
          <CardDescription className="flex items-center space-x-6">
            <span className="flex items-center space-x-1">
              <BarChart3 className="w-4 h-4" />
              <span>{report.pr_count} Pull Requests Analyzed</span>
            </span>
            <span className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>Generated {new Date(report.created_at).toLocaleDateString()}</span>
            </span>
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="prose prose-gray max-w-none">
            <div className="whitespace-pre-wrap text-gray-900 leading-relaxed">
              {report.report_text}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-blue-900">How to use this report</h3>
              <ul className="mt-2 text-sm text-blue-800 space-y-1">
                <li>• Perfect for performance reviews and 1:1 meetings</li>
                <li>• Share with managers to highlight your contributions</li>
                <li>• Use insights for professional development planning</li>
                <li>• Update your resume and LinkedIn with key achievements</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}