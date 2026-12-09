import express from 'express';
import {
  summarize,
  getSummaryHistory,
  clearSummaryHistory,
  deleteSummaryItem,
  chat,
  getChatHistory,
  clearChatHistory,
} from '../controllers/aiController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/summarize', optionalAuth, summarize);
router.get('/summary-history', optionalAuth, getSummaryHistory);
router.delete('/summary-history', optionalAuth, clearSummaryHistory);
router.delete('/summary-history/:id', optionalAuth, deleteSummaryItem);

router.post('/chat', optionalAuth, chat);
router.get('/chat/history', optionalAuth, getChatHistory);
router.delete('/chat/history', optionalAuth, clearChatHistory);

export default router;
