import { NewsService } from '../services/newsService.js';
import { AIService } from '../services/aiService.js';
import { Comparison } from '../models/Comparison.js';
import { memoryStore } from '../models/store.js';

export const compareArticle = async (req, res) => {
  try {
    const { article } = req.body;
    if (!article || !article.title) {
      return res.status(400).json({ success: false, message: 'Article or headline required for comparison.' });
    }

    // 1. Search & match related articles from other Indian newsrooms
    const matchedArticles = await NewsService.findMatchingArticles(article);

    // 2. Synthesize AI comparative analysis
    const aiAnalysis = await AIService.compareCoverage(article, matchedArticles);

    // 3. Cache or persist comparison report
    const comparisonId = Buffer.from(article.title).toString('base64').slice(0, 24);
    try {
      await Comparison.findOneAndUpdate(
        { articleId: comparisonId },
        {
          articleId: comparisonId,
          sourceArticle: {
            title: article.title,
            publisher: article.publisher?.name || article.publisher,
            url: article.url,
            imageUrl: article.imageUrl,
            category: article.category,
          },
          matchedArticles: matchedArticles.map((m) => ({
            publisher: m.publisher,
            headline: m.title || m.headline,
            summary: m.description || m.summary,
            url: m.url,
            imageUrl: m.imageUrl,
            category: m.category,
            publishedAt: m.publishedAt,
          })),
          aiAnalysis,
        },
        { upsert: true, new: true }
      );
    } catch {
      memoryStore.comparisons.push({
        articleId: comparisonId,
        sourceArticle: article,
        matchedArticles,
        aiAnalysis,
        createdAt: new Date(),
      });
    }

    return res.status(200).json({
      success: true,
      comparisonId,
      sourceArticle: article,
      matchedArticles,
      aiAnalysis,
    });
  } catch (error) {
    console.error('compareArticle controller error:', error);
    return res.status(500).json({ success: false, message: 'Comparative analysis generation failed.' });
  }
};

export const getComparisonById = async (req, res) => {
  try {
    const { id } = req.params;
    let comp = null;
    try {
      comp = await Comparison.findOne({ articleId: id });
    } catch {
      comp = memoryStore.comparisons.find((c) => c.articleId === id);
    }

    if (!comp) {
      return res.status(404).json({ success: false, message: 'Comparison report not found.' });
    }

    return res.status(200).json({ success: true, comparison: comp });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve comparison.' });
  }
};
