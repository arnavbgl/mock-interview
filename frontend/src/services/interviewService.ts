import api from './api'
import type { 
  Interview, 
  InterviewSetupForm, 
  InterviewQuestion, 
  QuestionResponse,
  InterviewType,
  ExperienceLevel,
  ApiResponse 
} from '@/types'

export interface CreateInterviewRequest {
  role: string
  experienceLevel: ExperienceLevel
  interviewType: InterviewType
  duration: number
  language?: string
}

export interface GetInterviewsParams {
  page?: number
  limit?: number
  status?: string
  role?: string
}

export interface StartInterviewResponse {
  interview: Interview
  currentQuestion: InterviewQuestion
  totalQuestions: number
}

export interface NextQuestionResponse {
  question?: InterviewQuestion
  isCompleted: boolean
  questionNumber?: number
}

class InterviewService {
  async createInterview(data: CreateInterviewRequest): Promise<{ interview: Interview }> {
    const response = await api.post<ApiResponse<{ interview: Interview }>>('/interviews', data)
    return response.data.data!
  }

  async getInterviews(params?: GetInterviewsParams): Promise<{ interviews: Interview[]; total: number }> {
    const response = await api.get<ApiResponse<{ interviews: Interview[]; total: number }>>('/interviews', {
      params
    })
    return response.data.data!
  }

  async getInterview(id: string): Promise<{ interview: Interview }> {
    const response = await api.get<ApiResponse<{ interview: Interview }>>(`/interviews/${id}`)
    return response.data.data!
  }

  async startInterview(id: string): Promise<StartInterviewResponse> {
    const response = await api.post<ApiResponse<StartInterviewResponse>>(`/interviews/${id}/start`)
    return response.data.data!
  }

  async answerQuestion(interviewId: string, response: QuestionResponse): Promise<{ success: boolean }> {
    const result = await api.post<ApiResponse<{ success: boolean }>>(
      `/interviews/${interviewId}/questions/${response.questionId}/answer`,
      {
        userAnswer: response.userAnswer,
        responseTime: response.responseTime,
        confidence: response.confidence,
      }
    )
    return result.data.data!
  }

  async getNextQuestion(interviewId: string, currentQuestionId: string): Promise<NextQuestionResponse> {
    const response = await api.get<ApiResponse<NextQuestionResponse>>(
      `/interviews/${interviewId}/questions/${currentQuestionId}/next`
    )
    return response.data.data!
  }

  async completeInterview(id: string): Promise<{ interview: Interview }> {
    const response = await api.post<ApiResponse<{ interview: Interview }>>(`/interviews/${id}/complete`)
    return response.data.data!
  }

  async cancelInterview(id: string): Promise<{ interview: Interview }> {
    const response = await api.post<ApiResponse<{ interview: Interview }>>(`/interviews/${id}/cancel`)
    return response.data.data!
  }

  async generateFeedback(id: string): Promise<{ feedback: any }> {
    const response = await api.post<ApiResponse<{ feedback: any }>>(`/interviews/${id}/feedback`)
    return response.data.data!
  }

  async getFeedback(id: string): Promise<{ feedback: any }> {
    const response = await api.get<ApiResponse<{ feedback: any }>>(`/interviews/${id}/feedback`)
    return response.data.data!
  }

  // Voice-related methods
  async uploadAudio(interviewId: string, questionId: string, audioBlob: Blob): Promise<{ audioUrl: string }> {
    const formData = new FormData()
    formData.append('audio', audioBlob, 'answer.webm')
    
    const response = await api.post<ApiResponse<{ audioUrl: string }>>(
      `/interviews/${interviewId}/questions/${questionId}/audio`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data.data!
  }

  async transcribeAudio(audioUrl: string): Promise<{ transcript: string; confidence: number }> {
    const response = await api.post<ApiResponse<{ transcript: string; confidence: number }>>(
      '/interviews/transcribe',
      { audioUrl }
    )
    return response.data.data!
  }

  // Analytics and progress
  async getInterviewAnalytics(timeframe: '7d' | '30d' | '90d' | '1y' = '30d'): Promise<{
    totalInterviews: number
    averageScore: number
    improvement: number
    scoreHistory: Array<{ date: string; score: number }>
  }> {
    const response = await api.get<ApiResponse<any>>('/interviews/analytics', {
      params: { timeframe }
    })
    return response.data.data!
  }

  async getPerformanceByRole(): Promise<Array<{
    role: string
    count: number
    averageScore: number
  }>> {
    const response = await api.get<ApiResponse<any>>('/interviews/performance/roles')
    return response.data.data!
  }
}

export const interviewService = new InterviewService()