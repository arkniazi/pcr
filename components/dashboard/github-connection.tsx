'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Github, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'

interface GitHubStatus {
  connected: boolean
  username: string | null
  avatar_url: string | null
  pr_count: number
}

export function GitHubConnection() {
  const [status, setStatus] = useState<GitHubStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchStatus()
  }, [])

  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/github/status')
      if (response.ok) {
        const data = await response.json()
        setStatus(data)
      }
    } catch (error) {
      console.error('Error fetching GitHub status:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleConnect = async (useManualOAuth = false) => {
    setIsConnecting(true)
    try {
      const endpoint = useManualOAuth ? '/api/github/reconnect' : '/api/github/connect'
      const response = await fetch(endpoint, { method: 'POST' })
      const data = await response.json()
      
      if (response.ok && data.url) {
        window.location.href = data.url
      } else {
        // If Supabase linking fails, try manual OAuth
        if (!useManualOAuth && data.error) {
          toast({
            title: 'Trying alternative connection method...',
            description: 'Using direct GitHub OAuth',
          })
          await handleConnect(true)
          return
        }
        
        toast({
          variant: 'destructive',
          title: 'Error',
          description: data.error || 'Failed to connect GitHub account',
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred',
      })
    } finally {
      setIsConnecting(false)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="w-6 h-6 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Github className="w-5 h-5" />
          <span>GitHub Connection</span>
        </CardTitle>
        <CardDescription>
          Connect your GitHub account to fetch and analyze your pull requests
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status?.connected ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div className="flex items-center space-x-3">
                {status.avatar_url && (
                  <img
                    src={status.avatar_url}
                    alt={status.username || 'GitHub'}
                    className="w-8 h-8 rounded-full"
                  />
                )}
                <div>
                  <p className="font-medium text-green-600">Connected</p>
                  <p className="text-sm text-gray-600">
                    @{status.username} • {status.pr_count} PRs synced
                  </p>
                </div>
              </div>
            </div>
            {(status as any)?.needs_reconnect && (
              <Button 
                onClick={() => handleConnect(true)}
                disabled={isConnecting}
                variant="outline"
                size="sm"
              >
                Reconnect
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-orange-600" />
              <div>
                <p className="font-medium text-orange-600">Not Connected</p>
                <p className="text-sm text-gray-600">
                  Connect your GitHub account to get started
                </p>
              </div>
            </div>
            <Button 
              onClick={handleConnect}
              disabled={isConnecting}
              className="flex items-center space-x-2"
            >
              {isConnecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Github className="w-4 h-4" />
              )}
              <span>Connect GitHub</span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}