'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Github, Download, AlertCircle } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { useRouter } from 'next/navigation'

interface GenerateReportCardProps {
  hasGitHubConnection: boolean
  hasPRs: boolean
  prCount: number
}

export function GenerateReportCard({ 
  hasGitHubConnection, 
  hasPRs, 
  prCount 
}: GenerateReportCardProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleGenerateReport = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/reports/generate', {
        method: 'POST',
      })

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

  const canGenerateReport = hasGitHubConnection && hasPRs

  return (
    <Card className="sticky top-8">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <FileText className="w-5 h-5" />
          <span>Generate Report</span>
        </CardTitle>
        <CardDescription>
          Create a comprehensive AI-powered analysis of your contributions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${hasGitHubConnection ? 'bg-green-500' : 'bg-gray-300'}`} />
            <span className={`text-sm ${hasGitHubConnection ? 'text-green-700' : 'text-gray-500'}`}>
              GitHub Connected
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${hasPRs ? 'bg-green-500' : 'bg-gray-300'}`} />
            <span className={`text-sm ${hasPRs ? 'text-green-700' : 'text-gray-500'}`}>
              Pull Requests ({prCount})
            </span>
          </div>
        </div>

        {canGenerateReport ? (
          <Button 
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-white" />
                Generating Report...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Generate New Report
              </>
            )}
          </Button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start space-x-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-amber-700">
                <p className="font-medium mb-1">Setup Required</p>
                {!hasGitHubConnection ? (
                  <p>Connect your GitHub account first</p>
                ) : !hasPRs ? (
                  <p>Sync your pull requests to generate reports</p>
                ) : null}
              </div>
            </div>
            
            <Button 
              onClick={() => router.push('/dashboard')}
              variant="outline"
              className="w-full"
            >
              <Github className="mr-2 h-4 w-4" />
              Go to Dashboard
            </Button>
          </div>
        )}

        <div className="pt-4 border-t text-xs text-gray-500 space-y-1">
          <p>• Reports analyze your PR titles, descriptions, and patterns</p>
          <p>• Powered by OpenAI for intelligent insights</p>
          <p>• Perfect for performance reviews and portfolios</p>
        </div>
      </CardContent>
    </Card>
  )
}