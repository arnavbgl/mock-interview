import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, UserProfile } from '@/types'

interface AuthState {
  user: User | null
  profile: UserProfile | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthActions {
  setAuth: (user: User, profile: UserProfile | null, token: string) => void
  setProfile: (profile: UserProfile) => void
  updateUser: (user: Partial<User>) => void
  logout: () => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      // Actions
      setAuth: (user, profile, token) => {
        console.log('setAuth called with:', { user, profile, token })
        set({
          user,
          profile,
          token,
          isAuthenticated: true,
          isLoading: false,
        })
      },

      setProfile: (profile) => {
        set({ profile })
      },

      updateUser: (userData) => {
        const currentUser = get().user
        if (currentUser) {
          set({
            user: { ...currentUser, ...userData },
          })
        }
      },

      logout: () => {
        set({
          user: null,
          profile: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },

      setLoading: (loading) => {
        set({ isLoading: loading })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        console.log('Auth store rehydrated:', state)
        if (state?.token && !state?.isAuthenticated) {
          console.log('Token found but not authenticated, fixing...')
          state.isAuthenticated = true
        }
      },
    }
  )
)
