import express from 'express';
import { questionController } from '@/controllers/questionController';
import { authenticateToken } from '@/middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Question bank management
router.get('/', questionController.getQuestions);
router.get('/:id', questionController.getQuestion);
router.post('/', questionController.createQuestion);
router.put('/:id', questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);

// Question filtering and search
router.get('/search', questionController.searchQuestions);
router.get('/by-role/:role', questionController.getQuestionsByRole);
router.get('/by-category/:category', questionController.getQuestionsByCategory);

export default router;
