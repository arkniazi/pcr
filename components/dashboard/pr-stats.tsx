import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface PRStatsProps {
  stats?: {
    total_prs?: number
    merged_prs?: number
    open_prs?: number
  } | null
}

export function PRStats({ stats }: PRStatsProps) {
  const totalPRs = stats?.total_prs || 0
  const mergedPRs = stats?.merged_prs || 0
  const mergeRate = totalPRs > 0 ? Math.round((mergedPRs / totalPRs) * 100) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pull Request Statistics</CardTitle>
        <CardDescription>
          Overview of your GitHub pull request activity
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">{totalPRs}</div>
            <p className="text-sm text-gray-600">Total PRs</p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">{mergedPRs}</div>
            <p className="text-sm text-gray-600">Merged</p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600">{mergeRate}%</div>
            <p className="text-sm text-gray-600">Success Rate</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}