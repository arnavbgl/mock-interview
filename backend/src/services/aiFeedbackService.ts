import OpenAI from 'openai'
import { logger } from '@/utils/logger'

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null

export interface AIFeedbackRequest {
  role: string
  experienceLevel: string
  questions: Array<{
    questionText: string
    questionType: string
    userAnswer: string
    responseTime: number
  }>
  userProfile?: {
    skills?: string[]
    experience?: string
    currentRole?: string
  }
}

export interface AIFeedbackResponse {
  overallScore: number
  technicalScore: number
  communicationScore: number
  confidenceScore: number
  fluencyScore: number
  strengths: string[]
  weaknesses: string[]
  improvements: string[]
  recommendations: string[]
  summaryText: string
  detailedAnalysis: string
}

export class AIFeedbackService {
  
  async generateAIFeedback(request: AIFeedbackRequest): Promise<AIFeedbackResponse | null> {
    if (!openai) {
      logger.warn('OpenAI API key not configured, skipping AI feedback generation')
      return null
    }

    try {
      const prompt = this.buildFeedbackPrompt(request)
      
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3, // Lower temperature for more consistent feedback
        max_tokens: 1500,
      })

      const response = completion.choices[0]?.message?.content
      if (!response) {
        throw new Error('No response from OpenAI')
      }

      return this.parseFeedbackResponse(response)
    } catch (error) {
      logger.error('Failed to generate AI feedback:', error)
      return null
    }
  }

  private getSystemPrompt(): string {
    return `
You are an expert interview coach and HR professional with 20+ years of experience in technical and behavioral interviews. Your role is to provide honest, constructive, and actionable feedback to help candidates improve their interview performance.

ANALYSIS FRAMEWORK:
1. Content Quality: Assess technical accuracy, depth of knowledge, and relevance
2. Communication Skills: Evaluate clarity, structure, and articulation
3. Confidence Level: Analyze delivery, conviction, and presence
4. Completeness: Check if answers address all aspects of questions
5. Professional Maturity: Assess experience demonstration and industry awareness

SCORING CRITERIA (0-100 scale):
- 90-100: Exceptional - Industry expert level, hiring manager would be impressed
- 80-89: Strong - Good candidate, minor areas for improvement
- 70-79: Competent - Meets requirements with some development needed
- 60-69: Developing - Shows potential but needs significant improvement
- 50-59: Weak - Major gaps, substantial coaching required
- Below 50: Poor - Not interview-ready, extensive preparation needed

FEEDBACK GUIDELINES:
- Be honest but constructive
- Provide specific, actionable advice
- Reference actual content from their answers
- Balance strengths with areas for improvement
- Include industry-specific recommendations
- Focus on both technical and soft skills
- Consider their experience level when evaluating

OUTPUT: Provide structured JSON feedback that helps the candidate understand exactly how to improve.
    `
  }

  private buildFeedbackPrompt(request: AIFeedbackRequest): string {
    const { role, experienceLevel, questions, userProfile } = request
    
    const answeredQuestions = questions.filter(q => q.userAnswer && q.userAnswer.trim().length > 0)
    
    let prompt = `
INTERVIEW ANALYSIS REQUEST

CANDIDATE PROFILE:
- Target Role: ${role}
- Experience Level: ${experienceLevel}
- Background: ${userProfile?.currentRole || 'Not specified'}
- Skills: ${userProfile?.skills?.join(', ') || 'Not specified'}
- Years of Experience: ${userProfile?.experience || 'Not specified'}

INTERVIEW PERFORMANCE:
Total Questions: ${questions.length}
Questions Answered: ${answeredQuestions.length}
Completion Rate: ${Math.round((answeredQuestions.length / questions.length) * 100)}%

DETAILED Q&A ANALYSIS:
${questions.map((q, index) => `
Question ${index + 1} [${q.questionType}]:
"${q.questionText}"

Candidate Answer:
"${q.userAnswer || '[No answer provided]'}"

Response Time: ${q.responseTime}s
`).join('\n')}

ANALYSIS REQUIREMENTS:
1. Evaluate each answer for technical accuracy, completeness, and professionalism
2. Assess communication clarity and structure
3. Analyze confidence and delivery based on response content
4. Consider appropriateness for the ${experienceLevel} level and ${role} position
5. Identify specific strengths and improvement areas
6. Provide actionable recommendations for better performance

Please provide detailed feedback in the following JSON format:
{
  "overallScore": 0-100,
  "technicalScore": 0-100,
  "communicationScore": 0-100,
  "confidenceScore": 0-100,
  "fluencyScore": 0-100,
  "strengths": ["specific strength 1", "specific strength 2", ...],
  "weaknesses": ["specific weakness 1", "specific weakness 2", ...],
  "improvements": ["actionable improvement 1", "actionable improvement 2", ...],
  "recommendations": ["specific recommendation 1", "specific recommendation 2", ...],
  "summaryText": "overall performance summary",
  "detailedAnalysis": "comprehensive analysis of performance with specific examples"
}
    `

    return prompt.trim()
  }

  private parseFeedbackResponse(response: string): AIFeedbackResponse {
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      // Validate and ensure all required fields are present
      return {
        overallScore: this.validateScore(parsed.overallScore),
        technicalScore: this.validateScore(parsed.technicalScore),
        communicationScore: this.validateScore(parsed.communicationScore),
        confidenceScore: this.validateScore(parsed.confidenceScore),
        fluencyScore: this.validateScore(parsed.fluencyScore),
        strengths: this.validateArray(parsed.strengths),
        weaknesses: this.validateArray(parsed.weaknesses),
        improvements: this.validateArray(parsed.improvements),
        recommendations: this.validateArray(parsed.recommendations),
        summaryText: parsed.summaryText || 'Feedback analysis completed.',
        detailedAnalysis: parsed.detailedAnalysis || 'Detailed analysis not available.'
      }
    } catch (error) {
      logger.error('Failed to parse AI feedback response:', error)
      
      // Return fallback feedback if parsing fails
      return {
        overallScore: 65,
        technicalScore: 65,
        communicationScore: 65,
        confidenceScore: 65,
        fluencyScore: 65,
        strengths: ['Participated in the interview process'],
        weaknesses: ['AI analysis could not be completed'],
        improvements: ['Continue practicing interview skills'],
        recommendations: ['Try the interview again for better analysis'],
        summaryText: 'Interview completed. AI analysis temporarily unavailable.',
        detailedAnalysis: 'Unable to generate detailed analysis at this time. Please try again.'
      }
    }
  }

  private validateScore(score: any): number {
    const numScore = Number(score)
    if (isNaN(numScore) || numScore < 0 || numScore > 100) {
      return 65 // Default score
    }
    return Math.round(numScore)
  }

  private validateArray(arr: any): string[] {
    if (!Array.isArray(arr)) {
      return []
    }
    return arr.filter(item => typeof item === 'string' && item.trim().length > 0)
  }
}

export const aiFeedbackService = new AIFeedbackService()
