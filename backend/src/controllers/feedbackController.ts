import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { ApiResponse } from '@/types';
import { NotFoundError, UnauthorizedError } from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';

export class FeedbackController {
  async getFeedbacks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { page = 1, limit = 10 } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const [feedbacks, total] = await Promise.all([
        prisma.interviewFeedback.findMany({
          where: {
            interview: {
              userId: req.user.id,
            },
          },
          include: {
            interview: {
              select: {
                id: true,
                role: true,
                experienceLevel: true,
                completedAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: Number(limit),
        }),
        prisma.interviewFeedback.count({
          where: {
            interview: {
              userId: req.user.id,
            },
          },
        }),
      ]);

      const response: ApiResponse = {
        success: true,
        data: { feedbacks },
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

  async getFeedback(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const feedback = await prisma.interviewFeedback.findFirst({
        where: {
          id,
          interview: {
            userId: req.user.id,
          },
        },
        include: {
          interview: {
            include: {
              questions: {
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      });

      if (!feedback) {
        throw new NotFoundError('Feedback not found');
      }

      const response: ApiResponse = {
        success: true,
        data: { feedback },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getFeedbackByInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { interviewId } = req.params;

      const feedback = await prisma.interviewFeedback.findFirst({
        where: {
          interviewId,
          interview: {
            userId: req.user.id,
          },
        },
        include: {
          interview: {
            include: {
              questions: {
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      });

      if (!feedback) {
        throw new NotFoundError('Feedback not found for this interview');
      }

      const response: ApiResponse = {
        success: true,
        data: { feedback },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async createFeedback(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: This will be implemented as part of the AI feedback service
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Feedback generation will be implemented with AI service',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateFeedback(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: Implement feedback updates if needed
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Feedback updates not yet implemented',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async deleteFeedback(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const feedback = await prisma.interviewFeedback.findFirst({
        where: {
          id,
          interview: {
            userId: req.user.id,
          },
        },
      });

      if (!feedback) {
        throw new NotFoundError('Feedback not found');
      }

      await prisma.interviewFeedback.delete({
        where: { id },
      });

      const response: ApiResponse = {
        success: true,
        data: { message: 'Feedback deleted successfully' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async exportFeedbackToPDF(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: Implement PDF export
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'PDF export will be implemented',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async exportFeedbackToJSON(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const feedback = await prisma.interviewFeedback.findFirst({
        where: {
          id,
          interview: {
            userId: req.user.id,
          },
        },
        include: {
          interview: {
            include: {
              questions: true,
            },
          },
        },
      });

      if (!feedback) {
        throw new NotFoundError('Feedback not found');
      }

      // Set response headers for file download
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="feedback-${id}.json"`);
      
      res.json({
        exportedAt: new Date().toISOString(),
        feedback,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const feedbackController = new FeedbackController();
