import api from './api'
import type { ApiResponse, User, UserProfile, LoginForm, RegisterForm } from '@/types'

export interface AuthResponse {
  user: User
  token: string
}

export const authService = {
  async login(credentials: LoginForm): Promise<AuthResponse> {
    const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', credentials)
    return response.data.data!
  },

  async register(userData: RegisterForm): Promise<AuthResponse> {
    const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', userData)
    return response.data.data!
  },

  async getCurrentUser(): Promise<{ user: User }> {
    const response = await api.get<ApiResponse<{ user: User }>>('/auth/me')
    return response.data.data!
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout')
  },

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<void> {
    await api.put('/auth/change-password', data)
  },

  async forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email })
  },

  async resetPassword(data: { token: string; newPassword: string }): Promise<void> {
    await api.post('/auth/reset-password', data)
  },

  async refreshToken(token: string): Promise<{ token: string }> {
    const response = await api.post<ApiResponse<{ token: string }>>('/auth/refresh', { token })
    return response.data.data!
  },
}
