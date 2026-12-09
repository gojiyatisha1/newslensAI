import express from 'express';
import { compareArticle, getComparisonById } from '../controllers/compareController.js';

const router = express.Router();

router.post('/', compareArticle);
router.get('/:id', getComparisonById);

export default router;
