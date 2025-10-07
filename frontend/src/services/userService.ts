import api from './api'
import type { 
  ApiResponse, 
  User, 
  UserProfile, 
  UserProgress, 
  Achievement,
  ProfileUpdateForm 
} from '@/types'

export const userService = {
  async getProfile(): Promise<{ user: User; profile: UserProfile }> {
    const response = await api.get<ApiResponse<{ user: User; profile: UserProfile }>>('/users/profile')
    return response.data.data!
  },

  async updateProfile(data: ProfileUpdateForm): Promise<{ profile: UserProfile }> {
    const response = await api.put<ApiResponse<{ profile: UserProfile }>>('/users/profile', data)
    return response.data.data!
  },

  async uploadResume(file: File): Promise<{ profile: UserProfile; parsed: any }> {
    const formData = new FormData()
    formData.append('resume', file)
    
    const response = await api.post<ApiResponse<{ profile: UserProfile; parsed: any }>>(
      '/users/upload-resume', 
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data.data!
  },

  async deleteResume(): Promise<void> {
    await api.delete('/users/resume')
  },

  async getProgress(): Promise<{ 
    progress: UserProgress; 
    recentInterviews: any[]; 
    summary: any 
  }> {
    const response = await api.get<ApiResponse<{ 
      progress: UserProgress; 
      recentInterviews: any[]; 
      summary: any 
    }>>('/users/progress')
    return response.data.data!
  },

  async getStatistics(): Promise<{
    totals: any;
    averageScores: any;
    performanceByRole: any[];
    monthlyTrend: any[];
  }> {
    const response = await api.get<ApiResponse<{
      totals: any;
      averageScores: any;
      performanceByRole: any[];
      monthlyTrend: any[];
    }>>('/users/statistics')
    return response.data.data!
  },

  async getAchievements(): Promise<{ achievements: Achievement[] }> {
    const response = await api.get<ApiResponse<{ achievements: Achievement[] }>>('/users/achievements')
    return response.data.data!
  },

  async deleteProfile(): Promise<void> {
    await api.delete('/users/profile')
  },
}
