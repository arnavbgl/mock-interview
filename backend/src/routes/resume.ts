import { Router } from 'express'
import multer from 'multer'
import { authenticateToken as auth } from '@/middleware/auth'
import { resumeController } from '@/controllers/resumeController'

const router = Router()

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(), // Store in memory for processing
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Invalid file type. Only PDF and DOCX files are allowed.'))
    }
  }
})

// Routes
router.post('/upload', auth, upload.single('resume'), (req, res) => resumeController.uploadResume(req, res))
router.get('/data', auth, (req, res) => resumeController.getResumeData(req, res))
router.delete('/data', auth, (req, res) => resumeController.deleteResume(req, res))

export default router
