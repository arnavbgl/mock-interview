import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { ApiResponse } from '@/types';
import { NotFoundError, UnauthorizedError } from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';

export class QuestionController {
  async getQuestions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { page = 1, limit = 20, role, category, difficulty } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const where: any = { isActive: true };
      if (role) where.role = role;
      if (category) where.category = category;
      if (difficulty) where.difficulty = difficulty;

      const [questions, total] = await Promise.all([
        prisma.questionBank.findMany({
          where,
          orderBy: { usageCount: 'asc' },
          skip: offset,
          take: Number(limit),
        }),
        prisma.questionBank.count({ where }),
      ]);

      const response: ApiResponse = {
        success: true,
        data: { questions },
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

  async getQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { id } = req.params;

      const question = await prisma.questionBank.findUnique({
        where: { id },
      });

      if (!question) {
        throw new NotFoundError('Question not found');
      }

      const response: ApiResponse = {
        success: true,
        data: { question },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async createQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: Implement admin-only question creation
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Question creation will be implemented for admin users',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: Implement admin-only question updates
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Question updates will be implemented for admin users',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async deleteQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // TODO: Implement admin-only question deletion
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Question deletion will be implemented for admin users',
        },
      };

      res.status(501).json(response);
    } catch (error) {
      next(error);
    }
  }

  async searchQuestions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { q, role, difficulty } = req.query;

      if (!q || typeof q !== 'string') {
        const response: ApiResponse = {
          success: true,
          data: { questions: [] },
        };
        return res.json(response);
      }

      const where: any = {
        isActive: true,
        OR: [
          { question: { contains: q, mode: 'insensitive' } },
          { tags: { has: q.toLowerCase() } },
        ],
      };

      if (role) where.role = role;
      if (difficulty) where.difficulty = difficulty;

      const questions = await prisma.questionBank.findMany({
        where,
        orderBy: { usageCount: 'asc' },
        take: 20,
      });

      const response: ApiResponse = {
        success: true,
        data: { questions },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getQuestionsByRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { role } = req.params;
      const { experienceLevel, limit = 10 } = req.query;

      const where: any = {
        isActive: true,
        role,
      };

      if (experienceLevel) {
        where.experienceLevel = experienceLevel;
      }

      const questions = await prisma.questionBank.findMany({
        where,
        orderBy: { usageCount: 'asc' },
        take: Number(limit),
      });

      const response: ApiResponse = {
        success: true,
        data: { questions },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getQuestionsByCategory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { category } = req.params;
      const { limit = 10 } = req.query;

      const questions = await prisma.questionBank.findMany({
        where: {
          isActive: true,
          category,
        },
        orderBy: { usageCount: 'asc' },
        take: Number(limit),
      });

      const response: ApiResponse = {
        success: true,
        data: { questions },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const questionController = new QuestionController();
