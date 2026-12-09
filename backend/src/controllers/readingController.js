import { ReadingHistory } from '../models/ReadingHistory.js';
import { memoryStore } from '../models/store.js';

export const finishReading = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { articleId, articleTitle, publisher, category, durationSeconds } = req.body;

    if (!articleId) {
      return res.status(400).json({ success: false, message: 'Article ID is required.' });
    }

    // Minimum reading time to record is 3 seconds
    const duration = Math.max(3, Number(durationSeconds) || 5);
    const durationMin = Math.round(duration / 60);

    const historyEntry = {
      userId,
      articleId: String(articleId),
      articleTitle: articleTitle || 'Indian News Article',
      publisher: publisher || 'Indian News',
      category: category || 'General',
      durationSeconds: duration,
      readAt: new Date(),
    };

    // Save in ReadingHistory collection
    try {
      await ReadingHistory.create(historyEntry);
    } catch (e) {
      // Handled via memoryStore below
    }

    // Unshift to memoryStore for instant fallback/testing
    if (!memoryStore.readingHistory) {
      memoryStore.readingHistory = [];
    }
    memoryStore.readingHistory.unshift(historyEntry);

    // Compute points earned
    const pointsEarned = (duration > 45 ? 15 : 5) + Math.max(1, durationMin) * 2;

    return res.status(200).json({
      success: true,
      message: 'Reading session recorded successfully!',
      pointsEarned,
      durationSeconds: duration,
    });
  } catch (error) {
    console.error('finishReading error:', error);
    return res.status(500).json({ success: false, message: 'Failed to record reading session.' });
  }
};
