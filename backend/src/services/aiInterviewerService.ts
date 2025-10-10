import OpenAI from 'openai';
import { logger } from '@/utils/logger';
import { 
  AIQuestionRequest, 
  AIQuestionResponse, 
  QuestionType, 
  QuestionCategory, 
  DifficultyLevel,
  ExperienceLevel 
} from '@/types';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

export class AIInterviewerService {
  async generateQuestions(request: AIQuestionRequest): Promise<AIQuestionResponse> {
    try {
      // If no OpenAI API key, return fallback questions
      if (!openai) {
        logger.warn('OpenAI API key not configured, using fallback questions');
        return { questions: this.getFallbackQuestions(request) };
      }

      logger.info(`Attempting to generate questions using OpenAI for role: ${request.role}`);
      
      const prompt = this.buildQuestionPrompt(request);
      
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
        temperature: 0.7,
        max_tokens: 2000,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        throw new Error('No response from OpenAI');
      }

      const questions = this.parseQuestionResponse(response, request);
      
      // Ensure questions are unique by text
      const uniqueQuestions = questions.filter((question, index, self) => 
        index === self.findIndex(q => q.text === question.text)
      );
      
      logger.info(`Generated ${uniqueQuestions.length} unique questions for role: ${request.role} (filtered from ${questions.length})`);
      
      return { questions: uniqueQuestions };
    } catch (error) {
      logger.error('OpenAI generation failed, falling back to default questions:', error);
      
      // Always fall back to default questions if OpenAI fails
      logger.warn('Using fallback questions due to OpenAI error');
      return { questions: this.getFallbackQuestions(request) };
    }
  }

  async generateFollowUpQuestion(
    originalQuestion: string,
    userAnswer: string,
    role: string,
    experienceLevel: ExperienceLevel
  ): Promise<string> {
    try {
      // If no OpenAI API key, return a basic follow-up
      if (!openai) {
        return "Can you elaborate more on that answer?";
      }
      const prompt = `
Based on the original question and user's answer, generate a relevant follow-up question for a ${role} interview (${experienceLevel} level).

Original Question: "${originalQuestion}"
User's Answer: "${userAnswer}"

Generate a follow-up question that:
1. Builds upon their answer
2. Tests deeper understanding
3. Is appropriate for their experience level
4. Feels natural in conversation

Return only the follow-up question, no additional text.
      `;

      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an experienced technical interviewer conducting a job interview.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.6,
        max_tokens: 300,
      });

      const followUpQuestion = completion.choices[0]?.message?.content?.trim();
      
      if (!followUpQuestion) {
        throw new Error('No follow-up question generated');
      }

      logger.info('Generated follow-up question');
      return followUpQuestion;
    } catch (error) {
      logger.error('Failed to generate follow-up question:', error);
      throw new Error('Failed to generate follow-up question');
    }
  }

  private getSystemPrompt(): string {
    return `
You are an expert AI interviewer conducting technical and behavioral interviews. Your role is to:

1. Generate relevant, professional interview questions
2. Adapt difficulty based on experience level
3. Focus on role-specific competencies
4. Create questions that assess both technical and soft skills
5. Ensure questions are clear, unbiased, and actionable

Guidelines:
- Questions should be realistic and commonly asked in interviews
- Vary question types: technical, behavioral, situational, problem-solving
- Consider the candidate's background and target role
- Include follow-up patterns for deeper exploration
- Keep questions professional and inclusive
- Avoid leading questions or those with obvious answers

Response format: Provide structured JSON with question details.
    `;
  }

  private buildQuestionPrompt(request: AIQuestionRequest): string {
    const { role, experienceLevel, userProfile, previousQuestions, questionCount } = request;
    
    // Extract resume data if available
    const resumeData = this.extractResumeData(userProfile);
    
    let prompt = `
Generate ${questionCount} personalized interview questions for a ${role} position at ${experienceLevel} level.

CANDIDATE RESUME ANALYSIS:
${resumeData.summary}

Detailed Profile:
- Target Role: ${role}
- Experience Level: ${experienceLevel}
- Skills: ${resumeData.skills}
- Projects: ${resumeData.projects}
- Companies: ${resumeData.companies}
- Education: ${resumeData.education}
- Current Role: ${userProfile?.currentRole || 'Not specified'}
- Professional Experience: ${userProfile?.experience || 'Not specified'}

QUESTION GENERATION STRATEGY:
1. Start with an introduction question to break the ice
2. Ask about specific technologies/skills mentioned in their resume
3. Deep dive into their project experiences with detailed follow-ups
4. Ask role-specific technical questions based on their background
5. Include behavioral questions related to their work experience
6. Ensure minimum ${questionCount} questions with progressive difficulty

Question Mix:
- Introduction & Background: 1-2 questions
- Technical Skills (from resume): 30-40% 
- Project Experience: 20-30%
- Behavioral/Situational: 20-25%
- Role-specific advanced: 15-20%

PERSONALIZATION REQUIREMENTS:
- Reference specific skills from their resume (${resumeData.skills})
- Ask about projects they've mentioned
- Tailor difficulty to their stated experience level
- Include questions about technologies they know
- Ask about their experience at mentioned companies
- Build questions that connect their background to the target role

${previousQuestions && previousQuestions.length > 0 ? 
  `Previous Questions Asked: ${previousQuestions.join('; ')}
   Ensure new questions don't overlap with previous ones.` : ''
}

