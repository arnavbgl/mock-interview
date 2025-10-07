import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { ApiResponse } from '@/types';
import { UnauthorizedError } from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';

export class ProgressController {
  async getProgress(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const progress = await prisma.userProgress.findUnique({
        where: { userId: req.user.id },
      });

      const response: ApiResponse = {
        success: true,
        data: { progress },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getProgressSummary(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const userId = req.user.id;

      // Get overall statistics
      const totalInterviews = await prisma.interview.count({
        where: { userId },
      });

      const completedInterviews = await prisma.interview.count({
        where: { 
          userId,
          status: 'COMPLETED',
        },
      });

      // Get recent performance
      const recentFeedbacks = await prisma.interviewFeedback.findMany({
        where: {
          interview: { userId },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      });

      const avgRecentScore = recentFeedbacks.length > 0
        ? recentFeedbacks.reduce((sum, feedback) => sum + feedback.overallScore, 0) / recentFeedbacks.length
        : 0;

      // Get skill improvement areas
      const skillsNeeded = await this.getSkillImprovementAreas(userId);

      const response: ApiResponse = {
        success: true,
        data: {
          summary: {
            totalInterviews,
            completedInterviews,
            avgRecentScore,
            completionRate: totalInterviews > 0 ? (completedInterviews / totalInterviews) * 100 : 0,
          },
          skillsNeeded,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getAnalytics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const userId = req.user.id;

      // Performance over time
      const performanceData = await prisma.interviewFeedback.findMany({
        where: {
          interview: { userId },
        },
        include: {
          interview: {
            select: {
              completedAt: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      // Performance by role
      const rolePerformance = await prisma.interview.groupBy({
        by: ['role'],
        where: {
          userId,
          status: 'COMPLETED',
        },
        _count: { id: true },
        _avg: {
          feedback: {
            overallScore: true,
          },
        },
      });

      // Monthly trend
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const monthlyTrend = await prisma.interview.groupBy({
        by: ['createdAt'],
        where: {
          userId,
          createdAt: { gte: sixMonthsAgo },
        },
        _count: { id: true },
      });

      const response: ApiResponse = {
        success: true,
        data: {
          performanceOverTime: performanceData.map(feedback => ({
            date: feedback.interview.completedAt,
            score: feedback.overallScore,
            role: feedback.interview.role,
          })),
          rolePerformance,
          monthlyTrend,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getAchievements(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const achievements = await prisma.achievement.findMany({
        where: { userId: req.user.id },
        orderBy: [
          { isUnlocked: 'desc' },
          { unlockedAt: 'desc' },
        ],
      });

      const response: ApiResponse = {
        success: true,
        data: { achievements },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async checkAchievements(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // TODO: Implement achievement checking logic
      const response: ApiResponse = {
        success: true,
        data: { 
          message: 'Achievement checking will be implemented',
          newAchievements: [],
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getPerformanceTrends(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { period = '30' } = req.query;
      const daysBack = parseInt(period as string, 10);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysBack);

      const trends = await prisma.interviewFeedback.findMany({
        where: {
          interview: {
            userId: req.user.id,
            completedAt: { gte: startDate },
          },
        },
        include: {
          interview: {
            select: {
              completedAt: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      const response: ApiResponse = {
        success: true,
        data: { trends },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getPerformanceComparison(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // TODO: Implement performance comparison with anonymized user data
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Performance comparison will be implemented',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  private async getSkillImprovementAreas(userId: string): Promise<string[]> {
    // Get recent feedback to identify weak areas
    const recentFeedbacks = await prisma.interviewFeedback.findMany({
      where: {
        interview: { userId },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const improvements: string[] = [];

    if (recentFeedbacks.length > 0) {
      const avgTechnical = recentFeedbacks.reduce((sum, f) => sum + f.technicalScore, 0) / recentFeedbacks.length;
      const avgCommunication = recentFeedbacks.reduce((sum, f) => sum + f.communicationScore, 0) / recentFeedbacks.length;
      const avgConfidence = recentFeedbacks.reduce((sum, f) => sum + f.confidenceScore, 0) / recentFeedbacks.length;

      if (avgTechnical < 70) improvements.push('Technical Skills');
      if (avgCommunication < 70) improvements.push('Communication');
      if (avgConfidence < 70) improvements.push('Confidence');
    }

    return improvements;
  }
}

export const progressController = new ProgressController();
