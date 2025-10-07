import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Mic, 
  MicOff, 
  Play, 
  Pause, 
  SkipForward, 
  MessageCircle,
  Clock,
  CheckCircle,
  AlertCircle,
  Volume2,
  VolumeX
} from 'lucide-react'
import toast from 'react-hot-toast'

import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { interviewService } from '@/services/interviewService'
import { useInterviewStore } from '@/stores/interviewStore'
import type { Interview, InterviewQuestion, InterviewStatus } from '@/types'

export const InterviewRoom: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  
  // Local state
  const [interview, setInterview] = useState<Interview | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [responseTime, setResponseTime] = useState(0)
  const [startTime, setStartTime] = useState<Date | null>(null)
  const speechTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastSpokenQuestion = useRef<string | null>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  
  // Interview store
  const { voiceSettings, setVoiceSettings } = useInterviewStore()

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onstart = () => {
        setIsListening(true)
        console.log('Speech recognition started')
      }

      recognition.onresult = (event) => {
        let finalTranscript = ''
        let interimTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          if (result.isFinal) {
            finalTranscript += result[0].transcript
          } else {
            interimTranscript += result[0].transcript
          }
        }

        if (finalTranscript) {
          setUserAnswer(prev => {
            const newAnswer = prev + ' ' + finalTranscript
            return newAnswer.trim()
          })
        }
        
        setTranscript(interimTranscript)
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
        setIsRecording(false)
        if (event.error === 'not-allowed') {
          toast.error('Microphone access denied. Please enable microphone permissions.')
        } else if (event.error === 'no-speech') {
          toast.info('No speech detected. Please try speaking again.')
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        setTranscript('')
        console.log('Speech recognition ended')
      }

      recognitionRef.current = recognition
    } else {
      console.warn('Speech recognition not supported in this browser')
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    if (id) {
      initializeInterview()
    }
  }, [id])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (startTime) {
      interval = setInterval(() => {
        setResponseTime(Math.floor((Date.now() - startTime.getTime()) / 1000))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [startTime])

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
      }
      window.speechSynthesis?.cancel()
      setIsPlaying(false)
    }
  }, [])

  // Stop speech when interview completes
  useEffect(() => {
    if (interview?.status === 'COMPLETED') {
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
        speechTimeoutRef.current = null
      }
      window.speechSynthesis?.cancel()
      setIsPlaying(false)
      console.log('Interview completed - stopping all speech')
    }
  }, [interview?.status])

  const initializeInterview = async () => {
    try {
      const { interview: interviewData } = await interviewService.getInterview(id!)
      
      if (interviewData.status === 'SCHEDULED') {
        // Start the interview
        const { interview: startedInterview, currentQuestion: firstQuestion, totalQuestions: total } = 
          await interviewService.startInterview(id!)
        
        setInterview(startedInterview)
        setCurrentQuestion(firstQuestion)
        setTotalQuestions(total)
        setQuestionIndex(0)
        speakQuestion(firstQuestion.questionText)
      } else if (interviewData.status === 'IN_PROGRESS') {
        // Resume existing interview
        setInterview(interviewData)
        if (interviewData.questions && interviewData.questions.length > 0) {
          const unanswered = interviewData.questions.find(q => !q.userAnswer)
          if (unanswered) {
            setCurrentQuestion(unanswered)
            setQuestionIndex(interviewData.questions.indexOf(unanswered))
            setTotalQuestions(interviewData.questions.length)
            speakQuestion(unanswered.questionText)
          }
        }
      } else {
        toast.error('This interview has already been completed')
        navigate('/interviews')
      }
    } catch (error) {
      console.error('Failed to initialize interview:', error)
      toast.error('Failed to load interview')
      navigate('/dashboard')
    }
  }

  const speakQuestion = (text: string) => {
    if (!voiceSettings.enabled || !window.speechSynthesis) return
    
    // Prevent speaking the same question twice
    if (lastSpokenQuestion.current === text && isPlaying) {
      console.log('Skipping duplicate speech - already playing:', text.substring(0, 50))
      return
    }
    
    console.log('Speaking question:', text.substring(0, 50), '...')
    
    // Clear any existing timeout
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current)
      speechTimeoutRef.current = null
    }
    
    // Stop any current speech immediately
    window.speechSynthesis.cancel()
    setIsPlaying(false)
    
    // Set timeout to speak after a delay
    speechTimeoutRef.current = setTimeout(() => {
      if (!window.speechSynthesis || isPlaying) return
      
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = voiceSettings.rate
      utterance.pitch = voiceSettings.pitch
      utterance.volume = voiceSettings.volume
      
      if (voiceSettings.voice) {
        utterance.voice = voiceSettings.voice
      }

      utterance.onstart = () => {
        setIsPlaying(true)
        lastSpokenQuestion.current = text
        console.log('Started speaking:', text.substring(0, 50))
      }
      
      utterance.onend = () => {
        setIsPlaying(false)
        console.log('Finished speaking')
      }
      
      utterance.onerror = () => {
        setIsPlaying(false)
        console.error('Speech synthesis error')
      }
      
      window.speechSynthesis.speak(utterance)
    }, 500) // Increased delay to prevent overlap
  }

  const startRecording = async () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition not supported in this browser')
      return
    }

    try {
      // Clear any existing transcript
      setTranscript('')
      
      setIsRecording(true)
      if (!startTime) {
        setStartTime(new Date())
      }
      
      recognitionRef.current.start()
      toast.success('🎤 Recording started. Speak your answer!')
    } catch (error) {
      console.error('Failed to start recording:', error)
      setIsRecording(false)
      toast.error('Could not start speech recognition')
    }
  }

  const stopRecording = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
    setIsRecording(false)
    setIsListening(false)
    setTranscript('')
    toast.info('🛑 Recording stopped. You can edit your answer before submitting.')
  }

  const submitAnswer = async () => {
    if (!currentQuestion || !interview) return

    // Stop recording if active
    if (isRecording) {
      stopRecording()
    }

    // Allow submission even if answer is empty (user might have skipped)
    const finalAnswer = userAnswer.trim() || '[No answer provided]'

    try {
      await interviewService.answerQuestion(interview.id, {
        questionId: currentQuestion.id,
        userAnswer: finalAnswer,
        responseTime,
      })

      // Move to next question
      const nextResult = await interviewService.getNextQuestion(interview.id, currentQuestion.id)
      
      if (nextResult.isCompleted) {
        // Interview completed - stop all speech first
        if (speechTimeoutRef.current) {
          clearTimeout(speechTimeoutRef.current)
          speechTimeoutRef.current = null
        }
        window.speechSynthesis?.cancel()
        setIsPlaying(false)
        
        console.log('Interview completed, stopping speech and navigating to feedback')
        console.log('Feedback URL will be:', `/interview/${interview.id}/feedback`)
        
        try {
          const result = await interviewService.completeInterview(interview.id)
          console.log('Interview completion result:', result)
          toast.success('Interview completed!')
          
          // Wait a bit longer to ensure feedback is generated
          setTimeout(async () => {
            console.log('Navigating to feedback page...')
            navigate(`/interview/${interview.id}/feedback`)
          }, 2000)
        } catch (error) {
          console.error('Failed to complete interview:', error)
          toast.error('Failed to complete interview')
        }
      } else if (nextResult.question) {
        // Next question available
        setCurrentQuestion(nextResult.question)
        setQuestionIndex(nextResult.questionNumber! - 1)
        setUserAnswer('')
        setResponseTime(0)
        setStartTime(new Date())
        
        // Clear last spoken question to allow new question to be spoken
        lastSpokenQuestion.current = null
        
        // Delay speech to avoid overlap  
        setTimeout(() => {
          if (nextResult.question) {
            speakQuestion(nextResult.question.questionText)
          }
        }, 800)
      }
    } catch (error) {
      console.error('Failed to submit answer:', error)
      toast.error('Failed to submit answer')
    }
  }

  const skipQuestion = async () => {
    if (!currentQuestion || !interview) return

    try {
      // Record as skipped
      await interviewService.answerQuestion(interview.id, {
        questionId: currentQuestion.id,
        userAnswer: '[Question skipped]',
        responseTime,
      })

      const nextResult = await interviewService.getNextQuestion(interview.id, currentQuestion.id)
      
      if (nextResult.isCompleted) {
        // Interview completed - stop all speech first
        if (speechTimeoutRef.current) {
          clearTimeout(speechTimeoutRef.current)
          speechTimeoutRef.current = null
        }
        window.speechSynthesis?.cancel()
        setIsPlaying(false)
        
        console.log('Skip completed, stopping speech and navigating to feedback')
        console.log('Feedback URL will be:', `/interview/${interview.id}/feedback`)
        
        try {
          const result = await interviewService.completeInterview(interview.id)
          console.log('Interview completion result:', result)
          toast.success('Interview completed!')
          
          // Wait a bit longer to ensure feedback is generated
          setTimeout(async () => {
            console.log('Navigating to feedback page...')
            navigate(`/interview/${interview.id}/feedback`)
          }, 2000)
        } catch (error) {
          console.error('Failed to complete interview:', error)
          toast.error('Failed to complete interview')
        }
      } else if (nextResult.question) {
        setCurrentQuestion(nextResult.question)
        setQuestionIndex(nextResult.questionNumber! - 1)
        setUserAnswer('')
        setResponseTime(0)
        setStartTime(new Date())
        
        // Clear last spoken question to allow new question to be spoken
        lastSpokenQuestion.current = null
        
        // Delay speech to avoid overlap  
        setTimeout(() => {
          if (nextResult.question) {
            speakQuestion(nextResult.question.questionText)
          }
        }, 800)
      }
    } catch (error) {
      console.error('Failed to skip question:', error)
      toast.error('Failed to skip question')
    }
  }

  const endInterview = async () => {
    if (!interview) return

    // Stop all speech first
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current)
      speechTimeoutRef.current = null
    }
    window.speechSynthesis?.cancel()
    setIsPlaying(false)

    try {
      console.log('Manual interview end, stopping speech and navigating to feedback')
      console.log('Feedback URL will be:', `/interview/${interview.id}/feedback`)
      
      const result = await interviewService.completeInterview(interview.id)
      console.log('Interview completion result:', result)
      toast.success('Interview ended')
      
      // Wait a bit longer to ensure feedback is generated
      setTimeout(async () => {
        console.log('Navigating to feedback page...')
        navigate(`/interview/${interview.id}/feedback`)
      }, 2000)
    } catch (error) {
      console.error('Failed to end interview:', error)
      toast.error('Failed to end interview')
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (!interview || !currentQuestion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading interview...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 text-white">
      {/* Header */}
      <div className="border-b border-blue-800 bg-blue-900/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-semibold">{interview.role} Interview</h1>
            <p className="text-blue-200 text-sm">
              Question {questionIndex + 1} of {totalQuestions}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-blue-200">
              <Clock className="w-4 h-4" />
              <span>{formatTime(responseTime)}</span>
            </div>
            
            <Button
              variant="outline"
              onClick={endInterview}
              className="text-white border-white hover:bg-white hover:text-blue-900"
            >
              End Interview
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="max-w-4xl mx-auto px-6 py-2">
        <div className="w-full bg-blue-800 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-green-400 to-blue-400 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((questionIndex + 1) / totalQuestions) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Question Card */}
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white mb-8">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl text-white">
                      {currentQuestion.questionText}
                    </CardTitle>
                    <div className="flex items-center space-x-4 mt-2 text-blue-200 text-sm">
                      <span className="bg-blue-800 px-2 py-1 rounded">
                        {currentQuestion.questionType}
                      </span>
                      <span className="bg-purple-800 px-2 py-1 rounded">
                        {currentQuestion.difficulty}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => speakQuestion(currentQuestion.questionText)}
                      disabled={isPlaying}
                      className="text-white hover:bg-white/20"
                    >
                      {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Answer Section */}
            <Card className="bg-white/10 backdrop-blur-sm border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center space-x-2">
                  <MessageCircle className="w-5 h-5" />
                  <span>Your Answer</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Voice Recording */}
                <div className="flex justify-center">
                  <Button
                    onClick={isRecording ? stopRecording : startRecording}
                    size="lg"
                    className={`w-20 h-20 rounded-full ${
                      isRecording 
                        ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                  </Button>
                </div>
                
                <div className="text-center space-y-2">
                  <p className="text-blue-200 text-sm">
                    {isRecording ? '🎤 Recording... Click to stop' : 'Click to start recording your answer'}
                  </p>
                  
                  {/* Live Transcript Display */}
                  {isListening && transcript && (
                    <div className="bg-blue-800/30 border border-blue-600/50 rounded-lg p-3">
                      <p className="text-xs text-blue-300 mb-1">Live transcript:</p>
                      <p className="text-blue-100 italic">"{transcript}"</p>
                    </div>
                  )}
                </div>

                {/* Text Answer */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-blue-200">
                    Your Answer {userAnswer && `(${userAnswer.length} characters)`}
                  </label>
                  <textarea
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Type your answer here or use voice recording above..."
                    className="w-full h-32 p-4 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-200 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all"
                  />
                  <div className="flex justify-between items-center text-xs text-blue-300">
                    <span>💡 You can edit the transcribed text before submitting</span>
                    {userAnswer && (
                      <button
                        type="button"
                        onClick={() => setUserAnswer('')}
                        className="hover:text-blue-100 transition-colors"
                      >
                        Clear text
                      </button>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-between items-center">
                  <Button
                    variant="outline"
                    onClick={skipQuestion}
                    className="text-white border-white/50 hover:bg-white/10"
                  >
                    <SkipForward className="w-4 h-4 mr-2" />
                    Skip Question
                  </Button>
                  
                  <Button
                    onClick={submitAnswer}
                    disabled={!userAnswer.trim() && !isRecording}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {isRecording ? 'Stop & Submit' : 'Submit & Continue'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Voice Settings */}
      <div className="fixed bottom-4 right-4">
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
          <div className="flex items-center space-x-2 text-white text-sm">
            <Volume2 className="w-4 h-4" />
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={voiceSettings.enabled}
                onChange={(e) => setVoiceSettings({ enabled: e.target.checked })}
                className="rounded"
              />
              <span>Voice enabled</span>
            </label>
          </div>
        </Card>
      </div>
    </div>
  )
}