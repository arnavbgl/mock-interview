import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Clock, 
  MessageCircle,
  Mic,
  Award,
  FileText,
  Download,
  Share2,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Lightbulb
} from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'

import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { interviewService } from '@/services/interviewService'
import type { Interview, InterviewFeedback } from '@/types'

// Mock feedback generation for demonstration
const generateMockFeedback = (interview: Interview): InterviewFeedback => {
  const questionCount = interview.questions?.length || 5
  const answeredCount = interview.questions?.filter(q => q.userAnswer).length || questionCount
  
  return {
    id: 'mock-feedback',
    interviewId: interview.id,
    overallScore: Math.floor(Math.random() * 30) + 70, // 70-100
    technicalScore: Math.floor(Math.random() * 25) + 65,
    communicationScore: Math.floor(Math.random() * 20) + 75,
    confidenceScore: Math.floor(Math.random() * 25) + 70,
    fluencyScore: Math.floor(Math.random() * 20) + 80,
    strengths: [
      'Clear communication style',
      'Good technical knowledge',
      'Structured problem-solving approach',
      'Confident presentation'
    ],
    weaknesses: [
      'Could provide more specific examples',
      'Sometimes hesitant with complex scenarios',
      'Room for improvement in system design thinking'
    ],
    improvements: [
      'Practice more system design questions',
      'Prepare STAR method examples',
      'Work on speaking pace and clarity',
      'Research the company and role more thoroughly'
    ],
    recommendations: [
      'Read "Cracking the Coding Interview" for technical prep',
      'Practice mock interviews with peers',
      'Join online coding communities',
      'Take courses on system design'
    ],
    avgResponseTime: 45,
    totalQuestions: questionCount,
    questionsAnswered: answeredCount,
    summaryText: `You demonstrated solid technical knowledge and communication skills. Your responses showed good understanding of core concepts, though there's room for improvement in providing concrete examples and system design thinking.`,
    detailedAnalysis: `Throughout the interview, you maintained good eye contact and spoke clearly. Your technical responses were generally accurate, showing a strong foundation in ${interview.role.toLowerCase()} concepts. However, when faced with complex scenarios, you sometimes took longer to formulate responses. Consider practicing the STAR method for behavioral questions and doing more system design practice.`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export const InterviewFeedback: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [interview, setInterview] = useState<Interview | null>(null)
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (id) {
      loadFeedback()
    }
  }, [id])

  const loadFeedback = async () => {
    setIsLoading(true)
    try {
      console.log('Loading feedback for interview:', id)
      const { interview: interviewData } = await interviewService.getInterview(id!)
      console.log('Received interview data:', interviewData)
      setInterview(interviewData)
      
      // Check if feedback exists
      if (interviewData.feedback) {
        console.log('Using existing feedback:', interviewData.feedback)
        // Parse JSON strings back to arrays for display
        const feedback = {
          ...interviewData.feedback,
          strengths: typeof interviewData.feedback.strengths === 'string' 
            ? JSON.parse(interviewData.feedback.strengths) 
            : interviewData.feedback.strengths,
          weaknesses: typeof interviewData.feedback.weaknesses === 'string' 
            ? JSON.parse(interviewData.feedback.weaknesses) 
            : interviewData.feedback.weaknesses,
          improvements: typeof interviewData.feedback.improvements === 'string' 
            ? JSON.parse(interviewData.feedback.improvements) 
            : interviewData.feedback.improvements,
          recommendations: typeof interviewData.feedback.recommendations === 'string' 
            ? JSON.parse(interviewData.feedback.recommendations) 
            : interviewData.feedback.recommendations,
        }
        setFeedback(feedback)
        toast.success('Feedback loaded successfully!')
      } else {
        console.error('No feedback found for interview:', interviewData.id)
        toast.error('No feedback available for this interview')
        // Don't set feedback, let the component show the error state
      }
    } catch (error) {
      console.error('Failed to load feedback:', error)
      toast.error('Failed to load interview feedback')
    } finally {
      setIsLoading(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600'
    if (score >= 70) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBackground = (score: number) => {
    if (score >= 85) return 'bg-green-100'
    if (score >= 70) return 'bg-yellow-100'
    return 'bg-red-100'
  }

  const ScoreCard = ({ title, score, icon: Icon, description }: {
    title: string
    score: number
    icon: React.ComponentType<{ className?: string }>
    description: string
  }) => (
    <Card className="relative overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <Icon className="w-5 h-5 text-gray-600" />
              <h3 className="font-medium text-gray-900">{title}</h3>
            </div>
            <div className={`text-3xl font-bold ${getScoreColor(score)}`}>
              {score}%
            </div>
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          </div>
          <div className={`w-16 h-16 rounded-full ${getScoreBackground(score)} flex items-center justify-center`}>
            <span className={`text-xl font-bold ${getScoreColor(score)}`}>
              {score}
            </span>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="mt-4 bg-gray-200 rounded-full h-2">
          <motion.div
            className={`h-2 rounded-full ${
              score >= 85 ? 'bg-green-500' : 
              score >= 70 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 1, delay: 0.2 }}
          />
        </div>
      </CardContent>
    </Card>
  )

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Generating your feedback...</p>
        </div>
      </div>
    )
  }

  if (!interview || !feedback) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Feedback Not Available</h2>
          <p className="text-gray-600 mb-4">
            Interview data: {interview ? '✓ Loaded' : '✗ Missing'}
            <br />
            Feedback data: {feedback ? '✓ Loaded' : '✗ Missing'}
            <br />
            Interview ID: {id}
          </p>
          <div className="space-y-2">
            <Link to="/dashboard">
              <Button className="mt-4">Back to Dashboard</Button>
            </Link>
            <Button 
              variant="outline" 
              className="mt-2"
              onClick={() => window.location.reload()}
            >
              Retry Loading
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Interview Complete!</h1>
          <p className="text-gray-600">
            {interview.role} • {new Date(interview.completedAt!).toLocaleDateString()}
          </p>
        </motion.div>
      </div>

      {/* Overall Score */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
          <CardContent className="p-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Overall Performance</h2>
            <div className="text-6xl font-bold text-blue-600 mb-2">
              {feedback.overallScore}%
            </div>
            <p className="text-gray-600 mb-4">
              {feedback.overallScore >= 85 ? 'Excellent Performance!' :
               feedback.overallScore >= 70 ? 'Good Performance!' : 'Room for Improvement'}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="font-medium text-gray-700">Questions</div>
                <div className="text-2xl font-bold text-blue-600">
                  {feedback.questionsAnswered}/{feedback.totalQuestions}
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-700">Avg Response</div>
                <div className="text-2xl font-bold text-blue-600">
                  {feedback.avgResponseTime}s
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-700">Completion</div>
                <div className="text-2xl font-bold text-blue-600">
                  {Math.round((feedback.questionsAnswered / feedback.totalQuestions) * 100)}%
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-700">Duration</div>
                <div className="text-2xl font-bold text-blue-600">
                  {Math.round((feedback.avgResponseTime * feedback.questionsAnswered) / 60)}m
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Detailed Scores */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Detailed Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <ScoreCard
            title="Technical Skills"
            score={feedback.technicalScore}
            icon={Target}
            description="Problem-solving and domain knowledge"
          />
          <ScoreCard
            title="Communication"
            score={feedback.communicationScore}
            icon={MessageCircle}
            description="Clarity and articulation"
          />
          <ScoreCard
            title="Confidence"
            score={feedback.confidenceScore}
            icon={TrendingUp}
            description="Poise and self-assurance"
          />
          <ScoreCard
            title="Fluency"
            score={feedback.fluencyScore}
            icon={Mic}
            description="Speaking pace and flow"
          />
        </div>
      </motion.div>

      {/* Analysis Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strengths */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-green-600">
                <TrendingUp className="w-5 h-5" />
                <span>Strengths</span>
              </CardTitle>
              <CardDescription>What you did well</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {feedback.strengths.map((strength, index) => (
                  <li key={index} className="flex items-start space-x-2">
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">{strength}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>

        {/* Areas for Improvement */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-orange-600">
                <TrendingDown className="w-5 h-5" />
                <span>Areas for Improvement</span>
              </CardTitle>
              <CardDescription>Focus areas for growth</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {feedback.weaknesses.map((weakness, index) => (
                  <li key={index} className="flex items-start space-x-2">
                    <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">{weakness}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-blue-600">
              <Lightbulb className="w-5 h-5" />
              <span>Recommendations</span>
            </CardTitle>
            <CardDescription>Actionable steps to improve your interview skills</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Action Items</h4>
                <ul className="space-y-2">
                  {feedback.improvements.map((improvement, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                      <span className="text-gray-700 text-sm">{improvement}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Resources</h4>
                <ul className="space-y-2">
                  {feedback.recommendations.map((recommendation, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                      <span className="text-gray-700 text-sm">{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* AI Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <Card className="bg-gray-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-purple-600" />
              <span>AI Analysis Summary</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed mb-4">
              {feedback.summaryText}
            </p>
            <p className="text-gray-600 text-sm">
              {feedback.detailedAnalysis}
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="flex flex-wrap justify-center gap-4 py-8"
      >
        <Link to="/interview/setup">
          <Button size="lg" className="flex items-center space-x-2">
            <RefreshCw className="w-5 h-5" />
            <span>Practice Again</span>
          </Button>
        </Link>
        
        <Button variant="outline" size="lg" className="flex items-center space-x-2">
          <Download className="w-5 h-5" />
          <span>Download Report</span>
        </Button>
        
        <Button variant="outline" size="lg" className="flex items-center space-x-2">
          <Share2 className="w-5 h-5" />
          <span>Share Results</span>
        </Button>
        
        <Link to="/dashboard">
          <Button variant="ghost" size="lg">
            Back to Dashboard
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}