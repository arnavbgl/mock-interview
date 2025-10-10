import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { logger } from '@/utils/logger';
import { aiInterviewerService } from '@/services/aiInterviewerService';
import { aiFeedbackService } from '@/services/aiFeedbackService';
import { 
  interviewCreateSchema, 
  questionResponseSchema,
  ApiResponse,
  InterviewStatus 
} from '@/types';
import { 
  NotFoundError, 
  ValidationError,
  UnauthorizedError,
  ConflictError
} from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';

export class InterviewController {
  async createInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const validatedData = interviewCreateSchema.parse(req.body);
      const { role, experienceLevel, interviewType, duration, language } = validatedData;

      // Get user profile for context
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: req.user.id },
      });

      // Create interview
      const interview = await prisma.interview.create({
        data: {
          userId: req.user.id,
          role,
          experienceLevel,
          interviewType,
          duration,
          language,
          status: InterviewStatus.SCHEDULED,
        },
      });

      logger.info(`Interview created: ${interview.id} for user: ${req.user.email}`);

      const response: ApiResponse = {
        success: true,
        data: { interview },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getInterviews(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { page = 1, limit = 10, status, role } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const where: any = { userId: req.user.id };
      if (status) where.status = status;
      if (role) where.role = role;

      const [interviews, total] = await Promise.all([
        prisma.interview.findMany({
          where,
          include: {
            feedback: {
              select: {
                overallScore: true,
                technicalScore: true,
                communicationScore: true,
              },
            },
            _count: {
              select: {
                questions: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: Number(limit),
        }),
        prisma.interview.count({ where }),
      ]);

      const response: ApiResponse = {
        success: true,
        data: { interviews },
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
          feedback: true,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      const response: ApiResponse = {
        success: true,
        data: { interview },
      };

      // Add cache-busting headers to ensure fresh data
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async startInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      if (interview.status !== InterviewStatus.SCHEDULED) {
        throw new ConflictError('Interview has already been started or completed');
      }

      // Get user profile for AI context
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: req.user.id },
      });

      logger.info(`Starting interview for user: ${req.user.id}, role: ${interview.role}, type: ${interview.interviewType}`);

      // Check if questions already exist for this interview
      const existingQuestions = await prisma.interviewQuestion.findMany({
        where: { interviewId: interview.id },
      });

      if (existingQuestions.length > 0) {
        logger.warn(`Questions already exist for interview ${interview.id}, using existing questions`);
        
        const response: ApiResponse = {
          success: true,
          data: { 
            interview: { ...interview, status: InterviewStatus.IN_PROGRESS },
            currentQuestion: existingQuestions[0],
            totalQuestions: existingQuestions.length,
          },
        };
        return res.json(response);
      }

      // Generate initial questions using AI
      const questionCount = this.getQuestionCount(interview.interviewType, interview.duration);
      
      logger.info(`Generating ${questionCount} questions for ${interview.interviewType} interview`);
      
      const aiQuestions = await aiInterviewerService.generateQuestions({
        role: interview.role,
        experienceLevel: interview.experienceLevel,
        userProfile,
        questionCount,
      });

      logger.info(`Successfully generated ${aiQuestions.questions.length} questions`);

      // Log each question before saving
      aiQuestions.questions.forEach((q, index) => {
        logger.info(`Question ${index + 1}: ${q.text.substring(0, 80)}...`);
      });

      // Save questions to database
      const questions = await Promise.all(
        aiQuestions.questions.map((q, index) =>
          prisma.interviewQuestion.create({
            data: {
              interviewId: interview.id,
              questionText: q.text,
              questionType: q.type.toString(),
              category: q.category.toString(),
              difficulty: q.difficulty.toString(),
              order: index + 1,
            },
          })
        )
      );

      // Update interview status
      const updatedInterview = await prisma.interview.update({
        where: { id: interview.id },
        data: {
          status: InterviewStatus.IN_PROGRESS,
          startedAt: new Date(),
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
            take: 1, // Return first question
          },
        },
      });

      logger.info(`Interview started: ${interview.id} with ${questions.length} questions`);

      const response: ApiResponse = {
        success: true,
        data: { 
          interview: updatedInterview,
          currentQuestion: updatedInterview.questions[0],
          totalQuestions: questions.length,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getNextQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id, currentQuestionId } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
          status: InterviewStatus.IN_PROGRESS,
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found or not in progress');
      }

      // Find current question index
      const currentIndex = interview.questions.findIndex(q => q.id === currentQuestionId);
      const nextQuestion = interview.questions[currentIndex + 1];

      if (!nextQuestion) {
        // No more questions, interview should be completed
        const response: ApiResponse = {
          success: true,
          data: { 
            message: 'No more questions. Interview can be completed.',
            isCompleted: true,
          },
        };
        return res.json(response);
      }

      const response: ApiResponse = {
        success: true,
        data: { 
          question: nextQuestion,
          questionNumber: currentIndex + 2,
          totalQuestions: interview.questions.length,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async answerQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id, questionId } = req.params;
      const { userAnswer, responseTime, confidence } = req.body;

      // Verify interview and question belong to user
      const question = await prisma.interviewQuestion.findFirst({
        where: {
          id: questionId,
          interview: {
            id,
            userId: req.user.id,
          },
        },
        include: { interview: true },
      });

      if (!question) {
        throw new NotFoundError('Question not found');
      }

      if (question.interview.status !== InterviewStatus.IN_PROGRESS) {
        throw new ConflictError('Interview is not in progress');
      }

      // Update question with user response
      const updatedQuestion = await prisma.interviewQuestion.update({
        where: { id: questionId },
        data: {
          userAnswer,
          responseTime,
          confidence,
        },
      });

      // Generate follow-up question if enabled
      let followUpQuestion = null;
      if (userAnswer && !question.followUpGenerated) {
        try {
          const followUp = await aiInterviewerService.generateFollowUpQuestion(
            question.questionText,
            userAnswer,
            question.interview.role,
            question.interview.experienceLevel
          );

          await prisma.interviewQuestion.update({
            where: { id: questionId },
            data: {
              followUpGenerated: true,
              followUpQuestion: followUp,
            },
          });

          followUpQuestion = followUp;
        } catch (error) {
          logger.warn('Failed to generate follow-up question:', error);
        }
      }

      logger.info(`Question answered: ${questionId} in interview: ${id}`);

      const response: ApiResponse = {
        success: true,
        data: { 
          question: updatedQuestion,
          followUpQuestion,
          message: 'Answer recorded successfully',
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async completeInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
          status: InterviewStatus.IN_PROGRESS,
        },
        include: {
          questions: true,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found or not in progress');
      }

      // Generate feedback based on answers
      const feedback = await this.generateInterviewFeedback(interview);
      
      // Create feedback record
      const createdFeedback = await prisma.interviewFeedback.create({
        data: {
          interviewId: interview.id,
          ...feedback,
        },
      });

      // Update interview status and get complete interview with feedback
      const completedInterview = await prisma.interview.update({
        where: { id: interview.id },
        data: {
          status: InterviewStatus.COMPLETED,
          completedAt: new Date(),
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
          feedback: true,
        },
      });

      // Update user progress
      await this.updateUserProgress(req.user.id);

      logger.info(`Interview completed: ${interview.id} with feedback generated`);

      const response: ApiResponse = {
        success: true,
        data: { 
          interview: completedInterview,
          message: 'Interview completed successfully',
        },
      };

      // Add cache-busting headers
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async cancelInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      if (interview.status === InterviewStatus.COMPLETED) {
        throw new ConflictError('Cannot cancel a completed interview');
      }

      const cancelledInterview = await prisma.interview.update({
        where: { id: interview.id },
        data: {
          status: InterviewStatus.CANCELLED,
        },
      });

      logger.info(`Interview cancelled: ${interview.id}`);

      const response: ApiResponse = {
        success: true,
        data: { 
          interview: cancelledInterview,
          message: 'Interview cancelled successfully',
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getInterviewQuestions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      const response: ApiResponse = {
        success: true,
        data: { 
          questions: interview.questions,
          totalQuestions: interview.questions.length,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;
      const updates = req.body;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      // Only allow certain fields to be updated
      const allowedUpdates = ['role', 'experienceLevel', 'interviewType', 'duration', 'language'];
      const filteredUpdates = Object.keys(updates)
        .filter(key => allowedUpdates.includes(key))
        .reduce((obj: any, key) => {
          obj[key] = updates[key];
          return obj;
        }, {});

      const updatedInterview = await prisma.interview.update({
        where: { id },
        data: filteredUpdates,
      });

      const response: ApiResponse = {
        success: true,
        data: { interview: updatedInterview },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async deleteInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: { 
          id,
          userId: req.user.id,
        },
      });

      if (!interview) {
        throw new NotFoundError('Interview not found');
      }

      await prisma.interview.delete({
        where: { id },
      });

      logger.info(`Interview deleted: ${id}`);

      const response: ApiResponse = {
        success: true,
        data: { message: 'Interview deleted successfully' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  private getQuestionCount(interviewType: string, duration: number): number {
    switch (interviewType) {
      case 'RAPID_FIRE':
        return Math.min(10, Math.floor(duration / 2)); // 2 minutes per question
      case 'TECHNICAL_ONLY':
        return Math.min(8, Math.floor(duration / 5)); // 5 minutes per question
      case 'BEHAVIORAL_ONLY':
        return Math.min(6, Math.floor(duration / 8)); // 8 minutes per question
      case 'FULL_LENGTH':
        return Math.min(12, Math.floor(duration / 4)); // 4 minutes per question
      default:
        return Math.min(10, Math.floor(duration / 3)); // 3 minutes per question
    }
  }

  private async generateInterviewFeedback(interview: any): Promise<any> {
    try {
      const questions = interview.questions || [];
      const answeredQuestions = questions.filter((q: any) => q.userAnswer && q.userAnswer.trim().length > 0);
      const totalQuestions = questions.length;
      const questionsAnswered = answeredQuestions.length;

      // Calculate completion rate
      const completionRate = totalQuestions > 0 ? (questionsAnswered / totalQuestions) * 100 : 0;

      // Get user profile for AI analysis
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: interview.userId }
      });

      // Try to generate AI-powered feedback
      let aiFeedback = null;
      if (answeredQuestions.length > 0) {
        try {
          aiFeedback = await aiFeedbackService.generateAIFeedback({
            role: interview.role,
            experienceLevel: interview.experienceLevel,
            questions: questions.map((q: any) => ({
              questionText: q.questionText,
              questionType: q.questionType,
              userAnswer: q.userAnswer || '',
              responseTime: q.responseTime || 60
            })),
            userProfile: userProfile ? {
              skills: userProfile.skills ? JSON.parse(userProfile.skills) : [],
              experience: userProfile.experience || undefined,
              currentRole: userProfile.currentRole || undefined
            } : undefined
          });
          
          if (aiFeedback) {
            logger.info(`AI feedback generated successfully for interview ${interview.id}`);
          }
        } catch (error) {
          logger.error('Failed to generate AI feedback, falling back to rule-based analysis:', error);
        }
      }

      // Use AI feedback if available, otherwise fall back to rule-based analysis
      if (aiFeedback) {
        return {
          overallScore: aiFeedback.overallScore,
          technicalScore: aiFeedback.technicalScore,
          communicationScore: aiFeedback.communicationScore,
          confidenceScore: aiFeedback.confidenceScore,
          fluencyScore: aiFeedback.fluencyScore,
          strengths: JSON.stringify(aiFeedback.strengths),
          weaknesses: JSON.stringify(aiFeedback.weaknesses),
          improvements: JSON.stringify(aiFeedback.improvements),
          recommendations: JSON.stringify(aiFeedback.recommendations),
          avgResponseTime: answeredQuestions.length > 0 ?
            Math.round(answeredQuestions.reduce((sum: number, q: any) => sum + (q.responseTime || 60), 0) / answeredQuestions.length) :
            0,
          totalQuestions,
          questionsAnswered,
          summaryText: aiFeedback.summaryText,
          detailedAnalysis: aiFeedback.detailedAnalysis,
        };
      }

      // Fallback to rule-based analysis if AI is not available

      // Analyze answers quality (basic implementation)
      let totalAnswerQuality = 0;
      let communicationScore = 0;
      let technicalScore = 0;
      let confidenceScore = 0;

      answeredQuestions.forEach((question: any) => {
        const answerLength = question.userAnswer.length;
        const responseTime = question.responseTime || 60;

        // Basic scoring based on answer length and response time
        let questionScore = 0;
        
        // Answer quality (30-100 based on length)
        if (answerLength > 200) questionScore += 40; // Detailed answer
        else if (answerLength > 100) questionScore += 30; // Good answer
        else if (answerLength > 50) questionScore += 20; // Basic answer
        else if (answerLength > 10) questionScore += 10; // Minimal answer
        else questionScore += 0; // Very poor or skipped

        // Response time bonus (0-20 points)
        if (responseTime < 30) questionScore += 20; // Quick response
        else if (responseTime < 60) questionScore += 15; // Good response time
        else if (responseTime < 120) questionScore += 10; // Acceptable
        else questionScore += 5; // Slow response

        // Content quality check (basic keyword analysis)
        const answerLower = question.userAnswer.toLowerCase();
        const hasKeywords = answerLower.includes('experience') || 
                           answerLower.includes('project') || 
                           answerLower.includes('team') || 
                           answerLower.includes('challenge') ||
                           answerLower.includes('solution') ||
                           answerLower.includes('result');
        
        if (hasKeywords) questionScore += 20; // Bonus for relevant content

        questionScore = Math.min(questionScore, 100); // Cap at 100
        totalAnswerQuality += questionScore;

        // Assign to different categories based on question type
        if (question.questionType === 'TECHNICAL' || question.questionType === 'CODING') {
          technicalScore += questionScore;
        } else if (question.questionType === 'BEHAVIORAL' || question.questionType === 'HR') {
          communicationScore += questionScore;
        }
      });

      // Calculate scores
      const avgAnswerQuality = answeredQuestions.length > 0 ? totalAnswerQuality / answeredQuestions.length : 0;
      
      // Overall score combines completion rate and answer quality
      const overallScore = Math.round((completionRate * 0.3) + (avgAnswerQuality * 0.7));
      
      // Calculate individual scores
      const technicalQuestions = questions.filter((q: any) => q.questionType === 'TECHNICAL' || q.questionType === 'CODING');
      const communicationQuestions = questions.filter((q: any) => q.questionType === 'BEHAVIORAL' || q.questionType === 'HR');
      
      const finalTechnicalScore = technicalQuestions.length > 0 ? 
        Math.round(technicalScore / technicalQuestions.length) : overallScore;
      const finalCommunicationScore = communicationQuestions.length > 0 ? 
        Math.round(communicationScore / communicationQuestions.length) : overallScore;
      
      // Confidence based on answer length and response time
      confidenceScore = Math.round(avgAnswerQuality * 0.8); // Slightly lower than overall
      
      // Fluency score (similar to confidence for now)
      const fluencyScore = Math.round(avgAnswerQuality * 0.9);

      // Calculate average response time
      const avgResponseTime = answeredQuestions.length > 0 ?
        Math.round(answeredQuestions.reduce((sum: number, q: any) => sum + (q.responseTime || 60), 0) / answeredQuestions.length) :
        0;

      // Generate strengths and weaknesses
      const strengths = [];
      const weaknesses = [];
      const improvements = [];
      const recommendations = [];

      if (completionRate >= 80) {
        strengths.push('Good interview completion rate');
      } else {
        weaknesses.push('Did not complete all interview questions');
        improvements.push('Try to answer all questions even if briefly');
      }

      if (avgAnswerQuality >= 70) {
        strengths.push('Provided detailed and thoughtful responses');
      } else {
        weaknesses.push('Answers could be more detailed and specific');
        improvements.push('Provide more specific examples and details in your answers');
      }

      if (avgResponseTime <= 45) {
        strengths.push('Quick and confident responses');
      } else {
        improvements.push('Practice answering common interview questions to improve response time');
      }

      // Add general recommendations
      recommendations.push('Practice the STAR method for behavioral questions');
      recommendations.push('Research common interview questions for your target role');
      if (finalTechnicalScore < 70) {
        recommendations.push('Review technical concepts relevant to your field');
      }
      if (finalCommunicationScore < 70) {
        recommendations.push('Practice explaining complex concepts in simple terms');
      }

      const summaryText = questionsAnswered === 0 
        ? 'No answers were provided during this interview. Consider taking more time to respond to questions.'
        : `You answered ${questionsAnswered} out of ${totalQuestions} questions with an average quality score of ${Math.round(avgAnswerQuality)}%. ${
            overallScore >= 80 ? 'Great job! You demonstrated strong interview skills.' :
            overallScore >= 60 ? 'Good effort! There are areas for improvement.' :
            'This interview shows significant room for growth. Keep practicing!'
          }`;

      return {
        overallScore: Math.max(overallScore, 1), // Minimum 1 point
        technicalScore: Math.max(finalTechnicalScore, 1),
        communicationScore: Math.max(finalCommunicationScore, 1),
        confidenceScore: Math.max(confidenceScore, 1),
        fluencyScore: Math.max(fluencyScore, 1),
        strengths: JSON.stringify(strengths),
        weaknesses: JSON.stringify(weaknesses),
        improvements: JSON.stringify(improvements),
        recommendations: JSON.stringify(recommendations),
        avgResponseTime,
        totalQuestions,
        questionsAnswered,
        summaryText,
        detailedAnalysis: `Interview completion: ${Math.round(completionRate)}%. Answer quality: ${Math.round(avgAnswerQuality)}%. Areas to focus on: ${weaknesses.length > 0 ? weaknesses.join(', ') : 'Continue practicing to maintain performance'}.`,
      };
    } catch (error) {
      logger.error('Failed to generate feedback:', error);
      
      // Return basic feedback if generation fails
      return {
        overallScore: 50,
        technicalScore: 50,
        communicationScore: 50,
        confidenceScore: 50,
        fluencyScore: 50,
        strengths: JSON.stringify(['Completed the interview']),
        weaknesses: JSON.stringify(['Needs more practice']),
        improvements: JSON.stringify(['Continue practicing mock interviews']),
        recommendations: JSON.stringify(['Practice common interview questions']),
        avgResponseTime: 60,
        totalQuestions: interview.questions?.length || 0,
        questionsAnswered: interview.questions?.filter((q: any) => q.userAnswer)?.length || 0,
        summaryText: 'Interview completed. Continue practicing to improve your skills.',
        detailedAnalysis: 'Basic feedback generated. For more detailed analysis, ensure all questions are answered.',
      };
    }
  }

  private async updateUserProgress(userId: string): Promise<void> {
    try {
      // Get latest interview scores
      const latestInterviews = await prisma.interview.findMany({
        where: { 
          userId,
          status: InterviewStatus.COMPLETED,
        },
        include: { feedback: true },
        orderBy: { completedAt: 'desc' },
        take: 10,
      });

      const completedWithFeedback = latestInterviews.filter(i => i.feedback);
      
      if (completedWithFeedback.length === 0) return;

      const avgOverallScore = completedWithFeedback.reduce(
        (sum, interview) => sum + (interview.feedback?.overallScore || 0), 
        0
      ) / completedWithFeedback.length;

      const avgTechnicalScore = completedWithFeedback.reduce(
        (sum, interview) => sum + (interview.feedback?.technicalScore || 0), 
        0
      ) / completedWithFeedback.length;

      const avgCommunicationScore = completedWithFeedback.reduce(
        (sum, interview) => sum + (interview.feedback?.communicationScore || 0), 
        0
      ) / completedWithFeedback.length;

      const avgConfidenceScore = completedWithFeedback.reduce(
        (sum, interview) => sum + (interview.feedback?.confidenceScore || 0), 
        0
      ) / completedWithFeedback.length;

      // Update or create progress record
      await prisma.userProgress.upsert({
        where: { userId },
        update: {
          totalInterviews: latestInterviews.length,
          avgOverallScore,
          avgTechnicalScore,
          avgCommunicationScore,
          avgConfidenceScore,
          lastInterviewDate: new Date(),
        },
        create: {
          userId,
          totalInterviews: latestInterviews.length,
          avgOverallScore,
          avgTechnicalScore,
          avgCommunicationScore,
          avgConfidenceScore,
          lastInterviewDate: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to update user progress:', error);
    }
  }
}

export const interviewController = new InterviewController();
