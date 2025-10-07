import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { useAuthInit } from '@/hooks/useAuthInit'
import { Layout } from '@/components/layout/Layout'
import { AuthLayout } from '@/components/layout/AuthLayout'

// Pages
import { Login } from '@/pages/auth/Login'
import { Register } from '@/pages/auth/Register'
import { Dashboard } from '@/pages/Dashboard'
import { Profile } from '@/pages/Profile'
import { InterviewSetup } from '@/pages/interview/InterviewSetup'
import { InterviewRoom } from '@/pages/interview/InterviewRoom'
import { InterviewFeedback } from '@/pages/interview/InterviewFeedback'
import { InterviewHistory } from '@/pages/interview/InterviewHistory'
import { Progress } from '@/pages/Progress'
import { Landing } from '@/pages/Landing'

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore()
  
  console.log('ProtectedRoute - isAuthenticated:', isAuthenticated, 'user:', user)
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  return <>{children}</>
}

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore()
  
  console.log('PublicRoute - isAuthenticated:', isAuthenticated, 'user:', user)
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }
  
  return <>{children}</>
}

function App() {
  useAuthInit()
  
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Landing />} />
      
      {/* Auth Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <AuthLayout>
            <Login />
          </AuthLayout>
        </PublicRoute>
      } />
      
      <Route path="/register" element={
        <PublicRoute>
          <AuthLayout>
            <Register />
          </AuthLayout>
        </PublicRoute>
      } />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout>
            <Dashboard />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/profile" element={
        <ProtectedRoute>
          <Layout>
            <Profile />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/interview/setup" element={
        <ProtectedRoute>
          <Layout>
            <InterviewSetup />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/interview/:id" element={
        <ProtectedRoute>
          <InterviewRoom />
        </ProtectedRoute>
      } />
      
      <Route path="/interview/:id/feedback" element={
        <ProtectedRoute>
          <Layout>
            <InterviewFeedback />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/interviews" element={
        <ProtectedRoute>
          <Layout>
            <InterviewHistory />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/progress" element={
        <ProtectedRoute>
          <Layout>
            <Progress />
          </Layout>
        </ProtectedRoute>
      } />
      
      {/* Catch all route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
