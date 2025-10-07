import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Play, Clock, Target, Mic, FileText, Zap, Upload, X, CheckCircle } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { interviewService } from '@/services/interviewService'
import { resumeService, ResumeData } from '@/services/resumeService'
import { ExperienceLevel, InterviewType } from '@/types'

const interviewSetupSchema = z.object({
  role: z.string().min(1, 'Role is required'),
  experienceLevel: z.nativeEnum(ExperienceLevel),
  interviewType: z.nativeEnum(InterviewType),
  duration: z.number().min(5).max(120),
})

type InterviewSetupForm = z.infer<typeof interviewSetupSchema>

const roles = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Product Manager',
  'Software Engineer',
  'DevOps Engineer',
  'UI/UX Designer',
  'Business Analyst',
  'Project Manager',
]

const experienceLevels = [
  { value: ExperienceLevel.FRESHER, label: 'Fresher (0-1 year)', description: 'Entry level positions' },
  { value: ExperienceLevel.JUNIOR_1_3, label: 'Junior (1-3 years)', description: 'Junior developer roles' },
  { value: ExperienceLevel.MID_3_7, label: 'Mid-level (3-7 years)', description: 'Experienced developer roles' },
  { value: ExperienceLevel.SENIOR_7_PLUS, label: 'Senior (7+ years)', description: 'Senior and lead positions' },
]

const interviewTypes = [
  { 
    value: InterviewType.RAPID_FIRE, 
    label: 'Rapid Fire', 
    description: 'Quick questions, 5-10 minutes',
    icon: Zap,
    duration: 10
  },
  { 
    value: InterviewType.TECHNICAL_ONLY, 
    label: 'Technical Only', 
    description: 'Focus on technical skills',
    icon: FileText,
    duration: 30
  },
  { 
    value: InterviewType.BEHAVIORAL_ONLY, 
    label: 'Behavioral Only', 
    description: 'Soft skills and experience',
    icon: Target,
    duration: 25
  },
  { 
    value: InterviewType.FULL_LENGTH, 
    label: 'Full Interview', 
    description: 'Complete interview experience',
    icon: Clock,
    duration: 45
  },
  { 
    value: InterviewType.MIXED, 
    label: 'Mixed Format', 
    description: 'Technical + Behavioral',
    icon: Mic,
    duration: 35
  },
]

