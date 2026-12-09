import mongoose from 'mongoose';

const summaryHistorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    articleId: { type: String, default: '' },
    title: { type: String, required: true },
    publisher: { type: String, default: 'Indian News' },
    category: { type: String, default: 'National' },
    url: { type: String, default: '' },
    summary: {
      quickSummary: String,
      shortTakeaway: String,
      keyTakeaway: String,
      bulletPoints: [String],
      tone: String,
      publisher: String,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const SummaryHistory =
  mongoose.models.SummaryHistory || mongoose.model('SummaryHistory', summaryHistorySchema);