Return questions in this JSON format:
{
  "questions": [
    {
      "text": "question text here (personalized with resume details)",
      "type": "TECHNICAL|BEHAVIORAL|HR|SITUATIONAL|PROBLEM_SOLVING|CODING",
      "category": "ROLE_SPECIFIC|TECHNICAL_DEPTH|COMMUNICATION|TEAMWORK|etc",
      "difficulty": "EASY|MEDIUM|HARD|EXPERT",
      "followUpPatterns": ["pattern1", "pattern2"]
    }
  ]
}
    `;

    return prompt.trim();
  }

  private extractResumeData(userProfile: any): {
    summary: string;
    skills: string;
    projects: string;
    companies: string;
    education: string;
  } {
    if (!userProfile) {
      return {
        summary: "No resume data available. Generate general interview questions.",
        skills: "Not specified",
        projects: "Not specified", 
        companies: "Not specified",
        education: "Not specified"
      };
    }

    const skills = userProfile.skills ? JSON.parse(userProfile.skills).join(', ') : 'Not specified';
    const projects = userProfile.projects ? JSON.parse(userProfile.projects).slice(0, 3).join('; ') : 'Not specified';
    const companies = userProfile.companies ? JSON.parse(userProfile.companies).join(', ') : 'Not specified';
    const education = userProfile.education || 'Not specified';

    const summary = `
RESUME SUMMARY: 
The candidate has experience with: ${skills}. 
${projects !== 'Not specified' ? `They have worked on projects including: ${projects}.` : ''}
${companies !== 'Not specified' ? `They have experience at companies: ${companies}.` : ''}
${education !== 'Not specified' ? `Education background: ${education}.` : ''}

