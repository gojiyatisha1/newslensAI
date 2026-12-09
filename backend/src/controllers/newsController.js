import { NewsService } from '../services/newsService.js';

export const getLatestNews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 24;
    const articles = await NewsService.getLatestNews(page, limit);
    return res.status(200).json({ success: true, count: articles.length, articles });
  } catch (error) {
    console.error('getLatestNews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch latest news.' });
  }
};

export const getTrendingNews = async (req, res) => {
  try {
    const articles = await NewsService.getTrendingNews();
    return res.status(200).json({ success: true, count: articles.length, articles });
  } catch (error) {
    console.error('getTrendingNews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch trending news.' });
  }
};

export const getBreakingNews = async (req, res) => {
  try {
    const articles = await NewsService.getBreakingNews();
    return res.status(200).json({ success: true, count: articles.length, articles });
  } catch (error) {
    console.error('getBreakingNews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch breaking news.' });
  }
};

export const getCategoryNews = async (req, res) => {
  try {
    const { category } = req.params;
    const articles = await NewsService.getByCategory(category);
    return res.status(200).json({ success: true, category, count: articles.length, articles });
  } catch (error) {
    console.error('getCategoryNews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch category news.' });
  }
};

export const getPublisherNews = async (req, res) => {
  try {
    const { publisher } = req.params;
    const articles = await NewsService.getByPublisher(publisher);
    return res.status(200).json({ success: true, publisher, count: articles.length, articles });
  } catch (error) {
    console.error('getPublisherNews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch publisher news.' });
  }
};

export const searchNews = async (req, res) => {
  try {
    const { q, publisher, category, sortBy, timeRange } = req.query;
    const articles = await NewsService.searchNews(q, publisher, category, sortBy, timeRange);
    return res.status(200).json({ success: true, query: q, count: articles.length, articles });
  } catch (error) {
    console.error('searchNews error:', error);
    return res.status(500).json({ success: false, message: 'Search execution failed.' });
  }
};

export const getSearchSuggestions = async (req, res) => {
  try {
    const { q } = req.query;
    const suggestions = await NewsService.getSearchSuggestions(q);
    return res.status(200).json({ success: true, suggestions });
  } catch (error) {
    console.error('getSearchSuggestions error:', error);
    return res.status(500).json({ success: false, suggestions: [] });
  }
};
