import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { 
  Clock, 
  Target, 
  TrendingUp, 
  Calendar,
  Filter,
  Search,
  Eye,
  Download,
  MoreVertical,
  CheckCircle,
  XCircle,
  Pause,
  Play
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { interviewService } from '@/services/interviewService'
import type { Interview, InterviewStatus } from '@/types'

const statusIcons = {
  SCHEDULED: { icon: Calendar, color: 'text-blue-500 bg-blue-100' },
  IN_PROGRESS: { icon: Play, color: 'text-yellow-500 bg-yellow-100' },
  COMPLETED: { icon: CheckCircle, color: 'text-green-500 bg-green-100' },
  CANCELLED: { icon: XCircle, color: 'text-red-500 bg-red-100' },
}

const statusLabels = {
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

export const InterviewHistory: React.FC = () => {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<InterviewStatus | 'ALL'>('ALL')
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => {
    loadInterviews()
  }, [])

  const loadInterviews = async () => {
    setIsLoading(true)
    try {
      const { interviews: interviewData } = await interviewService.getInterviews({
        page: 1,
        limit: 50,
      })
      setInterviews(interviewData)
    } catch (error) {
      console.error('Failed to load interviews:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredInterviews = interviews.filter(interview => {
    const matchesSearch = interview.role.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || interview.status === statusFilter
    const matchesRole = !roleFilter || interview.role.toLowerCase().includes(roleFilter.toLowerCase())
    
    return matchesSearch && matchesStatus && matchesRole
  })

  const getScoreColor = (score?: number) => {
    if (!score) return 'text-gray-400'
    if (score >= 85) return 'text-green-600'
    if (score >= 70) return 'text-yellow-600'
    return 'text-red-600'
  }

  const uniqueRoles = Array.from(new Set(interviews.map(i => i.role)))

  const InterviewCard = ({ interview }: { interview: Interview }) => {
    const StatusIcon = statusIcons[interview.status].icon
    const statusColor = statusIcons[interview.status].color
    
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{interview.role}</h3>
              <p className="text-sm text-gray-600">
                {interview.experienceLevel.replace('_', '-')} Level • {interview.interviewType.replace('_', ' ')}
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className={`p-2 rounded-full ${statusColor}`}>
                <StatusIcon className="w-4 h-4" />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {statusLabels[interview.status]}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                {format(new Date(interview.createdAt), 'MMM dd, yyyy')}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">{interview.duration} min</span>
            </div>
            
            {interview.feedback && (
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-gray-400" />
                <span className={`text-sm font-medium ${getScoreColor(interview.feedback.overallScore)}`}>
                  {interview.feedback.overallScore}% Score
                </span>
              </div>
            )}
            
            {interview._count && (
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {interview._count.questions} Questions
                </span>
              </div>
            )}
          </div>

          {interview.feedback && (
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Performance Breakdown</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="text-center">
                  <div className={`font-medium ${getScoreColor(interview.feedback.technicalScore)}`}>
                    {interview.feedback.technicalScore}%
                  </div>
                  <div className="text-gray-500">Technical</div>
                </div>
                <div className="text-center">
                  <div className={`font-medium ${getScoreColor(interview.feedback.communicationScore)}`}>
                    {interview.feedback.communicationScore}%
                  </div>
                  <div className="text-gray-500">Communication</div>
                </div>
                <div className="text-center">
                  <div className={`font-medium ${getScoreColor(interview.feedback.confidenceScore)}`}>
                    {interview.feedback.confidenceScore}%
                  </div>
                  <div className="text-gray-500">Confidence</div>
                </div>
                <div className="text-center">
                  <div className={`font-medium ${getScoreColor(interview.feedback.fluencyScore)}`}>
                    {interview.feedback.fluencyScore}%
                  </div>
                  <div className="text-gray-500">Fluency</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              {interview.status === 'COMPLETED' && interview.feedback && (
                <Link to={`/interview/${interview.id}/feedback`}>
                  <Button variant="outline" size="sm" className="flex items-center space-x-1">
                    <Eye className="w-4 h-4" />
                    <span>View Feedback</span>
                  </Button>
                </Link>
              )}
              
              {interview.status === 'IN_PROGRESS' && (
                <Link to={`/interview/${interview.id}`}>
                  <Button size="sm" className="flex items-center space-x-1">
                    <Play className="w-4 h-4" />
                    <span>Continue</span>
                  </Button>
                </Link>
              )}
              
              {interview.status === 'SCHEDULED' && (
                <Link to={`/interview/${interview.id}`}>
                  <Button size="sm" className="flex items-center space-x-1">
                    <Play className="w-4 h-4" />
                    <span>Start</span>
                  </Button>
                </Link>
              )}
            </div>
            
            <Button variant="ghost" size="sm">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const StatsCard = ({ title, value, subtitle, icon: Icon, color }: {
    title: string
    value: string | number
    subtitle: string
    icon: React.ComponentType<{ className?: string }>
    color: string
  }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500">{subtitle}</p>
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const totalInterviews = interviews.length
  const completedInterviews = interviews.filter(i => i.status === 'COMPLETED').length
  const avgScore = completedInterviews > 0 
    ? Math.round(
        interviews
          .filter(i => i.feedback)
          .reduce((sum, i) => sum + (i.feedback?.overallScore || 0), 0) / 
        interviews.filter(i => i.feedback).length
      )
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Interview History</h1>
          <p className="text-gray-600 mt-1">Track your mock interview progress and performance</p>
        </div>
        <Link to="/interview/setup">
          <Button className="flex items-center space-x-2">
            <Play className="w-4 h-4" />
            <span>New Interview</span>
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Total Interviews"
          value={totalInterviews}
          subtitle="All time"
          icon={Calendar}
          color="bg-blue-100 text-blue-600"
        />
        <StatsCard
          title="Completed"
          value={completedInterviews}
          subtitle={`${totalInterviews > 0 ? Math.round((completedInterviews / totalInterviews) * 100) : 0}% completion rate`}
          icon={CheckCircle}
          color="bg-green-100 text-green-600"
        />
        <StatsCard
          title="Average Score"
          value={avgScore > 0 ? `${avgScore}%` : 'N/A'}
          subtitle="From completed interviews"
          icon={TrendingUp}
          color="bg-purple-100 text-purple-600"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="w-5 h-5" />
            <span>Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by role..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div>
              <label className="label">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as InterviewStatus | 'ALL')}
                className="input w-full"
              >
                <option value="ALL">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            
            <div>
              <label className="label">Role</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="input w-full"
              >
                <option value="">All Roles</option>
                {uniqueRoles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interview List */}
      <div className="space-y-4">
        {filteredInterviews.length > 0 ? (
          filteredInterviews.map((interview) => (
            <InterviewCard key={interview.id} interview={interview} />
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No interviews found</h3>
              <p className="text-gray-600 mb-6">
                {interviews.length === 0
                  ? "You haven't taken any mock interviews yet."
                  : "No interviews match your current filters."
                }
              </p>
              <Link to="/interview/setup">
                <Button>Start Your First Interview</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Pagination would go here for large lists */}
      {filteredInterviews.length > 10 && (
        <div className="flex justify-center pt-6">
          <Button variant="outline">Load More</Button>
        </div>
      )}
    </div>
  )
}