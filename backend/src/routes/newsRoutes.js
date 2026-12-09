import express from 'express';
import {
  getLatestNews,
  getTrendingNews,
  getBreakingNews,
  getCategoryNews,
  getPublisherNews,
  searchNews,
  getSearchSuggestions,
} from '../controllers/newsController.js';

const router = express.Router();

router.get('/latest', getLatestNews);
router.get('/trending', getTrendingNews);
router.get('/breaking', getBreakingNews);
router.get('/category/:category', getCategoryNews);
router.get('/publisher/:publisher', getPublisherNews);
router.get('/search', searchNews);
router.get('/suggestions', getSearchSuggestions);

export default router;
