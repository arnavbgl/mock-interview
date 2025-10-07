import { Request, Response } from 'express'
import { AuthRequest } from '@/middleware/auth'
import { resumeParsingService } from '@/services/resumeParsingService'
import { prisma } from '@/config/database'
import { logger } from '@/utils/logger'

export class ResumeController {
  
  /**
   * Upload and parse resume
   */
  async uploadResume(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'No resume file uploaded'
        })
        return
      }

      const { buffer, originalname, mimetype } = req.file

      logger.info(`Processing resume upload: ${originalname} (${mimetype}) for user ${req.user.id}`)

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]

      if (!allowedTypes.includes(mimetype)) {
        res.status(400).json({
          success: false,
          message: 'Invalid file type. Please upload PDF or DOCX files only.'
        })
        return
      }

      // Validate file size (5MB limit)
      if (buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({
          success: false,
          message: 'File too large. Please upload files smaller than 5MB.'
        })
        return
      }

      // Parse resume
      const parsedData = await resumeParsingService.parseResume(buffer, mimetype)
      
      logger.info(`Successfully parsed resume for user ${req.user.id}. Found ${parsedData.skills.length} skills, ${parsedData.projects.length} projects`)

      // Update user profile with parsed data
      const userProfile = await prisma.userProfile.upsert({
        where: { userId: req.user.id },
        update: {
          resumeFileName: originalname,
          resumeText: parsedData.rawText,
          skills: JSON.stringify(parsedData.skills),
          experience: parsedData.experience,
          projects: JSON.stringify(parsedData.projects),
          education: parsedData.education,
          currentRole: parsedData.currentRole,
          companies: JSON.stringify(parsedData.companies),
          achievements: JSON.stringify(parsedData.achievements),
          updatedAt: new Date()
        },
        create: {
          userId: req.user.id,
          resumeFileName: originalname,
          resumeText: parsedData.rawText,
          skills: JSON.stringify(parsedData.skills),
          experience: parsedData.experience,
          projects: JSON.stringify(parsedData.projects),
          education: parsedData.education,
          currentRole: parsedData.currentRole,
          companies: JSON.stringify(parsedData.companies),
          achievements: JSON.stringify(parsedData.achievements)
        }
      })

      // Generate resume summary for AI
      const resumeSummary = resumeParsingService.generateResumeSummary(parsedData)

      res.json({
        success: true,
        message: 'Resume uploaded and parsed successfully',
        data: {
          fileName: originalname,
          summary: resumeSummary,
          parsed: {
            skills: parsedData.skills,
            experience: parsedData.experience,
            projects: parsedData.projects,
            education: parsedData.education,
            currentRole: parsedData.currentRole,
            companies: parsedData.companies,
            achievements: parsedData.achievements
          }
        }
      })

    } catch (error) {
      logger.error('Failed to upload resume:', error)
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to process resume'
      })
    }
  }

  /**
   * Get user's resume data
   */
  async getResumeData(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: req.user.id }
      })

      if (!userProfile || !userProfile.resumeFileName) {
        res.json({
          success: true,
          data: null
        })
        return
      }

      const resumeData = {
        fileName: userProfile.resumeFileName,
        skills: userProfile.skills ? JSON.parse(userProfile.skills) : [],
        experience: userProfile.experience,
        projects: userProfile.projects ? JSON.parse(userProfile.projects) : [],
        education: userProfile.education,
        currentRole: userProfile.currentRole,
        companies: userProfile.companies ? JSON.parse(userProfile.companies) : [],
        achievements: userProfile.achievements ? JSON.parse(userProfile.achievements) : [],
        uploadedAt: userProfile.updatedAt
      }

      res.json({
        success: true,
        data: resumeData
      })

    } catch (error) {
      logger.error('Failed to get resume data:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve resume data'
      })
    }
  }

  /**
   * Delete resume data
   */
  async deleteResume(req: AuthRequest, res: Response): Promise<void> {
    try {
      await prisma.userProfile.update({
        where: { userId: req.user.id },
        data: {
          resumeFileName: null,
          resumeText: null,
          skills: null,
          experience: null,
          projects: null,
          education: null,
          currentRole: null,
          companies: null,
          achievements: null,
          updatedAt: new Date()
        }
      })

      res.json({
        success: true,
        message: 'Resume data deleted successfully'
      })

    } catch (error) {
      logger.error('Failed to delete resume:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to delete resume data'
      })
    }
  }
}

export const resumeController = new ResumeController()
