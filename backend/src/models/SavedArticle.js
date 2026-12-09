import mongoose from 'mongoose';

const savedArticleSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    articleId: { type: String, required: true },
    articleData: {
      title: String,
      description: String,
      url: String,
      imageUrl: String,
      publisher: String,
      category: String,
      publishedAt: Date,
      author: String,
    },
    savedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

savedArticleSchema.index({ userId: 1, articleId: 1 }, { unique: true });

export const SavedArticle = mongoose.models.SavedArticle || mongoose.model('SavedArticle', savedArticleSchema);
