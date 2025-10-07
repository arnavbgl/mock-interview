import api from './api'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

export interface ResumeData {
  fileName: string
  skills: string[]
  experience: string
  projects: string[]
  education: string
  currentRole?: string
  companies: string[]
  achievements: string[]
  uploadedAt: string
}

export interface ResumeUploadResponse {
  success: boolean
  message: string
  data: {
    fileName: string
    summary: string
    parsed: {
      skills: string[]
      experience: string
      projects: string[]
      education: string
      currentRole?: string
      companies: string[]
      achievements: string[]
    }
  }
}

class ResumeService {
  /**
   * Upload and parse resume file
   */
  async uploadResume(file: File): Promise<ResumeUploadResponse> {
    const formData = new FormData()
    formData.append('resume', file)

    const response = await api.post('/resume/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })

    return response.data
  }

  /**
   * Get user's resume data
   */
  async getResumeData(): Promise<{ success: boolean; data: ResumeData | null }> {
    const response = await api.get('/resume/data')

    return response.data
  }

  /**
   * Delete resume data
   */
  async deleteResume(): Promise<{ success: boolean; message: string }> {
    const response = await api.delete('/resume/data')

    return response.data
  }
}

export const resumeService = new ResumeService()