export const InterviewSetup: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [selectedType, setSelectedType] = useState<InterviewType | null>(null)
  const [resumeData, setResumeData] = useState<ResumeData | null>(null)
  const [isUploadingResume, setIsUploadingResume] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<InterviewSetupForm>({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: {
      duration: 30,
    },
  })

  const watchedType = watch('interviewType')

  // Load existing resume data on component mount
  useEffect(() => {
    const loadResumeData = async () => {
      try {
        const { data } = await resumeService.getResumeData()
        if (data) {
          setResumeData(data)
        }
      } catch (error) {
        console.error('Failed to load resume data:', error)
      }
    }
    loadResumeData()
  }, [])

  const handleResumeUpload = async (file: File) => {
    if (!file) return

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload PDF or DOCX files only')
      return
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB')
      return
    }

    setIsUploadingResume(true)
    try {
      const response = await resumeService.uploadResume(file)
      setResumeData({
        fileName: response.data.fileName,
        skills: response.data.parsed.skills,
        experience: response.data.parsed.experience,
        projects: response.data.parsed.projects,
        education: response.data.parsed.education,
        currentRole: response.data.parsed.currentRole,
        companies: response.data.parsed.companies,
        achievements: response.data.parsed.achievements,
        uploadedAt: new Date().toISOString()
      })
      toast.success('Resume uploaded and analyzed successfully!')
    } catch (error) {
      console.error('Failed to upload resume:', error)
      toast.error('Failed to upload resume. Please try again.')
    } finally {
      setIsUploadingResume(false)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      handleResumeUpload(file)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleResumeUpload(file)
    }
  }

  const removeResume = async () => {
    try {
      await resumeService.deleteResume()
      setResumeData(null)
      toast.success('Resume removed successfully')
    } catch (error) {
      console.error('Failed to remove resume:', error)
      toast.error('Failed to remove resume')
    }
  }

  const onSubmit = async (data: InterviewSetupForm) => {
    setIsLoading(true)
    try {
      const { interview } = await interviewService.createInterview(data)
      toast.success('Interview created! Starting now...')
      navigate(`/interview/${interview.id}`)
    } catch (error) {
      console.error('Failed to create interview:', error)
      toast.error('Failed to create interview. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleTypeSelect = (type: InterviewType, defaultDuration: number) => {
    setSelectedType(type)
    setValue('interviewType', type)
    setValue('duration', defaultDuration)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Setup Your Mock Interview</h1>
        <p className="text-gray-600 mt-2">Configure your personalized interview experience</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Role Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="w-5 h-5 text-blue-600" />
              <span>Target Role</span>
            </CardTitle>
            <CardDescription>
              Select the position you're preparing for
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label htmlFor="role" className="label">Job Role</label>
                <select
                  id="role"
                  {...register('role')}
                  className="input w-full"
                >
                  <option value="">Select a role...</option>
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p className="mt-1 text-sm text-destructive">{errors.role.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Experience Level */}
        <Card>
          <CardHeader>
            <CardTitle>Experience Level</CardTitle>
            <CardDescription>
              Choose your experience level to get appropriate questions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {experienceLevels.map((level) => (
                <label
                  key={level.value}
                  className="flex items-start space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <input
                    type="radio"
                    value={level.value}
                    {...register('experienceLevel')}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-medium">{level.label}</div>
                    <div className="text-sm text-gray-600">{level.description}</div>
                  </div>
                </label>
              ))}
            </div>
            {errors.experienceLevel && (
              <p className="mt-2 text-sm text-destructive">{errors.experienceLevel.message}</p>
            )}
          </CardContent>
        </Card>

        {/* Interview Type */}
        <Card>
          <CardHeader>
            <CardTitle>Interview Format</CardTitle>
            <CardDescription>
              Choose the type of interview you want to practice
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {interviewTypes.map((type) => {
                const Icon = type.icon
                return (
                  <div
                    key={type.value}
                    onClick={() => handleTypeSelect(type.value, type.duration)}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      selectedType === type.value
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-center">
                      <Icon className={`w-8 h-8 mx-auto mb-2 ${
                        selectedType === type.value ? 'text-blue-600' : 'text-gray-400'
                      }`} />
                      <h3 className="font-medium">{type.label}</h3>
                      <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                      <p className="text-xs text-gray-500 mt-1">~{type.duration} minutes</p>
                    </div>
                  </div>
                )
              })}
            </div>
            <input type="hidden" {...register('interviewType')} />
            {errors.interviewType && (
              <p className="mt-2 text-sm text-destructive">{errors.interviewType.message}</p>
            )}
          </CardContent>
        </Card>

        {/* Duration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-green-600" />
              <span>Duration</span>
            </CardTitle>
            <CardDescription>
              Adjust the interview duration (5-120 minutes)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label htmlFor="duration" className="label">
                  Duration (minutes)
                </label>
                <Input
                  id="duration"
                  type="number"
                  min={5}
                  max={120}
                  {...register('duration', { valueAsNumber: true })}
                  error={errors.duration?.message}
                />
              </div>
              <div className="text-sm text-gray-600">
                <p>💡 <strong>Recommended durations:</strong></p>
                <ul className="mt-1 ml-4 space-y-1">
                  <li>• Quick practice: 10-15 minutes</li>
                  <li>• Standard interview: 30-45 minutes</li>
                  <li>• Comprehensive practice: 60+ minutes</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Resume Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-purple-600" />
              <span>Resume Upload</span>
            </CardTitle>
            <CardDescription>
              Upload your resume for personalized, AI-generated questions based on your experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!resumeData ? (
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                
                {isUploadingResume ? (
                  <div className="flex flex-col items-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    <p className="text-gray-600">Analyzing your resume...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-900">
                        Drag & drop your resume here
                      </p>
                      <p className="text-gray-600">or</p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-2"
                      >
                        Browse Files
                      </Button>
                    </div>
                    <div className="text-sm text-gray-500">
                      <p>Supported formats: PDF, DOCX</p>
                      <p>Maximum file size: 5MB</p>
                    </div>
                    <div className="text-xs text-blue-600 bg-blue-50 p-3 rounded-lg">
                      💡 <strong>Why upload a resume?</strong><br />
                      AI will generate personalized questions based on your skills, projects, and experience for a more realistic interview!
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Resume Success State */}
                <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                    <div>
                      <p className="font-medium text-green-900">{resumeData.fileName}</p>
                      <p className="text-sm text-green-700">Resume analyzed successfully</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={removeResume}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Resume Analysis Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-gray-700">Skills Found:</span>
                      <p className="text-gray-600">{resumeData.skills.slice(0, 5).join(', ')}{resumeData.skills.length > 5 ? '...' : ''}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Experience:</span>
                      <p className="text-gray-600">{resumeData.experience}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-gray-700">Projects:</span>
                      <p className="text-gray-600">{resumeData.projects.length} projects identified</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Education:</span>
                      <p className="text-gray-600">{resumeData.education || 'Not specified'}</p>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-green-600 bg-green-50 p-3 rounded-lg">
                  🎯 <strong>Ready for personalized interview!</strong><br />
                  Questions will be tailored to your background, skills, and experience.
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard')}
          >
            Back to Dashboard
          </Button>
          
          <Button
            type="submit"
            size="lg"
            disabled={isLoading}
            loading={isLoading}
            className="flex items-center space-x-2"
          >
            <Play className="w-5 h-5" />
            <span>Start Interview</span>
          </Button>
        </div>
      </form>

      {/* Preview */}
      {selectedType && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="text-center">
              <h3 className="font-semibold text-blue-900 mb-2">Interview Preview</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="font-medium text-blue-800">Role</div>
                  <div className="text-blue-600">{watch('role') || 'Not selected'}</div>
                </div>
                <div>
                  <div className="font-medium text-blue-800">Level</div>
                  <div className="text-blue-600">
                    {experienceLevels.find(l => l.value === watch('experienceLevel'))?.label || 'Not selected'}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-blue-800">Duration</div>
                  <div className="text-blue-600">{watch('duration')} minutes</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}