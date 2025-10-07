import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { logger } from '@/utils/logger';
import { resumeParsingService } from '@/services/resumeParsingService';
import { profileUpdateSchema, ApiResponse } from '@/types';
import { 
  NotFoundError, 
  ValidationError,
  UnauthorizedError 
} from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';
import fs from 'fs/promises';
import path from 'path';

export class UserController {
  async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const userWithProfile = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          profile: true,
        },
      });

      if (!userWithProfile) {
        throw new NotFoundError('User not found');
      }

      const response: ApiResponse = {
        success: true,
        data: {
          user: {
            id: userWithProfile.id,
            email: userWithProfile.email,
            firstName: userWithProfile.firstName,
            lastName: userWithProfile.lastName,
            createdAt: userWithProfile.createdAt,
          },
          profile: userWithProfile.profile,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // Validate input
      const validatedData = profileUpdateSchema.parse(req.body);

      // Update user basic info if provided
      const userUpdates: any = {};
      if (validatedData.firstName) userUpdates.firstName = validatedData.firstName;
      if (validatedData.lastName) userUpdates.lastName = validatedData.lastName;

      if (Object.keys(userUpdates).length > 0) {
        await prisma.user.update({
          where: { id: req.user.id },
          data: userUpdates,
        });
      }

      // Update profile info
      const profileUpdates: any = {};
      if (validatedData.currentRole) profileUpdates.currentRole = validatedData.currentRole;
      if (validatedData.targetRole) profileUpdates.targetRole = validatedData.targetRole;
      if (validatedData.experience) profileUpdates.experience = validatedData.experience;
      if (validatedData.education) profileUpdates.education = validatedData.education;
      if (validatedData.skills) profileUpdates.skills = validatedData.skills;
      if (validatedData.preferredLevel) profileUpdates.preferredLevel = validatedData.preferredLevel;
      if (validatedData.preferredLanguage) profileUpdates.preferredLanguage = validatedData.preferredLanguage;

      let updatedProfile;
      if (Object.keys(profileUpdates).length > 0) {
        updatedProfile = await prisma.userProfile.upsert({
          where: { userId: req.user.id },
          update: profileUpdates,
          create: {
            userId: req.user.id,
            ...profileUpdates,
          },
        });
      } else {
        updatedProfile = await prisma.userProfile.findUnique({
          where: { userId: req.user.id },
        });
      }

      logger.info(`Profile updated for user: ${req.user.email}`);

      const response: ApiResponse = {
        success: true,
        data: {
          profile: updatedProfile,
          message: 'Profile updated successfully',
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async uploadResume(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      if (!req.file) {
        throw new ValidationError('Resume file is required');
      }

      const file = req.file;
      const filePath = file.path;
      const fileUrl = `/uploads/resumes/${file.filename}`;

      try {
        // Parse the resume
        const parsedResume = await resumeParsingService.parseResume(filePath, file.mimetype);

        // Update user profile with parsed data
        const updatedProfile = await prisma.userProfile.upsert({
          where: { userId: req.user.id },
          update: {
            resumeUrl: fileUrl,
            resumeText: parsedResume.text,
            skills: parsedResume.skills,
            experience: parsedResume.experience,
            education: parsedResume.education.join(', '),
          },
          create: {
            userId: req.user.id,
            resumeUrl: fileUrl,
            resumeText: parsedResume.text,
            skills: parsedResume.skills,
            experience: parsedResume.experience,
            education: parsedResume.education.join(', '),
          },
        });

        logger.info(`Resume uploaded and parsed for user: ${req.user.email}`);

        const response: ApiResponse = {
          success: true,
          data: {
            profile: updatedProfile,
            parsed: {
              skills: parsedResume.skills,
              experience: parsedResume.experience,
              education: parsedResume.education,
              projects: parsedResume.projects,
              workExperience: parsedResume.workExperience,
            },
            message: 'Resume uploaded and parsed successfully',
          },
        };

        res.json(response);
      } catch (parseError) {
        // Delete uploaded file if parsing fails
        await fs.unlink(filePath).catch(() => {});
        throw new ValidationError('Failed to parse resume. Please ensure it\'s a valid PDF or DOCX file.');
      }
    } catch (error) {
      // Clean up uploaded file on any error
      if (req.file) {
        await fs.unlink(req.file.path).catch(() => {});
      }
      next(error);
    }
  }

  async deleteResume(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const profile = await prisma.userProfile.findUnique({
        where: { userId: req.user.id },
      });

      if (!profile || !profile.resumeUrl) {
        throw new NotFoundError('No resume found');
      }

      // Delete file from filesystem
      const filename = path.basename(profile.resumeUrl);
      const filePath = path.join('uploads/resumes', filename);
      
      try {
        await fs.unlink(filePath);
      } catch (fileError) {
        logger.warn(`Failed to delete resume file: ${filePath}`);
      }

      // Clear resume data from profile
      const updatedProfile = await prisma.userProfile.update({
        where: { userId: req.user.id },
        data: {
          resumeUrl: null,
          resumeText: null,
        },
      });

      logger.info(`Resume deleted for user: ${req.user.email}`);

      const response: ApiResponse = {
        success: true,
        data: {
          profile: updatedProfile,
          message: 'Resume deleted successfully',
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getProgress(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // Get or create user progress
      const progress = await prisma.userProgress.upsert({
        where: { userId: req.user.id },
        update: {},
        create: { userId: req.user.id },
      });

      // Get recent interviews
      const recentInterviews = await prisma.interview.findMany({
        where: { userId: req.user.id },
        include: { feedback: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      // Calculate trends
      const interviewScores = recentInterviews
        .filter(interview => interview.feedback)
        .map(interview => ({
          date: interview.completedAt,
          overallScore: interview.feedback!.overallScore,
          technicalScore: interview.feedback!.technicalScore,
          communicationScore: interview.feedback!.communicationScore,
          confidenceScore: interview.feedback!.confidenceScore,
        }));

      const response: ApiResponse = {
        success: true,
        data: {
          progress,
          recentInterviews: interviewScores,
          summary: {
            totalInterviews: recentInterviews.length,
            completedInterviews: recentInterviews.filter(i => i.status === 'COMPLETED').length,
            avgScore: interviewScores.length > 0 
              ? interviewScores.reduce((sum, score) => sum + score.overallScore, 0) / interviewScores.length 
              : 0,
          },
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getStatistics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const userId = req.user.id;

      // Get interview statistics
      const totalInterviews = await prisma.interview.count({
        where: { userId },
      });

      const completedInterviews = await prisma.interview.count({
        where: { 
          userId,
          status: 'COMPLETED',
        },
      });

      const avgScores = await prisma.interviewFeedback.aggregate({
        where: {
          interview: { userId },
        },
        _avg: {
          overallScore: true,
          technicalScore: true,
          communicationScore: true,
          confidenceScore: true,
          fluencyScore: true,
        },
      });

      // Get performance by role
      const performanceByRole = await prisma.interview.groupBy({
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

      // Get monthly interview counts for the last 6 months
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const monthlyInterviews = await prisma.interview.groupBy({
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
          totals: {
            totalInterviews,
            completedInterviews,
            successRate: totalInterviews > 0 ? (completedInterviews / totalInterviews) * 100 : 0,
          },
          averageScores: {
            overall: avgScores._avg.overallScore || 0,
            technical: avgScores._avg.technicalScore || 0,
            communication: avgScores._avg.communicationScore || 0,
            confidence: avgScores._avg.confidenceScore || 0,
            fluency: avgScores._avg.fluencyScore || 0,
          },
          performanceByRole,
          monthlyTrend: monthlyInterviews,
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

  async deleteProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // Delete user and all related data (cascade)
      await prisma.user.delete({
        where: { id: req.user.id },
      });

      logger.info(`User profile deleted: ${req.user.email}`);

      const response: ApiResponse = {
        success: true,
        data: { message: 'Profile deleted successfully' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
