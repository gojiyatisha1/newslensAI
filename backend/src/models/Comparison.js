import mongoose from 'mongoose';

const comparisonSchema = new mongoose.Schema(
  {
    articleId: { type: String, required: true },
    sourceArticle: {
      title: String,
      publisher: String,
      url: String,
      imageUrl: String,
      category: String,
    },
    matchedArticles: [
      {
        publisher: String,
        headline: String,
        summary: String,
        url: String,
        imageUrl: String,
        category: String,
        publishedAt: Date,
      },
    ],
    aiAnalysis: {
      commonInformation: [String],
      differentPerspectives: [String],
      importantDifferences: [String],
      factsAndFigures: [String],
      missingInformation: [String],
      keyTakeaways: String,
      comparisonTable: [
        {
          publisher: String,
          headline: String,
          angle: String,
          keyFact: String,
          tone: String,
          url: String,
        },
      ],
      sources: [
        {
          publisher: String,
          url: String,
        },
      ],
    },
  },
  { timestamps: true }
);

export const Comparison = mongoose.models.Comparison || mongoose.model('Comparison', comparisonSchema);
