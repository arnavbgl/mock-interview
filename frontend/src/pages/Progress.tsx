import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  TrendingUp, 
  Target, 
  Calendar, 
  Award,
  BarChart3,
  PieChart,
  LineChart,
  Trophy,
  Flame,
  Clock,
  MessageCircle,
  Mic
} from 'lucide-react'
import { 
  LineChart as RechartsLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Cell,
  Pie
} from 'recharts'
import { motion } from 'framer-motion'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { interviewService } from '@/services/interviewService'
import { useAuthStore } from '@/stores/authStore'
import type { Interview, InterviewFeedback } from '@/types'

export const Progress: React.FC = () => {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d')
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [progressData, setProgressData] = useState<any[]>([])
  const [rolePerformance, setRolePerformance] = useState<any[]>([])
  const [skillsBreakdown, setSkillsBreakdown] = useState<any[]>([])
  const [achievements, setAchievements] = useState<any[]>([])

  useEffect(() => {
    if (user) {
      loadProgressData()
    }
  }, [user, selectedTimeRange])

  const loadProgressData = async () => {
    setIsLoading(true)
    try {
      // Load all user interviews
      const { interviews: userInterviews } = await interviewService.getInterviews({ limit: 100 })
      setInterviews(userInterviews)

      // Process data for charts
      const completedInterviews = userInterviews.filter(i => i.status === 'COMPLETED' && i.feedback)
      
      // Generate progress over time data
      const progressOverTime = completedInterviews
        .sort((a, b) => new Date(a.completedAt!).getTime() - new Date(b.completedAt!).getTime())
        .map((interview, index) => ({
          date: new Date(interview.completedAt!).toLocaleDateString(),
          overallScore: interview.feedback?.overallScore || 0,
          technicalScore: interview.feedback?.technicalScore || 0,
          communicationScore: interview.feedback?.communicationScore || 0,
        }))
      setProgressData(progressOverTime)

      // Generate role performance data
      const roleStats = userInterviews.reduce((acc, interview) => {
        if (!acc[interview.role]) {
          acc[interview.role] = { count: 0, totalScore: 0, avgScore: 0 }
        }
        acc[interview.role].count++
        if (interview.feedback) {
          acc[interview.role].totalScore += interview.feedback.overallScore
          acc[interview.role].avgScore = Math.round(acc[interview.role].totalScore / acc[interview.role].count)
        }
        return acc
      }, {} as Record<string, any>)

      const rolePerformanceData = Object.entries(roleStats).map(([role, stats]) => ({
        role,
        count: stats.count,
        avgScore: stats.avgScore
      }))
      setRolePerformance(rolePerformanceData)

      // Generate skills breakdown
      if (completedInterviews.length > 0) {
        const avgTechnical = Math.round(
          completedInterviews.reduce((sum, i) => sum + (i.feedback?.technicalScore || 0), 0) / completedInterviews.length
        )
        const avgCommunication = Math.round(
          completedInterviews.reduce((sum, i) => sum + (i.feedback?.communicationScore || 0), 0) / completedInterviews.length
        )
        const avgConfidence = Math.round(
          completedInterviews.reduce((sum, i) => sum + (i.feedback?.confidenceScore || 0), 0) / completedInterviews.length
        )
        const avgFluency = Math.round(
          completedInterviews.reduce((sum, i) => sum + (i.feedback?.fluencyScore || 0), 0) / completedInterviews.length
        )

        setSkillsBreakdown([
          { name: 'Technical Skills', value: avgTechnical, color: '#2563EB' }, // Blue
          { name: 'Communication', value: avgCommunication, color: '#059669' }, // Green
          { name: 'Confidence', value: avgConfidence, color: '#7C3AED' }, // Purple
          { name: 'Fluency', value: avgFluency, color: '#DC2626' }, // Red
        ].sort((a, b) => b.value - a.value)) // Sort by value descending for better visualization
      } else {
        setSkillsBreakdown([
          { name: 'Technical Skills', value: 0, color: '#2563EB' }, // Blue
          { name: 'Communication', value: 0, color: '#059669' }, // Green
          { name: 'Confidence', value: 0, color: '#7C3AED' }, // Purple
          { name: 'Fluency', value: 0, color: '#DC2626' }, // Red
        ])
      }

      // Generate achievements based on actual progress
      const totalInterviews = userInterviews.length
      const achievementsList = [
        {
          id: '1',
          title: 'First Steps',
          description: 'Complete your first mock interview',
          isUnlocked: totalInterviews >= 1,
          progress: Math.min(100, totalInterviews * 100),
          iconUrl: '🎯',
          unlockedAt: totalInterviews >= 1 ? userInterviews[0]?.createdAt : undefined,
        },
        {
          id: '2',
          title: 'Getting Started',
          description: 'Complete 5 mock interviews',
          isUnlocked: totalInterviews >= 5,
          progress: Math.min(100, (totalInterviews / 5) * 100),
          iconUrl: '🚀',
          unlockedAt: totalInterviews >= 5 ? userInterviews[4]?.createdAt : undefined,
        },
        {
          id: '3',
          title: 'Interview Pro',
          description: 'Complete 10 mock interviews',
          isUnlocked: totalInterviews >= 10,
          progress: Math.min(100, (totalInterviews / 10) * 100),
          iconUrl: '🏆',
          unlockedAt: totalInterviews >= 10 ? userInterviews[9]?.createdAt : undefined,
        },
        {
          id: '4',
          title: 'High Achiever',
          description: 'Score above 85% in an interview',
          isUnlocked: completedInterviews.some(i => (i.feedback?.overallScore || 0) >= 85),
          progress: completedInterviews.some(i => (i.feedback?.overallScore || 0) >= 85) ? 100 : 0,
          iconUrl: '⭐',
        },
        {
          id: '5',
          title: 'Consistent Learner',
          description: 'Complete interviews regularly',
          isUnlocked: false, // Would need date analysis for streaks
          progress: Math.min(100, totalInterviews * 10), // Simplified progress
          iconUrl: '🔥',
        },
      ]
      setAchievements(achievementsList)

    } catch (error) {
      console.error('Failed to load progress data:', error)
      // Set empty state for errors
      setInterviews([])
      setProgressData([])
      setRolePerformance([])
      setSkillsBreakdown([
        { name: 'Technical Skills', value: 0, color: '#3B82F6' },
        { name: 'Communication', value: 0, color: '#10B981' },
        { name: 'Confidence', value: 0, color: '#8B5CF6' },
        { name: 'Fluency', value: 0, color: '#F59E0B' },
      ])
      setAchievements([])
    } finally {
      setIsLoading(false)
    }
  }

  const StatCard = ({ 
    title, 
    value, 
    change, 
    icon: Icon, 
    color,
    subtitle 
  }: {
    title: string
    value: string | number
    change?: string
    icon: React.ComponentType<{ className?: string }>
    color: string
    subtitle?: string
  }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
            {change && (
              <p className={`text-sm flex items-center mt-1 ${
                change.startsWith('+') ? 'text-green-600' : 'text-red-600'
              }`}>
                <TrendingUp className="w-3 h-3 mr-1" />
                {change}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const AchievementCard = ({ achievement }: { achievement: any }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      className={`p-4 rounded-lg border-2 transition-all ${
        achievement.isUnlocked
          ? 'border-green-200 bg-green-50'
          : 'border-gray-200 bg-gray-50'
      }`}
    >
      <div className="flex items-center space-x-3">
        <div className={`text-2xl ${achievement.isUnlocked ? '' : 'grayscale opacity-50'}`}>
          {achievement.iconUrl}
        </div>
        <div className="flex-1">
          <h3 className={`font-medium ${
            achievement.isUnlocked ? 'text-gray-900' : 'text-gray-500'
          }`}>
            {achievement.title}
          </h3>
          <p className="text-sm text-gray-600">{achievement.description}</p>
          
          {/* Progress bar */}
          <div className="mt-2 bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all ${
                achievement.isUnlocked ? 'bg-green-500' : 'bg-blue-500'
              }`}
              style={{ width: `${achievement.progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {achievement.progress}% complete
            {achievement.isUnlocked && achievement.unlockedAt && (
              <span className="ml-2 text-green-600">
                • Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
              </span>
            )}
          </p>
        </div>
      </div>
    </motion.div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Progress Analytics</h1>
          <p className="text-gray-600 mt-1">Track your interview performance and improvement over time</p>
        </div>
        
        <div className="flex space-x-2">
          {['7d', '30d', '90d', '1y'].map((range) => (
            <button
              key={range}
              onClick={() => setSelectedTimeRange(range)}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                selectedTimeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Interviews"
          value={interviews.length}
          change={interviews.length > 0 ? `${interviews.length} completed` : "Start your first interview"}
          icon={Calendar}
          color="bg-blue-100 text-blue-600"
        />
        <StatCard
          title="Average Score"
          value={
            interviews.filter(i => i.feedback).length > 0
              ? `${Math.round(
                  interviews
                    .filter(i => i.feedback)
                    .reduce((sum, i) => sum + (i.feedback?.overallScore || 0), 0) /
                  interviews.filter(i => i.feedback).length
                )}%`
              : "0%"
          }
          change={interviews.filter(i => i.feedback).length > 0 ? "Overall performance" : "No scores yet"}
          icon={Target}
          color="bg-green-100 text-green-600"
          subtitle="All interviews"
        />
        <StatCard
          title="Best Score"
          value={
            interviews.filter(i => i.feedback).length > 0
              ? `${Math.max(...interviews.filter(i => i.feedback).map(i => i.feedback?.overallScore || 0))}%`
              : "0%"
          }
          subtitle="personal best"
          icon={Flame}
          color="bg-orange-100 text-orange-600"
        />
        <StatCard
          title="Achievements"
          value={`${achievements.filter(a => a.isUnlocked).length}/${achievements.length}`}
          subtitle="unlocked"
          icon={Trophy}
          color="bg-purple-100 text-purple-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <LineChart className="w-5 h-5 text-blue-600" />
              <span>Performance Trends</span>
            </CardTitle>
            <CardDescription>Your score progression over time</CardDescription>
          </CardHeader>
          <CardContent>
            {progressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsLineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis domain={[0, 100]} />
                  <Tooltip 
                    labelFormatter={(date) => new Date(date).toLocaleDateString()}
                    formatter={(value, name) => [`${value}%`, name]}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="overallScore" 
                    stroke="#3B82F6" 
                    strokeWidth={3}
                    name="Overall Score"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="technicalScore" 
                    stroke="#10B981" 
                    strokeWidth={2}
                    name="Technical"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="communicationScore" 
                    stroke="#8B5CF6" 
                    strokeWidth={2}
                    name="Communication"
                  />
                </RechartsLineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <Target className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>Complete interviews to see your progress trends</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Skills Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              <span>Skills Breakdown</span>
            </CardTitle>
            <CardDescription>Your current skill scores</CardDescription>
          </CardHeader>
          <CardContent>
            {skillsBreakdown.length > 0 ? (
              <div className="space-y-4">
                {skillsBreakdown.map((skill, index) => (
                  <motion.div 
                    key={skill.name} 
                    className="space-y-2 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: skill.color }}
                        />
                        <span className="text-sm font-medium text-gray-700">{skill.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-gray-900">{skill.value}%</span>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                          skill.value >= 80 ? 'bg-green-100 text-green-800' :
                          skill.value >= 60 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {skill.value >= 80 ? 'Excellent' : skill.value >= 60 ? 'Good' : 'Needs Work'}
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4 shadow-inner">
                      <motion.div
                        className="h-4 rounded-full shadow-sm"
                        style={{
                          backgroundColor: skill.color,
                          background: `linear-gradient(90deg, ${skill.color}, ${skill.color}dd)`
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${skill.value}%` }}
                        transition={{ duration: 0.8, delay: index * 0.1 }}
                      />
                    </div>
                  </motion.div>
                ))}
                
                {/* Summary */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <div className="text-center">
                    <p className="text-sm text-gray-600">
                      Overall Average: <span className="font-semibold text-gray-900">
                        {Math.round(skillsBreakdown.reduce((sum, skill) => sum + skill.value, 0) / skillsBreakdown.length)}%
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>Complete interviews to see your skill breakdown</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Role Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-green-600" />
            <span>Performance by Role</span>
          </CardTitle>
          <CardDescription>How you perform in different interview types</CardDescription>
        </CardHeader>
        <CardContent>
          {rolePerformance.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RechartsBarChart data={rolePerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="role" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value, name) => [
                    name === 'avgScore' ? `${value}%` : value,
                    name === 'avgScore' ? 'Average Score' : 'Interview Count'
                  ]}
                />
                <Legend />
                <Bar dataKey="count" fill="#3B82F6" name="Interview Count" />
                <Bar dataKey="avgScore" fill="#10B981" name="Average Score" />
              </RechartsBarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p>Complete interviews in different roles to see performance breakdown</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-yellow-600" />
            <span>Achievements</span>
          </CardTitle>
          <CardDescription>Your interview milestones and accomplishments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map((achievement) => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <span>Insights & Recommendations</span>
          </CardTitle>
          <CardDescription>Personalized tips to improve your performance</CardDescription>
        </CardHeader>
        <CardContent>
          {interviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                  <Target className="w-4 h-4 text-green-600" />
                  <span>Strengths</span>
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  {interviews.filter(i => i.feedback).length > 0 ? (
                    <>
                      <li className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                        <span>
                          {interviews.length === 1 ? 'Completed your first interview' : `Completed ${interviews.length} interviews`}
                        </span>
                      </li>
                      {Math.max(...interviews.filter(i => i.feedback).map(i => i.feedback?.communicationScore || 0)) >= 80 && (
                        <li className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                          <span>Strong communication skills demonstrated</span>
                        </li>
                      )}
                      {Math.max(...interviews.filter(i => i.feedback).map(i => i.feedback?.technicalScore || 0)) >= 80 && (
                        <li className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                          <span>Good technical knowledge shown</span>
                        </li>
                      )}
                    </>
                  ) : (
                    <li className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                      <span>Ready to start your interview journey</span>
                    </li>
                  )}
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                  <Target className="w-4 h-4 text-orange-600" />
                  <span>Focus Areas</span>
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  {interviews.filter(i => i.feedback).length > 0 ? (
                    <>
                      {Math.min(...interviews.filter(i => i.feedback).map(i => i.feedback?.technicalScore || 100)) < 70 && (
                        <li className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                          <span>Work on technical depth and problem-solving</span>
                        </li>
                      )}
                      {Math.min(...interviews.filter(i => i.feedback).map(i => i.feedback?.communicationScore || 100)) < 70 && (
                        <li className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                          <span>Practice clear communication and articulation</span>
                        </li>
                      )}
                      <li className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                        <span>Try different interview types and roles</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                        <span>Start with your first mock interview</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                        <span>Practice both technical and behavioral questions</span>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Complete your first interview to get personalized insights</p>
              <Link to="/interview/setup">
                <Button>Start Your First Interview</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}