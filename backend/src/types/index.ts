import { z } from 'zod';

// Enums from Prisma schema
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

// Validation schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const profileUpdateSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  currentRole: z.string().optional(),
  targetRole: z.string().optional(),
  experience: z.string().optional(),
  education: z.string().optional(),
  skills: z.array(z.string()).optional(),
  preferredLevel: z.nativeEnum(ExperienceLevel).optional(),
  preferredLanguage: z.string().optional(),
});

export const interviewCreateSchema = z.object({
  role: z.string().min(1, 'Role is required'),
  experienceLevel: z.nativeEnum(ExperienceLevel),
  interviewType: z.nativeEnum(InterviewType),
  duration: z.number().min(5).max(120), // 5 minutes to 2 hours
  language: z.string().default('english'),
});

export const questionResponseSchema = z.object({
  questionId: z.string(),
  userAnswer: z.string().optional(),
  responseTime: z.number().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

export const feedbackCreateSchema = z.object({
  interviewId: z.string(),
  overallScore: z.number().min(0).max(100),
  technicalScore: z.number().min(0).max(100),
  communicationScore: z.number().min(0).max(100),
  confidenceScore: z.number().min(0).max(100),
  fluencyScore: z.number().min(0).max(100),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  improvements: z.array(z.string()),
  recommendations: z.array(z.string()),
  summaryText: z.string().optional(),
  detailedAnalysis: z.string().optional(),
});

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Resume parsing types
export interface ParsedResume {
  text: string;
  skills: string[];
  experience: string;
  education: string[];
  contactInfo: {
    email?: string;
    phone?: string;
    name?: string;
  };
  workExperience: Array<{
    company: string;
    position: string;
    duration: string;
    description: string;
  }>;
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
  }>;
}

// AI service types
export interface AIQuestionRequest {
  role: string;
  experienceLevel: ExperienceLevel;
  userProfile: any;
  previousQuestions?: string[];
  previousAnswers?: string[];
  questionCount: number;
}

export interface AIQuestionResponse {
  questions: Array<{
    text: string;
    type: QuestionType;
    category: QuestionCategory;
    difficulty: DifficultyLevel;
    followUpPatterns: string[];
  }>;
}

export interface AIFeedbackRequest {
  questions: Array<{
    text: string;
    answer: string;
    type: QuestionType;
    responseTime?: number;
  }>;
  userProfile: any;
  interviewDuration: number;
}

export interface AIFeedbackResponse {
  scores: {
    overall: number;
    technical: number;
    communication: number;
    confidence: number;
    fluency: number;
  };
  analysis: {
    strengths: string[];
    weaknesses: string[];
    improvements: string[];
    recommendations: string[];
  };
  summary: string;
  detailedFeedback: string;
}

// Voice analysis types
export interface VoiceAnalysis {
  confidence: number;
  fluency: number;
  pace: number;
  clarity: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  emotions: string[];
}

// File upload types
export interface FileUploadResult {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  url: string;
}
