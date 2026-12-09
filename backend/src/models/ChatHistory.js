import mongoose from 'mongoose';

const chatHistorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    messages: [
      {
        id: String,
        sender: { type: String, enum: ['user', 'ai'] },
        text: String,
        sources: [
          {
            publisher: String,
            url: String,
          },
        ],
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const ChatHistory = mongoose.models.ChatHistory || mongoose.model('ChatHistory', chatHistorySchema);
