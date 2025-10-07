// Shared types with backend
export enum ExperienceLevel {
  FRESHER = 'FRESHER',
  JUNIOR_1_3 = 'JUNIOR_1_3',
  MID_3_7 = 'MID_3_7',
  SENIOR_7_PLUS = 'SENIOR_7_PLUS',
}

export enum InterviewType {
  RAPID_FIRE = 'RAPID_FIRE',
  FULL_LENGTH = 'FULL_LENGTH',
  TECHNICAL_ONLY = 'TECHNICAL_ONLY',
  BEHAVIORAL_ONLY = 'BEHAVIORAL_ONLY',
  MIXED = 'MIXED',
}

export enum InterviewStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum QuestionType {
  TECHNICAL = 'TECHNICAL',
  BEHAVIORAL = 'BEHAVIORAL',
  HR = 'HR',
  SITUATIONAL = 'SITUATIONAL',
  PROBLEM_SOLVING = 'PROBLEM_SOLVING',
  CODING = 'CODING',
}

export enum QuestionCategory {
  GENERAL = 'GENERAL',
  ROLE_SPECIFIC = 'ROLE_SPECIFIC',
  COMPANY_CULTURE = 'COMPANY_CULTURE',
  LEADERSHIP = 'LEADERSHIP',
  TEAMWORK = 'TEAMWORK',
  CONFLICT_RESOLUTION = 'CONFLICT_RESOLUTION',
  COMMUNICATION = 'COMMUNICATION',
  PROBLEM_SOLVING = 'PROBLEM_SOLVING',
  TECHNICAL_DEPTH = 'TECHNICAL_DEPTH',
  SYSTEM_DESIGN = 'SYSTEM_DESIGN',
}

export enum DifficultyLevel {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
  EXPERT = 'EXPERT',
}

export enum AchievementType {
  INTERVIEW_COUNT = 'INTERVIEW_COUNT',
  SCORE_IMPROVEMENT = 'SCORE_IMPROVEMENT',
  CONSISTENCY_STREAK = 'CONSISTENCY_STREAK',
  SKILL_MASTERY = 'SKILL_MASTERY',
  CONFIDENCE_BOOST = 'CONFIDENCE_BOOST',
  COMMUNICATION_EXCELLENCE = 'COMMUNICATION_EXCELLENCE',
}

// User and Profile types
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  createdAt: string
}

export interface UserProfile {
  id: string
  userId: string
  resumeUrl?: string
  resumeText?: string
  skills: string[]
  experience?: string
  education?: string
  currentRole?: string
  targetRole?: string
  preferredLevel: ExperienceLevel
  preferredLanguage: string
  createdAt: string
  updatedAt: string
}

// Interview types
export interface Interview {
  id: string
  userId: string
  role: string
  experienceLevel: ExperienceLevel
  interviewType: InterviewType
  duration: number
  language: string
  status: InterviewStatus
  startedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
  questions?: InterviewQuestion[]
  feedback?: InterviewFeedback
  _count?: {
    questions: number
  }
}

export interface InterviewQuestion {
  id: string
  interviewId: string
  questionText: string
  questionType: QuestionType
  category: QuestionCategory
  difficulty: DifficultyLevel
  order: number
  userAnswer?: string
  audioUrl?: string
  responseTime?: number
  confidence?: number
  followUpGenerated: boolean
  followUpQuestion?: string
  createdAt: string
  updatedAt: string
}

export interface InterviewFeedback {
  id: string
  interviewId: string
  overallScore: number
  technicalScore: number
  communicationScore: number
  confidenceScore: number
  fluencyScore: number
  strengths: string[]
  weaknesses: string[]
  improvements: string[]
  recommendations: string[]
  avgResponseTime?: number
  totalQuestions: number
  questionsAnswered: number
  summaryText?: string
  detailedAnalysis?: string
  createdAt: string
  updatedAt: string
  interview?: Interview
}

// Progress and Analytics types
export interface UserProgress {
  id: string
  userId: string
  totalInterviews: number
  avgOverallScore: number
  avgTechnicalScore: number
  avgCommunicationScore: number
  avgConfidenceScore: number
  scoreImprovement: number
  consistencyStreak: number
  lastInterviewDate?: string
  skillsImproved: string[]
  focusAreas: string[]
  createdAt: string
  updatedAt: string
}

export interface Achievement {
  id: string
  userId: string
  type: AchievementType
  title: string
  description: string
  iconUrl?: string
  progress: number
  isUnlocked: boolean
  unlockedAt?: string
  createdAt: string
  updatedAt: string
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: any
  }
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Form types
export interface LoginForm {
  email: string
  password: string
}

export interface RegisterForm {
  email: string
  password: string
  firstName: string
  lastName: string
}

export interface ProfileUpdateForm {
  firstName?: string
  lastName?: string
  currentRole?: string
  targetRole?: string
  experience?: string
  education?: string
  skills?: string[]
  preferredLevel?: ExperienceLevel
  preferredLanguage?: string
}

export interface InterviewSetupForm {
  role: string
  experienceLevel: ExperienceLevel
  interviewType: InterviewType
  duration: number
  language: string
}

export interface QuestionResponse {
  questionId: string
  userAnswer?: string
  responseTime?: number
  confidence?: number
}

// Voice and Speech types
export interface VoiceSettings {
  enabled: boolean
  voice?: SpeechSynthesisVoice
  rate: number
  pitch: number
  volume: number
}

export interface SpeechRecognitionResult {
  text: string
  confidence: number
  isFinal: boolean
}

// Component prop types
export interface SelectOption {
  value: string
  label: string
}

export interface ChartDataPoint {
  date: string
  score: number
  category?: string
}

// Navigation types
export interface NavItem {
  title: string
  href: string
  icon?: React.ComponentType<{ className?: string }>
  description?: string
}

// Theme and UI types
export type Theme = 'light' | 'dark' | 'system'

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  children: React.ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
}
