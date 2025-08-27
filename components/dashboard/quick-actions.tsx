'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, FileText, Loader2, BarChart3 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { useRouter } from 'next/navigation'

export function QuickActions() {
  const [isFetching, setIsFetching] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isGeneratingEnhanced, setIsGeneratingEnhanced] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleFetchPRs = async () => {
    setIsFetching(true)
    try {
      const response = await fetch('/api/github/fetch-prs', { method: 'POST' })
      const data = await response.json()
      
      if (response.ok) {
        toast({
          title: 'Success',
          description: data.message,
        })
        router.refresh()
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: data.error || 'Failed to fetch pull requests',
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred',
      })
    } finally {
      setIsFetching(false)
    }
  }

  const handleGenerateReport = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/reports/generate', { method: 'POST' })
      const data = await response.json()
      
      if (response.ok) {
        toast({
          title: 'Success',
          description: data.message,
        })
        router.push('/reports')
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: data.error || 'Failed to generate report',
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred',
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateEnhancedReport = async () => {
    setIsGeneratingEnhanced(true)
    try {
      const response = await fetch('/api/reports/enhanced-generate', { method: 'POST' })
      const data = await response.json()
      
      if (response.ok) {
        toast({
          title: 'Enhanced Report Generated',
          description: `Analyzed ${data.repository_count} repositories with ${data.pr_count} PRs`,
        })
        router.push('/reports')
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: data.error || 'Failed to generate enhanced report',
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred',
      })
    } finally {
      setIsGeneratingEnhanced(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Manage your pull requests and generate reports
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Button
            onClick={handleFetchPRs}
            disabled={isFetching}
            className="h-auto p-4 flex flex-col items-center space-y-2"
            variant="outline"
          >
            {isFetching ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Download className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-medium">
                {isFetching ? 'Syncing...' : 'Sync PRs'}
              </div>
              <div className="text-xs text-muted-foreground">
                Fetch latest pull requests
              </div>
            </div>
          </Button>

          <Button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="h-auto p-4 flex flex-col items-center space-y-2"
          >
            {isGenerating ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <FileText className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-medium">
                {isGenerating ? 'Generating...' : 'Generate Report'}
              </div>
              <div className="text-xs text-blue-100">
                AI-powered analysis
              </div>
            </div>
          </Button>

          <Button
            onClick={handleGenerateEnhancedReport}
            disabled={isGeneratingEnhanced}
            className="h-auto p-4 flex flex-col items-center space-y-2"
            variant="default"
          >
            {isGeneratingEnhanced ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <BarChart3 className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-medium">
                {isGeneratingEnhanced ? 'Generating...' : 'Enhanced Report'}
              </div>
              <div className="text-xs text-blue-100">
                Repository-specific analysis
              </div>
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}