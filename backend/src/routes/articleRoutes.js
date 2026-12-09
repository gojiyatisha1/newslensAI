import express from 'express';
import {
  getArticleById,
  saveArticle,
  unsaveArticle,
  getSavedArticles,
} from '../controllers/articleController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/saved', requireAuth, getSavedArticles);
router.post('/save', requireAuth, saveArticle);
router.delete('/save/:id', requireAuth, unsaveArticle);
router.get('/:id', getArticleById);

export default router;