PERSONALIZATION STRATEGY: Create questions that specifically reference their skills, projects, and experience. Ask detailed questions about technologies they know and projects they've worked on.
    `;

    return {
      summary: summary.trim(),
      skills,
      projects,
      companies,
      education
    };
  }

  private parseQuestionResponse(response: string, request: AIQuestionRequest): AIQuestionResponse['questions'] {
    try {
      // Try to parse JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      
      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error('Invalid question format');
      }

      return parsed.questions.map((q: any) => ({
        text: q.text || 'Question text missing',
        type: this.mapQuestionType(q.type),
        category: this.mapQuestionCategory(q.category),
        difficulty: this.mapDifficultyLevel(q.difficulty, request.experienceLevel),
        followUpPatterns: Array.isArray(q.followUpPatterns) ? q.followUpPatterns : [],
      }));
    } catch (error) {
      logger.warn('Failed to parse JSON response, using fallback questions');
      return this.getFallbackQuestions(request);
    }
  }

  private mapQuestionType(type: string): QuestionType {
    const typeMap: Record<string, QuestionType> = {
      'TECHNICAL': QuestionType.TECHNICAL,
      'BEHAVIORAL': QuestionType.BEHAVIORAL,
      'HR': QuestionType.HR,
      'SITUATIONAL': QuestionType.SITUATIONAL,
      'PROBLEM_SOLVING': QuestionType.PROBLEM_SOLVING,
      'CODING': QuestionType.CODING,
    };
    
    return typeMap[type?.toUpperCase()] || QuestionType.TECHNICAL;
  }

  private mapQuestionCategory(category: string): QuestionCategory {
    const categoryMap: Record<string, QuestionCategory> = {
      'GENERAL': QuestionCategory.GENERAL,
      'ROLE_SPECIFIC': QuestionCategory.ROLE_SPECIFIC,
      'COMPANY_CULTURE': QuestionCategory.COMPANY_CULTURE,
      'LEADERSHIP': QuestionCategory.LEADERSHIP,
      'TEAMWORK': QuestionCategory.TEAMWORK,
      'CONFLICT_RESOLUTION': QuestionCategory.CONFLICT_RESOLUTION,
      'COMMUNICATION': QuestionCategory.COMMUNICATION,
      'PROBLEM_SOLVING': QuestionCategory.PROBLEM_SOLVING,
      'TECHNICAL_DEPTH': QuestionCategory.TECHNICAL_DEPTH,
      'SYSTEM_DESIGN': QuestionCategory.SYSTEM_DESIGN,
    };
    
    return categoryMap[category?.toUpperCase()] || QuestionCategory.ROLE_SPECIFIC;
  }

  private mapDifficultyLevel(difficulty: string, experienceLevel: ExperienceLevel): DifficultyLevel {
    const difficultyMap: Record<string, DifficultyLevel> = {
      'EASY': DifficultyLevel.EASY,
      'MEDIUM': DifficultyLevel.MEDIUM,
      'HARD': DifficultyLevel.HARD,
      'EXPERT': DifficultyLevel.EXPERT,
    };
    
    const mapped = difficultyMap[difficulty?.toUpperCase()];
    if (mapped) return mapped;
    
    // Default based on experience level
    switch (experienceLevel) {
      case ExperienceLevel.FRESHER:
        return DifficultyLevel.EASY;
      case ExperienceLevel.JUNIOR_1_3:
        return DifficultyLevel.MEDIUM;
      case ExperienceLevel.MID_3_7:
        return DifficultyLevel.HARD;
      case ExperienceLevel.SENIOR_7_PLUS:
        return DifficultyLevel.EXPERT;
      default:
        return DifficultyLevel.MEDIUM;
    }
  }

  private getFallbackQuestions(request: AIQuestionRequest): AIQuestionResponse['questions'] {
    // Comprehensive fallback questions (minimum 10) if AI generation fails
    logger.info(`Generating fallback questions for ${request.role} at ${request.experienceLevel} level`)
    
    const fallbackQuestions = [
      {
        text: "Tell me about yourself and your professional background.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.GENERAL,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["What specific projects have you worked on?", "How did you get started in this field?"],
      },
      {
        text: "What interests you most about this role and our company?",
        type: QuestionType.HR,
        category: QuestionCategory.COMPANY_CULTURE,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["What do you know about our company?", "How does this align with your career goals?"],
      },
      {
        text: "Describe a challenging technical problem you've solved recently.",
        type: QuestionType.TECHNICAL,
        category: QuestionCategory.PROBLEM_SOLVING,
        difficulty: this.mapDifficultyLevel('', request.experienceLevel),
        followUpPatterns: ["What was your approach?", "What technologies did you use?"],
      },
      {
        text: "Tell me about a time when you had to work with a difficult team member.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.TEAMWORK,
        difficulty: DifficultyLevel.MEDIUM,
        followUpPatterns: ["How did you handle the situation?", "What was the outcome?"],
      },
      {
        text: "What are your strengths and how do they apply to this role?",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.GENERAL,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["Can you give me an example?", "How have you developed these strengths?"],
      },
      {
        text: "Describe a project you're particularly proud of.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.ROLE_SPECIFIC,
        difficulty: DifficultyLevel.MEDIUM,
        followUpPatterns: ["What was your role in the project?", "What challenges did you face?"],
      },
      {
        text: "How do you stay updated with the latest technologies in your field?",
        type: QuestionType.TECHNICAL,
        category: QuestionCategory.TECHNICAL_DEPTH,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["What resources do you use?", "What have you learned recently?"],
      },
      {
        text: "Tell me about a time when you had to learn a new technology quickly.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.PROBLEM_SOLVING,
        difficulty: DifficultyLevel.MEDIUM,
        followUpPatterns: ["How did you approach learning it?", "How long did it take?"],
      },
      {
        text: "Where do you see yourself in 5 years?",
        type: QuestionType.HR,
        category: QuestionCategory.GENERAL,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["What skills would you like to develop?", "How does this role fit into your plan?"],
      },
      {
        text: "Describe a situation where you had to meet a tight deadline.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.PROBLEM_SOLVING,
        difficulty: DifficultyLevel.MEDIUM,
        followUpPatterns: ["How did you prioritize your tasks?", "What was the result?"],
      },
      {
        text: "What motivates you in your work?",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.GENERAL,
        difficulty: DifficultyLevel.EASY,
        followUpPatterns: ["Can you give me a specific example?", "How do you maintain motivation during difficult projects?"],
      },
      {
        text: "Tell me about a mistake you made and how you handled it.",
        type: QuestionType.BEHAVIORAL,
        category: QuestionCategory.PROBLEM_SOLVING,
        difficulty: DifficultyLevel.MEDIUM,
        followUpPatterns: ["What did you learn from it?", "How did you prevent it from happening again?"],
      }
    ];

    // Ensure we return at least the requested number of questions
    const questionsToReturn = Math.max(request.questionCount, 10);
    const selectedQuestions = fallbackQuestions.slice(0, questionsToReturn);
    
    // Ensure questions are unique by text
    const uniqueQuestions = selectedQuestions.filter((question, index, self) => 
      index === self.findIndex(q => q.text === question.text)
    );
    
    logger.info(`Returning ${uniqueQuestions.length} unique fallback questions (filtered from ${selectedQuestions.length}):`);
    uniqueQuestions.forEach((q, index) => {
      logger.info(`  ${index + 1}. ${q.text.substring(0, 50)}...`);
    });
    
    return uniqueQuestions;
  }
}

export const aiInterviewerService = new AIInterviewerService();
