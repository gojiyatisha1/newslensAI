import express from 'express';
import { getProfile, updateProfile, getStats, getHistory } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', requireAuth, getProfile);
router.put('/', requireAuth, updateProfile);
router.get('/stats', requireAuth, getStats);
router.get('/history', requireAuth, getHistory);

export default router;
