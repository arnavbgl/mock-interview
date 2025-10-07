import express from 'express';
import { feedbackController } from '@/controllers/feedbackController';
import { authenticateToken } from '@/middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Feedback management
router.get('/', feedbackController.getFeedbacks);
router.get('/:id', feedbackController.getFeedback);
router.post('/', feedbackController.createFeedback);
router.put('/:id', feedbackController.updateFeedback);
router.delete('/:id', feedbackController.deleteFeedback);

// Feedback by interview
router.get('/interview/:interviewId', feedbackController.getFeedbackByInterview);

// Feedback export
router.get('/:id/export/pdf', feedbackController.exportFeedbackToPDF);
router.get('/:id/export/json', feedbackController.exportFeedbackToJSON);

export default router;
