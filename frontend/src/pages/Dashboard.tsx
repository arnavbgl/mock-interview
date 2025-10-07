import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Play, 
  TrendingUp, 
  Clock, 
  Target,
  Award,
  BarChart3,
  Plus,
  Calendar
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/stores/authStore'
import { interviewService } from '@/services/interviewService'
import type { Interview } from '@/types'

export const Dashboard: React.FC = () => {
  const { user, profile } = useAuthStore()
  const [recentInterviews, setRecentInterviews] = useState<Interview[]>([])
  const [stats, setStats] = useState({
    totalInterviews: 0,
    avgScore: 0,
    improvementRate: 0,
    streakDays: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [user])

  const loadDashboardData = async () => {
    setIsLoading(true)
    try {
      // Check if user is authenticated
      if (!user || !user.id) {
        console.log('User not authenticated, showing empty state')
        setRecentInterviews([])
        setStats({
          totalInterviews: 0,
          avgScore: 0,
          improvementRate: 0,
          streakDays: 0,
        })
        return
      }

      // Load recent interviews
      const { interviews } = await interviewService.getInterviews({ limit: 5 })
      setRecentInterviews(interviews)

      // Calculate stats from interviews
      const completedInterviews = interviews.filter(i => i.status === 'COMPLETED' && i.feedback)
      const totalInterviews = interviews.length
      const avgScore = completedInterviews.length > 0 
        ? Math.round(completedInterviews.reduce((sum, i) => sum + (i.feedback?.overallScore || 0), 0) / completedInterviews.length)
        : 0

      setStats({
        totalInterviews,
        avgScore,
        improvementRate: 0, // Would calculate from historical data
        streakDays: 7, // Mock for now
      })
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
      // Set empty state for errors
      setRecentInterviews([])
      setStats({
        totalInterviews: 0,
        avgScore: 0,
        improvementRate: 0,
        streakDays: 0,
      })
    } finally {
      setIsLoading(false)
    }
  }

  const achievements = [
    {
      id: '1',
      title: 'First Steps',
      description: 'Completed first interview',
      unlocked: true,
      icon: '🎯',
    },
    {
      id: '2',
      title: 'Getting Better',
      description: 'Improved score by 10 points',
      unlocked: true,
      icon: '📈',
    },
    {
      id: '3',
      title: 'Consistency Master',
      description: 'Complete 5 interviews',
      unlocked: false,
      icon: '🔥',
    },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-gray-600 mt-1">
            Ready to practice your interview skills today?
          </p>
        </div>
        <Link to="/interview/setup">
          <Button size="lg" className="flex items-center space-x-2">
            <Play className="w-5 h-5" />
            <span>Start Interview</span>
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Interviews</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalInterviews}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Score</p>
                <p className="text-3xl font-bold text-gray-900">{stats.avgScore}%</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Improvement</p>
                <p className="text-3xl font-bold text-gray-900">+{stats.improvementRate}%</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Streak Days</p>
                <p className="text-3xl font-bold text-gray-900">{stats.streakDays}</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Award className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Interviews */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Interviews</CardTitle>
                  <CardDescription>Your latest practice sessions</CardDescription>
                </div>
                <Link to="/interviews">
                  <Button variant="outline" size="sm">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {recentInterviews.length > 0 ? (
                <div className="space-y-4">
                  {recentInterviews.map((interview) => (
                    <div
                      key={interview.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <Target className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{interview.role}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(interview.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {interview.feedback ? (
                          <p className="font-semibold text-green-600">{interview.feedback.overallScore}%</p>
                        ) : (
                          <p className="font-semibold text-gray-400">No score</p>
                        )}
                        <p className="text-sm text-gray-500 capitalize">{interview.status.toLowerCase()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No interviews yet</p>
                  <Link to="/interview/setup">
                    <Button>Start Your First Interview</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Achievements */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Achievements</CardTitle>
              <CardDescription>Your progress milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`flex items-center space-x-3 p-3 rounded-lg ${
                      achievement.unlocked
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-gray-50 border border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="text-2xl">{achievement.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{achievement.title}</p>
                      <p className="text-xs text-gray-500">{achievement.description}</p>
                    </div>
                    {achievement.unlocked && (
                      <div className="flex-shrink-0">
                        <Award className="w-4 h-4 text-green-600" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <Link to="/progress" className="block mt-4">
                <Button variant="outline" size="sm" className="w-full">
                  View All Achievements
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump into your interview preparation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/interview/setup">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <Play className="w-6 h-6" />
                <span>Start New Interview</span>
              </Button>
            </Link>
            
            <Link to="/profile">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <Plus className="w-6 h-6" />
                <span>Update Profile</span>
              </Button>
            </Link>
            
            <Link to="/progress">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <BarChart3 className="w-6 h-6" />
                <span>View Progress</span>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
