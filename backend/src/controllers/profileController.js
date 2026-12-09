import { User } from '../models/User.js';
import { ReadingHistory } from '../models/ReadingHistory.js';
import { SavedArticle } from '../models/SavedArticle.js';
import { memoryStore } from '../models/store.js';

export const getProfile = async (req, res) => {
  try {
    const user = req.user;
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve profile.' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { fullName, themePreference, profileImage } = req.body;

    let updatedUser = null;
    try {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        {
          $set: {
            ...(fullName && { fullName }),
            ...(themePreference && { themePreference }),
            ...(profileImage && { profileImage }),
          },
        },
        { new: true }
      ).select('-password');
    } catch {
      // Memory fallback
      const u = memoryStore.users.find((x) => String(x._id) === userId);
      if (u) {
        if (fullName) u.fullName = fullName;
        if (themePreference) u.themePreference = themePreference;
        if (profileImage) u.profileImage = profileImage;
        updatedUser = u;
      }
    }

    return res.status(200).json({ success: true, message: 'Profile updated!', user: updatedUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

export const getStats = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);

    // 1. Fetch user's reading history from DB or memory fallback
    let history = [];
    try {
      history = await ReadingHistory.find({ userId }).sort({ readAt: -1 }).lean();
    } catch (e) {
      // DB might be offline
    }

    const memHistory = (memoryStore.readingHistory || []).filter(
      (h) => String(h.userId) === userId
    );

    if (!history || history.length === 0) {
      history = memHistory;
    } else if (memHistory.length > 0) {
      // Merge unique memory records if any
      const existingKeys = new Set(
        history.map((h) => `${h.articleId}_${new Date(h.readAt).getTime()}`)
      );
      for (const mh of memHistory) {
        const key = `${mh.articleId}_${new Date(mh.readAt).getTime()}`;
        if (!existingKeys.has(key)) {
          history.push(mh);
        }
      }
    }

    // 2. Fetch saved articles count for this user
    let totalSavedArticles = 0;
    try {
      totalSavedArticles = await SavedArticle.countDocuments({ userId });
    } catch (e) {
      totalSavedArticles = (memoryStore.savedArticles || []).filter(
        (s) => String(s.userId) === userId
      ).length;
    }

    // 3. Dynamic metrics calculation
    const totalArticlesRead = history.length;
    const totalReadingTimeSeconds = history.reduce(
      (sum, h) => sum + (Number(h.durationSeconds) || 0),
      0
    );
    const totalReadingTimeMinutes = Math.round(totalReadingTimeSeconds / 60);

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const todayHistory = history.filter((h) => {
      const dStr = new Date(h.readAt || h.createdAt).toISOString().split('T')[0];
      return dStr === todayStr;
    });
    const dailyReadingTimeMinutes = Math.round(
      todayHistory.reduce((sum, h) => sum + (Number(h.durationSeconds) || 0), 0) / 60
    );

    // 4. Consecutive streak calculation
    const activeDatesSet = new Set(
      history.map((h) => new Date(h.readAt || h.createdAt).toISOString().split('T')[0])
    );

    let currentStreak = 0;
    const checkDate = new Date();
    const todayDateStr = checkDate.toISOString().split('T')[0];

    if (activeDatesSet.has(todayDateStr)) {
      currentStreak = 1;
      checkDate.setDate(checkDate.getDate() - 1);
      while (activeDatesSet.has(checkDate.toISOString().split('T')[0])) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayDateStr = checkDate.toISOString().split('T')[0];
      if (activeDatesSet.has(yesterdayDateStr)) {
        currentStreak = 1;
        checkDate.setDate(checkDate.getDate() - 1);
        while (activeDatesSet.has(checkDate.toISOString().split('T')[0])) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        }
      } else {
        currentStreak = 0;
      }
    }

    // Highest streak computation across all historical dates
    const sortedDates = Array.from(activeDatesSet).sort();
    let highestStreak = currentStreak;
    let tempStreak = 0;
    let prevDate = null;

    for (const dStr of sortedDates) {
      const curD = new Date(dStr);
      if (prevDate) {
        const diffDays = Math.round((curD - prevDate) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      if (tempStreak > highestStreak) highestStreak = tempStreak;
      prevDate = curD;
    }

    // 5. Reading Score (Intelligence Index)
    // Starter points: 100
    // +15 per article read
    // +2 per verified reading minute
    // +10 per bookmarked article
    // +25 per day of current streak
    const readingScore =
      100 +
      totalArticlesRead * 15 +
      totalReadingTimeMinutes * 2 +
      totalSavedArticles * 10 +
      currentStreak * 25;

    // 6. Weekly Activity (Last 7 Calendar Days ending today)
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyActivity = [];
    let weeklyReadingTimeMinutes = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = dayLabels[d.getDay()];

      const dayItems = history.filter((h) => {
        const hStr = new Date(h.readAt || h.createdAt).toISOString().split('T')[0];
        return hStr === dateStr;
      });

      const daySecs = dayItems.reduce((acc, x) => acc + (Number(x.durationSeconds) || 0), 0);
      const dayMins = Math.round(daySecs / 60);
      weeklyReadingTimeMinutes += dayMins;

      weeklyActivity.push({
        day: dayName,
        date: dateStr,
        minutes: dayMins,
        articles: dayItems.length,
        isToday: i === 0,
        active: dayItems.length > 0,
      });
    }

    // 7. Category Attention Breakdown
    const catCounts = {};
    history.forEach((h) => {
      const cat = h.category || 'National';
      const sec = Number(h.durationSeconds) || 60;
      catCounts[cat] = (catCounts[cat] || 0) + sec;
    });

    const totalCatSec = Object.values(catCounts).reduce((a, b) => a + b, 0) || 1;
    const categoryBreakdown = Object.entries(catCounts).map(([name, sec]) => ({
      name,
      value: Math.max(1, Math.round((sec / totalCatSec) * 100)),
      minutes: Math.round(sec / 60),
    }));

    // 8. Hourly Activity / Screen Time Trend
    const timeSlots = [
      { time: '6 AM', label: 'Early Morning (6-9 AM)', hourStart: 6, hourEnd: 9, activeMins: 0 },
      { time: '9 AM', label: 'Morning (9 AM-12 PM)', hourStart: 9, hourEnd: 12, activeMins: 0 },
      { time: '12 PM', label: 'Noon (12-3 PM)', hourStart: 12, hourEnd: 15, activeMins: 0 },
      { time: '3 PM', label: 'Afternoon (3-6 PM)', hourStart: 15, hourEnd: 18, activeMins: 0 },
      { time: '6 PM', label: 'Evening (6-9 PM)', hourStart: 18, hourEnd: 21, activeMins: 0 },
      { time: '9 PM', label: 'Night (9 PM-12 AM)', hourStart: 21, hourEnd: 24, activeMins: 0 },
    ];

    history.forEach((h) => {
      const hr = new Date(h.readAt || h.createdAt).getHours();
      const mins = Math.max(1, Math.round((Number(h.durationSeconds) || 60) / 60));
      const slot = timeSlots.find((s) => hr >= s.hourStart && hr < s.hourEnd);
      if (slot) {
        slot.activeMins += mins;
      }
    });

    const screenTimeTrend = timeSlots.map((s) => ({
      time: s.time,
      label: s.label,
      activeMins: s.activeMins,
    }));

    // 9. Publisher Breakdown
    const pubCounts = {};
    history.forEach((h) => {
      const pub = h.publisher || 'Indian News';
      pubCounts[pub] = (pubCounts[pub] || 0) + 1;
    });
    const publisherBreakdown = Object.entries(pubCounts).map(([name, count]) => ({
      name,
      count,
    }));

    const stats = {
      totalArticlesRead,
      totalSavedArticles,
      totalReadingTimeMinutes,
      dailyReadingTimeMinutes,
      weeklyReadingTimeMinutes,
      currentStreak,
      highestStreak,
      readingScore,
      lastActiveDate: todayStr,
      weeklyActivity,
      categoryBreakdown,
      screenTimeTrend,
      publisherBreakdown,
    };

    // Update MongoDB User document if available
    try {
      await User.findByIdAndUpdate(userId, {
        $set: {
          'readingStats.totalArticlesRead': totalArticlesRead,
          'readingStats.totalReadingTimeMinutes': totalReadingTimeMinutes,
          'readingStats.currentStreak': currentStreak,
          'readingStats.highestStreak': highestStreak,
          'readingStats.readingScore': readingScore,
          'readingStats.lastActiveDate': todayStr,
        },
      });
    } catch (e) {
      // Ignore
    }

    return res.status(200).json({ success: true, stats });
  } catch (error) {
    console.error('getStats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load reading statistics.' });
  }
};

export const getHistory = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);

    let history = [];
    try {
      history = await ReadingHistory.find({ userId }).sort({ readAt: -1 }).limit(30).lean();
    } catch {
      // DB offline
    }

    if (!history || history.length === 0) {
      history = (memoryStore.readingHistory || []).filter(
        (h) => String(h.userId) === userId
      );
    }

    return res.status(200).json({ success: true, history: history || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve reading history.' });
  }
};
