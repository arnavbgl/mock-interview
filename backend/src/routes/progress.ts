import express from 'express';
import { progressController } from '@/controllers/progressController';
import { authenticateToken } from '@/middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Progress tracking
router.get('/', progressController.getProgress);
router.get('/summary', progressController.getProgressSummary);
router.get('/analytics', progressController.getAnalytics);

// Achievements
router.get('/achievements', progressController.getAchievements);
router.post('/achievements/check', progressController.checkAchievements);

// Performance tracking
router.get('/performance/trends', progressController.getPerformanceTrends);
router.get('/performance/comparison', progressController.getPerformanceComparison);

export default router;
