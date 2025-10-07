import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@/config/database';
import { logger } from '@/utils/logger';
import { 
  registerSchema, 
  loginSchema, 
  ApiResponse 
} from '@/types';
import { 
  ValidationError, 
  ConflictError, 
  UnauthorizedError, 
  NotFoundError 
} from '@/middleware/errorHandler';
import type { AuthenticatedRequest } from '@/middleware/auth';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate input
      const parseResult = registerSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: parseResult.error.errors
        });
      }
      
      const { email, password, firstName, lastName } = parseResult.data;

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new ConflictError('User with this email already exists');
      }

      // Hash password (reduced salt rounds for development)
      const saltRounds = 8;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      // Create user profile
      await prisma.userProfile.create({
        data: {
          userId: user.id,
        },
      });

      // Generate JWT token
      const token = this.generateToken(user.id);

      logger.info(`User registered: ${email}`);

      const response: ApiResponse = {
        success: true,
        data: {
          user,
          token,
        },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate input
      const parseResult = loginSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: parseResult.error.errors
        });
      }
      
      const { email, password } = parseResult.data;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new UnauthorizedError('Invalid email or password');
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new UnauthorizedError('Invalid email or password');
      }

      // Generate JWT token
      const token = this.generateToken(user.id);

      // Update last login (optional)
      await prisma.user.update({
        where: { id: user.id },
        data: { updatedAt: new Date() },
      });

      logger.info(`User logged in: ${email}`);

      const response: ApiResponse = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
          },
          token,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async getCurrentUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      // Fetch full user data with profile
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
          profile: {
            select: {
              skills: true,
              experience: true,
              education: true,
              currentRole: true,
              targetRole: true,
              preferredLevel: true,
              preferredLanguage: true,
              resumeUrl: true,
            },
          },
        },
      });

      if (!user) {
        throw new NotFoundError('User not found');
      }

      const response: ApiResponse = {
        success: true,
        data: { user },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async logout(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // In a real application, you might want to:
      // 1. Add token to a blacklist
      // 2. Clear session data
      // 3. Log the logout event
      
      if (req.user) {
        logger.info(`User logged out: ${req.user.email}`);
      }

      const response: ApiResponse = {
        success: true,
        data: { message: 'Logged out successfully' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { token } = req.body;

      if (!token) {
        throw new ValidationError('Refresh token is required');
      }

      // Verify the existing token
      const secret = process.env.JWT_SECRET;
      if (!secret) {
        throw new Error('JWT_SECRET not configured');
      }

      const decoded = jwt.verify(token, secret) as { userId: string };
      
      // Check if user still exists
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        throw new UnauthorizedError('User not found');
      }

      // Generate new token
      const newToken = this.generateToken(user.id);

      const response: ApiResponse = {
        success: true,
        data: { token: newToken },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User not authenticated');
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        throw new ValidationError('Current password and new password are required');
      }

      if (newPassword.length < 8) {
        throw new ValidationError('New password must be at least 8 characters');
      }

      // Get user with password
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
      });

      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new UnauthorizedError('Current password is incorrect');
      }

      // Hash new password
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedNewPassword },
      });

      logger.info(`Password changed for user: ${user.email}`);

      const response: ApiResponse = {
        success: true,
        data: { message: 'Password changed successfully' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;

      if (!email) {
        throw new ValidationError('Email is required');
      }

      const user = await prisma.user.findUnique({
        where: { email },
      });

      // Always return success to prevent email enumeration
      const response: ApiResponse = {
        success: true,
        data: { 
          message: 'If an account with this email exists, a password reset link has been sent.' 
        },
      };

      if (user) {
        // In a real application, you would:
        // 1. Generate a secure reset token
        // 2. Store it in the database with expiration
        // 3. Send an email with the reset link
        
        logger.info(`Password reset requested for: ${email}`);
        
        // TODO: Implement email service
        // await emailService.sendPasswordResetEmail(user.email, resetToken);
      }

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        throw new ValidationError('Token and new password are required');
      }

      if (newPassword.length < 8) {
        throw new ValidationError('Password must be at least 8 characters');
      }

      // TODO: Implement token verification logic
      // In a real application, you would:
      // 1. Verify the reset token
      // 2. Check if it's not expired
      // 3. Find the associated user
      
      // For now, we'll return a placeholder response
      const response: ApiResponse = {
        success: true,
        data: { message: 'Password reset functionality will be implemented with email service' },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  private generateToken(userId: string): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET not configured');
    }

    const expiresIn = process.env.JWT_EXPIRE_TIME || '7d';

    return jwt.sign(
      { userId },
      secret,
      { 
        expiresIn,
        issuer: 'mock-interview-app',
        audience: 'mock-interview-users',
      }
    );
  }
}

export const authController = new AuthController();
