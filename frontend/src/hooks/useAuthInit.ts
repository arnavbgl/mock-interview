import { useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'

export const useAuthInit = () => {
  const { token, isAuthenticated } = useAuthStore()

  useEffect(() => {
    console.log('Auth initialization - token:', token, 'isAuthenticated:', isAuthenticated)
    
    // If we have a token but not authenticated state, fix it
    if (token && !isAuthenticated) {
      console.log('Found token but not authenticated, this might be a persistence issue')
      // The Zustand persist middleware should handle this automatically
    }
  }, [token, isAuthenticated])
}
