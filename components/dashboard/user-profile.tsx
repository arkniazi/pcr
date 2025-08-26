import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface UserStats {
  total_prs?: number
  merged_prs?: number
  total_reports?: number
}

interface UserProfileProps {
  user: User
  stats?: UserStats | null
}

export function UserProfile({ user, stats }: UserProfileProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome back!</CardTitle>
        <CardDescription>
          Here's an overview of your contribution activity
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-4">
          <img
            src={user.user_metadata.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email || 'User')}`}
            alt="Profile"
            className="w-16 h-16 rounded-full"
          />
          <div className="flex-1">
            <h3 className="text-lg font-medium">
              {user.user_metadata.full_name || 'Anonymous User'}
            </h3>
            <p className="text-sm text-gray-600">{user.email}</p>
            
            <div className="flex items-center space-x-6 mt-2 text-sm text-gray-500">
              <span>{stats?.total_prs || 0} PRs</span>
              <span>{stats?.merged_prs || 0} Merged</span>
              <span>{stats?.total_reports || 0} Reports</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}