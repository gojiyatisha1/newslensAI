import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    content: { type: String, default: '' },
    url: { type: String, required: true, unique: true },
    imageUrl: { type: String, default: '' },
    publisher: { type: String, required: true },
    category: { type: String, default: 'General' },
    publishedAt: { type: Date, default: Date.now },
    author: { type: String, default: '' },
    keywords: [{ type: String }],
    topic: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

articleSchema.index({ title: 'text', description: 'text', topic: 'text' });
articleSchema.index({ publisher: 1, publishedAt: -1 });

export const Article = mongoose.models.Article || mongoose.model('Article', articleSchema);
