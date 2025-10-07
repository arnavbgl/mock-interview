import express from 'express';
import { interviewController } from '@/controllers/interviewController';
import { authenticateToken } from '@/middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Interview management
router.post('/', interviewController.createInterview.bind(interviewController));
router.get('/', interviewController.getInterviews.bind(interviewController));
router.get('/:id', interviewController.getInterview.bind(interviewController));
router.put('/:id', interviewController.updateInterview.bind(interviewController));
router.delete('/:id', interviewController.deleteInterview.bind(interviewController));

// Interview flow
router.post('/:id/start', interviewController.startInterview.bind(interviewController));
router.post('/:id/complete', interviewController.completeInterview.bind(interviewController));
router.post('/:id/cancel', interviewController.cancelInterview.bind(interviewController));

// Question management within interview
router.get('/:id/questions', interviewController.getInterviewQuestions.bind(interviewController));
router.post('/:id/questions/:questionId/answer', interviewController.answerQuestion.bind(interviewController));
router.get('/:id/questions/:currentQuestionId/next', interviewController.getNextQuestion.bind(interviewController));

export default router;
