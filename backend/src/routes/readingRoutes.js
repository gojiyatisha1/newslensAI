import express from 'express';
import { finishReading } from '../controllers/readingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/finish', requireAuth, finishReading);

export default router;
