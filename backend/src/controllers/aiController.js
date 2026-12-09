import { AIService } from '../services/aiService.js';
import { NewsService } from '../services/newsService.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { SummaryHistory } from '../models/SummaryHistory.js';
import { memoryStore } from '../models/store.js';

export const summarize = async (req, res) => {
  try {
    const { title, content, publisher, category, url, articleId } = req.body;
    const userId = req.user
      ? String(req.user._id || req.user.id)
      : String(req.headers['x-guest-id'] || 'guest_user');

    if (!title && !content) {
      return res.status(400).json({ success: false, message: 'Article title or content required.' });
    }

    const summary = await AIService.summarizeArticle({ title, content, publisher, url });

    // Save summary record into history
    const summaryRecord = {
      id: 'sum_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      userId,
      articleId: String(articleId || url || title),
      title: title || 'Indian News Story',
      publisher: publisher || 'Indian Media',
      category: category || 'General',
      url: url || '',
      summary,
      createdAt: new Date(),
    };

    // Store in DB
    try {
      await SummaryHistory.create(summaryRecord);
    } catch (e) {
      // Memory fallback
    }

    // Always mirror to memoryStore
    if (!memoryStore.summaryHistory) {
      memoryStore.summaryHistory = [];
    }
    // Remove duplicate entry for the exact same article if present, then unshift
    memoryStore.summaryHistory = memoryStore.summaryHistory.filter(
      (s) => !(s.userId === userId && s.title === title)
    );
    memoryStore.summaryHistory.unshift(summaryRecord);

    return res.status(200).json({
      success: true,
      summary,
      recordId: summaryRecord.id,
      savedAt: summaryRecord.createdAt,
    });
  } catch (error) {
    console.error('aiController.summarize error:', error);
    return res.status(500).json({ success: false, message: 'Summarization failed.' });
  }
};

export const getSummaryHistory = async (req, res) => {
  try {
    const userId = req.user
      ? String(req.user._id || req.user.id)
      : String(req.headers['x-guest-id'] || 'guest_user');

    let history = [];
    try {
      history = await SummaryHistory.find({ userId }).sort({ createdAt: -1 }).limit(40).lean();
    } catch (e) {
      // Fallback
    }

    if (!history || history.length === 0) {
      history = (memoryStore.summaryHistory || []).filter((h) => String(h.userId) === userId);
    }

    return res.status(200).json({ success: true, count: history.length, history: history || [] });
  } catch (error) {
    console.error('getSummaryHistory error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve summary history.' });
  }
};

export const clearSummaryHistory = async (req, res) => {
  try {
    const userId = req.user
      ? String(req.user._id || req.user.id)
      : String(req.headers['x-guest-id'] || 'guest_user');

    try {
      await SummaryHistory.deleteMany({ userId });
    } catch (e) {
      // Ignore
    }

    if (memoryStore.summaryHistory) {
      memoryStore.summaryHistory = memoryStore.summaryHistory.filter(
        (h) => String(h.userId) !== userId
      );
    }

    return res.status(200).json({ success: true, message: 'Summary history cleared successfully.' });
  } catch (error) {
    console.error('clearSummaryHistory error:', error);
    return res.status(500).json({ success: false, message: 'Failed to clear summary history.' });
  }
};

export const deleteSummaryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user
      ? String(req.user._id || req.user.id)
      : String(req.headers['x-guest-id'] || 'guest_user');

    try {
      await SummaryHistory.findOneAndDelete({ $or: [{ _id: id }, { id }], userId });
    } catch (e) {
      // Ignore
    }

    if (memoryStore.summaryHistory) {
      memoryStore.summaryHistory = memoryStore.summaryHistory.filter(
        (h) => !( (h.id === id || h._id === id) && String(h.userId) === userId )
      );
    }

    return res.status(200).json({ success: true, message: 'Summary removed from history.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete summary item.' });
  }
};

export const chat = async (req, res) => {
  try {
    const { message, history } = req.body;
    const userId = req.user ? String(req.user._id || req.user.id) : 'guest_session';

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    // Retrieve active Indian news articles as grounded context
    const contextArticles = await NewsService.getLatestNews(1, 15);

    // Call AI intelligence service
    const aiResponse = await AIService.chatAssistant(message, history || [], contextArticles);

    // Store in chat history
    try {
      const userMsg = { id: Date.now().toString(), sender: 'user', text: message, timestamp: new Date() };
      const botMsg = { id: (Date.now() + 1).toString(), sender: 'ai', text: aiResponse.reply, sources: aiResponse.sources, timestamp: new Date() };

      await ChatHistory.findOneAndUpdate(
        { userId },
        { $push: { messages: { $each: [userMsg, botMsg] } } },
        { upsert: true, new: true }
      );
    } catch {
      memoryStore.chatHistory.push(
        { id: Date.now().toString(), sender: 'user', text: message, timestamp: new Date() },
        { id: (Date.now() + 1).toString(), sender: 'ai', text: aiResponse.reply, sources: aiResponse.sources, timestamp: new Date() }
      );
    }

    return res.status(200).json({
      success: true,
      reply: aiResponse.reply,
      sources: aiResponse.sources,
    });
  } catch (error) {
    console.error('aiController.chat error:', error);
    return res.status(500).json({ success: false, message: 'Chat service temporarily unavailable.' });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user ? String(req.user._id || req.user.id) : 'guest_session';

    let chatData = null;
    try {
      chatData = await ChatHistory.findOne({ userId });
    } catch {
      // Memory fallback
      chatData = { messages: memoryStore.chatHistory };
    }

    const messages = chatData?.messages || memoryStore.chatHistory || [];
    return res.status(200).json({ success: true, messages });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve chat history.' });
  }
};

export const clearChatHistory = async (req, res) => {
  try {
    const userId = req.user ? String(req.user._id || req.user.id) : 'guest_session';

    try {
      await ChatHistory.findOneAndDelete({ userId });
    } catch {
      memoryStore.chatHistory = [];
    }

    return res.status(200).json({ success: true, message: 'Chat history cleared.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to clear chat history.' });
  }
};
