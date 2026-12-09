import { Article } from '../models/Article.js';
import { SavedArticle } from '../models/SavedArticle.js';
import { memoryStore } from '../models/store.js';
import { NewsService } from '../services/newsService.js';

export const getArticleById = async (req, res) => {
  try {
    const { id } = req.params;
    const decodedId = decodeURIComponent(id);

    // Check DB
    let article = null;
    try {
      article = await Article.findOne({ $or: [{ _id: decodedId }, { url: decodedId }, { title: decodedId }] });
    } catch {
      // Ignore
    }

    // Check live feeds / seeds
    if (!article) {
      const all = await NewsService.fetchPublisherFeeds();
      article = all.find((a) => a.id === decodedId || a.url === decodedId || a.title === decodedId);
    }

    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    return res.status(200).json({ success: true, article });
  } catch (error) {
    console.error('getArticleById error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve article details.' });
  }
};

export const saveArticle = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { article } = req.body;

    if (!article) {
      return res.status(400).json({ success: false, message: 'Article payload required.' });
    }

    const articleId = String(article.id || article._id || article.url || article.title);

    // Save in DB or memoryStore
    try {
      await SavedArticle.findOneAndUpdate(
        { userId, articleId },
        {
          userId,
          articleId,
          articleData: article,
          savedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    } catch {
      if (!memoryStore.savedArticles) memoryStore.savedArticles = [];
      const existingIdx = memoryStore.savedArticles.findIndex(
        (s) => String(s.userId) === userId && String(s.articleId) === articleId
      );
      if (existingIdx >= 0) {
        memoryStore.savedArticles[existingIdx] = { userId, articleId, articleData: article, savedAt: new Date() };
      } else {
        memoryStore.savedArticles.unshift({ userId, articleId, articleData: article, savedAt: new Date() });
      }
    }

    return res.status(200).json({ success: true, message: 'Article bookmarked successfully!' });
  } catch (error) {
    console.error('saveArticle error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save article.' });
  }
};

export const unsaveArticle = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;
    const articleId = String(decodeURIComponent(id));

    try {
      await SavedArticle.findOneAndDelete({ userId, articleId });
    } catch {
      // Memory fallback
    }

    if (memoryStore.savedArticles) {
      memoryStore.savedArticles = memoryStore.savedArticles.filter(
        (s) => !(String(s.userId) === userId && String(s.articleId) === articleId)
      );
    }

    return res.status(200).json({ success: true, message: 'Article removed from bookmarks.' });
  } catch (error) {
    console.error('unsaveArticle error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove article.' });
  }
};

export const getSavedArticles = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);

    let saved = [];
    try {
      saved = await SavedArticle.find({ userId }).sort({ savedAt: -1 }).lean();
    } catch {
      // Memory fallback
    }

    if (!saved || saved.length === 0) {
      saved = (memoryStore.savedArticles || []).filter((s) => String(s.userId) === userId);
    }

    return res.status(200).json({ success: true, count: saved.length, savedArticles: saved });
  } catch (error) {
    console.error('getSavedArticles error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve saved articles.' });
  }
};
