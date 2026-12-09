import mongoose from 'mongoose';

const readingHistorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    articleId: { type: String, required: true },
    articleTitle: { type: String, required: true },
    publisher: { type: String, default: 'Indian News' },
    category: { type: String, default: 'General' },
    durationSeconds: { type: Number, default: 0 },
    readAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const ReadingHistory = mongoose.models.ReadingHistory || mongoose.model('ReadingHistory', readingHistorySchema);
