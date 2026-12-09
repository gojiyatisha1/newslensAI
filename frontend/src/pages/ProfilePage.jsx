import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Clock,
  Flame,
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  BarChart2,
  PieChart as PieIcon,
  TrendingUp,
  Edit2,
  Check,
  LogOut,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useReading } from '../context/ReadingContext';

const PIE_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];

export const ProfilePage = () => {
  const { user, logout, updateProfile } = useAuth();
  const { isDark } = useTheme();
  const { lastActivityTimestamp } = useReading();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(new Date());

  // Profile Edit Modal State
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.fullName || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const fetchProfileData = useCallback(async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [statsRes, historyRes] = await Promise.all([
        api.get('/profile/stats').catch(() => ({ data: { stats: null } })),
        api.get('/profile/history').catch(() => ({ data: { history: [] } })),
      ]);

      if (statsRes.data?.stats) {
        setStats(statsRes.data.stats);
      }
      if (historyRes.data?.history) {
        setHistory(historyRes.data.history);
      }
      setLastRefreshedAt(new Date());
    } catch (err) {
      console.error('Failed to load profile analytics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProfileData();
    if (user?.fullName) setEditName(user.fullName);
  }, [user, fetchProfileData]);

  // Auto-refresh stats when new reading activity occurs
  useEffect(() => {
    if (lastActivityTimestamp) {
      fetchProfileData();
    }
  }, [lastActivityTimestamp, fetchProfileData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingProfile(true);
    const res = await updateProfile({ fullName: editName.trim() });
    setSavingProfile(false);
    if (res.success) {
      setEditing(false);
    }
  };

  // Helper to format minutes into human readable text
  const formatReadingTime = (mins = 0) => {
    if (!mins || mins < 1) return '0 min';
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs} hrs`;
  };

  // Determine user intelligence rank badge based on real readingScore
  const getScoreRank = (score = 100) => {
    if (score >= 800) return { title: 'Master Analyst', color: 'from-amber-500 to-yellow-400' };
    if (score >= 400) return { title: 'Senior Intelligence Reader', color: 'from-purple-600 to-indigo-500' };
    if (score >= 200) return { title: 'Active News Analyst', color: 'from-blue-600 to-cyan-500' };
    return { title: 'Emerging Analyst', color: 'from-emerald-600 to-teal-500' };
  };

  // Dynamic Weekly Activity Data (7 days calculated dynamically by backend)
  const weeklyData = stats?.weeklyActivity || [
    { day: 'Sun', minutes: 0, articles: 0 },
    { day: 'Mon', minutes: 0, articles: 0 },
    { day: 'Tue', minutes: 0, articles: 0 },
    { day: 'Wed', minutes: 0, articles: 0 },
    { day: 'Thu', minutes: 0, articles: 0 },
    { day: 'Fri', minutes: 0, articles: 0 },
    { day: 'Sat', minutes: 0, articles: 0 },
  ];

  // Dynamic Category Attention Breakdown
  const categoryData = stats?.categoryBreakdown || [];

  // Dynamic Hourly Screen Time Trend
  const screenTimeTrend = stats?.screenTimeTrend || [
    { time: '6 AM', activeMins: 0 },
    { time: '9 AM', activeMins: 0 },
    { time: '12 PM', activeMins: 0 },
    { time: '3 PM', activeMins: 0 },
    { time: '6 PM', activeMins: 0 },
    { time: '9 PM', activeMins: 0 },
  ];

  const rank = getScoreRank(stats?.readingScore ?? 100);

  // Relative timestamp helper for history
  const formatHistoryTime = (dateStr) => {
    if (!dateStr) return 'Just now';
    const now = new Date();
    const d = new Date(dateStr);
    const diffSec = Math.floor((now - d) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* A. User Information & Real-Time Status Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-black shadow-lg shadow-purple-600/30">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>

            <div className="space-y-1">
              {editing ? (
                <form onSubmit={handleSaveProfile} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="px-3 py-1 text-sm rounded-lg border border-purple-500 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="p-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
                    {user?.fullName || 'News Explorer'}
                  </h1>
                  <button
                    onClick={() => setEditing(true)}
                    className="p-1 text-gray-400 hover:text-purple-600 transition-colors"
                    title="Edit Name"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</p>
              <div className="flex items-center gap-2 pt-0.5">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white bg-gradient-to-r ${rank.color} shadow-sm`}>
                  {rank.title}
                </span>
                <span className="text-[11px] text-gray-400">
                  Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'November 2026'}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons: Refresh Real-Time Data & Sign Out */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <button
              onClick={() => fetchProfileData(true)}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200/60 dark:border-purple-800/40 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
              title="Refresh real-time reading analytics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-purple-600' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Live Data'}</span>
            </button>

            <button
              onClick={logout}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200/60 dark:border-red-900/40 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* B. Real-Time Reading Statistics Tiles (5-Tile Grid) */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          {/* Tile 1: Total Articles Read */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-2 hover:border-purple-500/40 transition-colors">
            <div className="flex items-center justify-between text-purple-600 dark:text-purple-400">
              <BookOpen className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Articles</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white">
              {stats?.totalArticlesRead ?? 0}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Analyzed</p>
          </div>

          {/* Tile 2: Active Verified Screen Time */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-2 hover:border-purple-500/40 transition-colors">
            <div className="flex items-center justify-between text-blue-600 dark:text-blue-400">
              <Clock className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Screen Time</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white">
              {formatReadingTime(stats?.totalReadingTimeMinutes ?? 0)}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Today: {stats?.dailyReadingTimeMinutes ?? 0}m
            </p>
          </div>

          {/* Tile 3: Reading Streak */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-2 hover:border-purple-500/40 transition-colors">
            <div className="flex items-center justify-between text-amber-500">
              <Flame className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Streak</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-baseline gap-1">
              <span>{stats?.currentStreak ?? 0}</span>
              <span className="text-sm font-medium text-amber-500">days</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Best: {stats?.highestStreak ?? 0} days
            </p>
          </div>

          {/* Tile 4: Saved Articles (Bookmarks) */}
          <Link
            to="/saved"
            className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-2 hover:border-purple-500 transition-colors block group cursor-pointer"
          >
            <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
              <Bookmark className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Library</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white group-hover:text-purple-600 transition-colors">
              {stats?.totalSavedArticles ?? 0}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <span>Saved Articles</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </Link>

          {/* Tile 5: Intelligence Index / Reading Score */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-2 hover:border-purple-500/40 transition-colors col-span-2 md:col-span-1">
            <div className="flex items-center justify-between text-emerald-500">
              <Award className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Score</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">
              {stats?.readingScore ?? 100}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Intelligence Index</p>
          </div>

        </section>

        {/* C. Reading Analytics Charts (Recharts) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Chart 1: Weekly Reading Activity */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                <BarChart2 className="w-4 h-4 text-purple-600" />
                <span>Weekly Reading Activity (Past 7 Days)</span>
              </div>
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                {stats?.weeklyReadingTimeMinutes ?? 0} mins this week
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <XAxis
                    dataKey="day"
                    stroke={isDark ? '#9ca3af' : '#64748b'}
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke={isDark ? '#9ca3af' : '#64748b'}
                    fontSize={12}
                    tickLine={false}
                    unit="m"
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#13111c' : '#ffffff',
                      borderColor: isDark ? '#7c3aed' : '#e2e8f0',
                      borderRadius: '12px',
                      color: isDark ? '#ffffff' : '#0f172a',
                      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                    }}
                    formatter={(val, name, item) => [
                      `${val} mins (${item.payload.articles || 0} articles)`,
                      'Reading Time',
                    ]}
                    labelFormatter={(label, items) => {
                      const itm = items?.[0]?.payload;
                      return `${label} ${itm?.isToday ? '(Today)' : ''} — ${itm?.date || ''}`;
                    }}
                    itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    labelStyle={{ color: isDark ? '#d8b4fe' : '#6d28d9', fontWeight: 'bold' }}
                  />
                  <Bar
                    dataKey="minutes"
                    fill="#7c3aed"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-gray-400 text-center">
              Active reading timer verifies engagement and automatically excludes idle periods.
            </p>
          </div>

          {/* Chart 2: Category Distribution Breakdown */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                <PieIcon className="w-4 h-4 text-purple-600" />
                <span>Category Attention Distribution</span>
              </div>
              <span className="text-xs text-gray-400">% Time Spent</span>
            </div>

            {categoryData.length > 0 ? (
              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#13111c' : '#ffffff',
                        borderColor: isDark ? '#7c3aed' : '#e2e8f0',
                        borderRadius: '12px',
                        color: isDark ? '#ffffff' : '#0f172a',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                      }}
                      formatter={(val, name, item) => [
                        `${val}% (${item.payload.minutes || 0} mins)`,
                        'Category Share',
                      ]}
                      itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 w-full flex flex-col items-center justify-center text-center p-6 space-y-3 bg-gray-50/50 dark:bg-white/[0.02] rounded-2xl border border-dashed border-gray-200 dark:border-purple-900/30">
                <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center">
                  <PieIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    No Category Data Yet
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm">
                    Read articles across Politics, Technology, Economy, and Sports to view your attention breakdown.
                  </p>
                </div>
                <Link
                  to="/explore"
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors"
                >
                  Explore Categories
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {categoryData.map((cat, idx) => (
                <span
                  key={cat.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span>{cat.name} ({cat.value}%)</span>
                </span>
              ))}
            </div>
          </div>

        </section>

        {/* D. Screen Time Trend (Hourly / Time of Day) */}
        <section className="p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              <span>Daily Reading Rhythm & Engagement by Time of Day</span>
            </div>
            <span className="text-xs text-gray-400">Hourly Distribution (IST)</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={screenTimeTrend}>
                <defs>
                  <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="time"
                  stroke={isDark ? '#9ca3af' : '#64748b'}
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDark ? '#9ca3af' : '#64748b'}
                  fontSize={12}
                  tickLine={false}
                  unit="m"
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#13111c' : '#ffffff',
                    borderColor: isDark ? '#7c3aed' : '#e2e8f0',
                    borderRadius: '12px',
                    color: isDark ? '#ffffff' : '#0f172a',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                  }}
                  formatter={(val) => [`${val} active mins`, 'Screen Time']}
                  labelFormatter={(time, items) => items?.[0]?.payload?.label || time}
                  itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                />
                <Area
                  type="monotone"
                  dataKey="activeMins"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#purpleGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* E. Reading Streak Calendar */}
        <section className="p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>Reading Streak Calendar</span>
            </div>
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
              {stats?.currentStreak ?? 0}-Day Consecutive Active Streak!
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 text-center">
            {weeklyData.map((d) => {
              const active = d.minutes > 0 || d.articles > 0;
              return (
                <div
                  key={d.date || d.day}
                  className={`p-3 rounded-2xl border transition-all ${
                    active
                      ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30 ring-2 ring-purple-400/30'
                      : d.isToday
                      ? 'bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-300 border-purple-300 dark:border-purple-800'
                      : 'bg-gray-50 dark:bg-white/5 text-gray-500 border-gray-200 dark:border-purple-900/20'
                  }`}
                >
                  <p className="text-xs font-bold">{d.day}</p>
                  <p className="text-[10px] opacity-75 mt-0.5">
                    {d.isToday ? 'Today' : d.date ? d.date.split('-').slice(1).join('/') : ''}
                  </p>
                  <div className="mt-2 flex items-center justify-center">
                    {active ? (
                      <Flame className="w-4 h-4 fill-amber-300 text-amber-300 animate-pulse" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-700" />
                    )}
                  </div>
                  {active && (
                    <span className="text-[9px] font-bold block mt-1">
                      {d.minutes}m
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* F. Verified Reading History Log */}
        <section className="p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">
              Recent Verified Reading History ({history.length})
            </h3>
            <span className="text-xs text-gray-400">Verified Read Duration</span>
          </div>

          {history.length > 0 ? (
            <div className="divide-y divide-gray-100 dark:divide-purple-900/20">
              {history.slice(0, 10).map((item, idx) => {
                const articleTarget = `/article/${encodeURIComponent(item.articleId || item.articleTitle)}`;
                return (
                  <div
                    key={idx}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-purple-50/40 dark:hover:bg-purple-950/20 px-2 rounded-xl transition-colors"
                  >
                    <div className="space-y-0.5 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {item.publisher || 'Indian News'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {item.category || 'National'}
                        </span>
                      </div>
                      <Link
                        to={articleTarget}
                        className="font-semibold text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 transition-colors line-clamp-1 block text-sm"
                      >
                        {item.articleTitle || 'Indian News Article'}
                      </Link>
                    </div>

                    <div className="flex items-center gap-4 text-gray-400 shrink-0 text-xs">
                      <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-white/5 font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-purple-500" />
                        <span>
                          {item.durationSeconds >= 60
                            ? `${Math.round(item.durationSeconds / 60)} min`
                            : `${item.durationSeconds || 15}s`}
                        </span>
                      </span>
                      <span className="text-gray-400 font-medium">
                        {formatHistoryTime(item.readAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center space-y-3 bg-gray-50/50 dark:bg-white/[0.02] rounded-2xl border border-dashed border-gray-200 dark:border-purple-900/30">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  No Reading History Yet
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                  Start reading news articles or generating AI summaries. Your verified reading sessions and streak points will appear here in real time!
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors"
              >
                <span>Browse Latest Stories</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>

      </div>
    </div>
  );
};
