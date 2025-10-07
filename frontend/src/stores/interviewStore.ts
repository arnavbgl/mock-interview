import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { VoiceSettings, Interview, InterviewQuestion } from '@/types'

interface InterviewState {
  // Current interview data
  currentInterview: Interview | null
  currentQuestion: InterviewQuestion | null
  questionIndex: number
  totalQuestions: number
  
  // Interview session state
  isRecording: boolean
  isPaused: boolean
  startTime: Date | null
  responseStartTime: Date | null
  
  // Voice settings
  voiceSettings: VoiceSettings
  
  // Interview history
  recentInterviews: Interview[]
}

interface InterviewActions {
  // Interview management
  setCurrentInterview: (interview: Interview | null) => void
  setCurrentQuestion: (question: InterviewQuestion | null, index?: number) => void
  setTotalQuestions: (total: number) => void
  
  // Session controls
  startRecording: () => void
  stopRecording: () => void
  pauseSession: () => void
  resumeSession: () => void
  startResponseTimer: () => void
  
  // Voice settings
  setVoiceSettings: (settings: Partial<VoiceSettings>) => void
  
  // History
  addToHistory: (interview: Interview) => void
  clearHistory: () => void
  
  // Reset
  resetInterviewState: () => void
}

const defaultVoiceSettings: VoiceSettings = {
  enabled: true,
  rate: 1.0,
  pitch: 1.0,
  volume: 0.8,
}

export const useInterviewStore = create<InterviewState & InterviewActions>()(
  persist(
    (set, get) => ({
      // Initial state
      currentInterview: null,
      currentQuestion: null,
      questionIndex: 0,
      totalQuestions: 0,
      isRecording: false,
      isPaused: false,
      startTime: null,
      responseStartTime: null,
      voiceSettings: defaultVoiceSettings,
      recentInterviews: [],

      // Actions
      setCurrentInterview: (interview) =>
        set({ currentInterview: interview }),

      setCurrentQuestion: (question, index) =>
        set({ 
          currentQuestion: question,
          questionIndex: index !== undefined ? index : get().questionIndex
        }),

      setTotalQuestions: (total) =>
        set({ totalQuestions: total }),

      startRecording: () =>
        set({ 
          isRecording: true,
          responseStartTime: new Date()
        }),

      stopRecording: () =>
        set({ isRecording: false }),

      pauseSession: () =>
        set({ isPaused: true }),

      resumeSession: () =>
        set({ isPaused: false }),

      startResponseTimer: () =>
        set({ responseStartTime: new Date() }),

      setVoiceSettings: (settings) =>
        set((state) => ({
          voiceSettings: { ...state.voiceSettings, ...settings }
        })),

      addToHistory: (interview) =>
        set((state) => ({
          recentInterviews: [interview, ...state.recentInterviews.slice(0, 9)] // Keep last 10
        })),

      clearHistory: () =>
        set({ recentInterviews: [] }),

      resetInterviewState: () =>
        set({
          currentInterview: null,
          currentQuestion: null,
          questionIndex: 0,
          totalQuestions: 0,
          isRecording: false,
          isPaused: false,
          startTime: null,
          responseStartTime: null,
        }),
    }),
    {
      name: 'interview-storage',
      partialize: (state) => ({
        voiceSettings: state.voiceSettings,
        recentInterviews: state.recentInterviews,
      }),
    }
  )
)