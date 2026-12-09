import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    resetPasswordCode: {
      type: String,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
    profileImage: {
      type: String,
      default: '',
    },
    themePreference: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'dark',
    },
    readingStats: {
      totalArticlesRead: { type: Number, default: 0 },
      totalReadingTimeMinutes: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 1 },
      highestStreak: { type: Number, default: 1 },
      readingScore: { type: Number, default: 100 },
      lastActiveDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
