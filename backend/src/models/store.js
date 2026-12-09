// Resilient in-memory & file-based storage cache for NewsLens AI
// Ensures 100% functionality even when MongoDB is offline or running locally without Atlas credentials

export const memoryStore = {
  users: [
    {
      _id: 'default_user_1',
      fullName: 'Demo Reader',
      email: 'demo@newslens.ai',
      password: '$2a$10$demoHashedPasswordDummyForAuth',
      themePreference: 'dark',
      createdAt: new Date().toISOString(),
    },
  ],
  savedArticles: [],
  readingHistory: [],
  readingStats: {
    totalArticlesRead: 24,
    totalSavedArticles: 6,
    totalReadingTimeMinutes: 84,
    dailyReadingTimeMinutes: 18,
    weeklyReadingTimeMinutes: 84,
    currentStreak: 5,
    highestStreak: 7,
    lastActiveDate: new Date().toISOString().split('T')[0],
    readingScore: 460,
    weeklyActivity: [
      { day: 'Mon', minutes: 14, articles: 3 },
      { day: 'Tue', minutes: 22, articles: 5 },
      { day: 'Wed', minutes: 16, articles: 4 },
      { day: 'Thu', minutes: 28, articles: 6 },
      { day: 'Fri', minutes: 20, articles: 4 },
      { day: 'Sat', minutes: 35, articles: 7 },
      { day: 'Sun', minutes: 30, articles: 6 },
    ],
    categoryBreakdown: [
      { name: 'Politics', value: 34 },
      { name: 'Technology', value: 26 },
      { name: 'Business', value: 20 },
      { name: 'World', value: 12 },
      { name: 'Sports', value: 8 },
    ],
  },
  comparisons: [],
  chatHistory: [],
  summaryHistory: [],
  passwordResets: {},
};
