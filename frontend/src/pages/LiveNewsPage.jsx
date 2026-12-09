import React, { useState, useEffect } from 'react';
import {
  Radio,
  RefreshCw,
  Clock,
  ExternalLink,
  Flame,
  ShieldAlert,
  Split,
  Bookmark,
  Sparkles,
  ArrowRight,
  Layers,
  Filter,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AISummaryModal } from '../components/AISummaryModal';

// Publisher badge colors & abbreviations
const PUBLISHER_BADGES = {
  'Times of India': { bg: 'bg-red-600', text: 'TOI' },
  'The Hindu': { bg: 'bg-blue-800', text: 'TH' },
  'The Indian Express': { bg: 'bg-red-700', text: 'IE' },
  'NDTV': { bg: 'bg-red-500', text: 'NDTV' },
  'India Today': { bg: 'bg-yellow-600', text: 'IT' },
  'Hindustan Times': { bg: 'bg-cyan-700', text: 'HT' },
  'Economic Times': { bg: 'bg-amber-700', text: 'ET' },
  'Business Standard': { bg: 'bg-orange-700', text: 'BS' },
  'Moneycontrol': { bg: 'bg-emerald-700', text: 'MC' },
  'Mint': { bg: 'bg-orange-600', text: 'MINT' },
};

// Fallback images curated by category
const CATEGORY_FALLBACK_IMAGES = {
  Politics: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop&q=80',
  Technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
  Business: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80',
  Economy: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&auto=format&fit=crop&q=80',
  Sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80',
  World: 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=800&auto=format&fit=crop&q=80',
  National: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=800&auto=format&fit=crop&q=80',
  General: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80',
};

const DEFAULT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80';

// Relative timestamp helper
const getRelativeTime = (dateStr) => {
  if (!dateStr) return 'Just now';
  const now = new Date();
  const date = new Date(dateStr);
  const diffSec = Math.floor((now - date) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

// Sub-component for individual Live News Card with robust image rendering
const LiveNewsItem = ({ article, onOpenSummary }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [saved, setSaved] = useState(false);

  const publisherName = article.publisher?.name || article.publisher || 'Indian News';
  const publisherMeta = PUBLISHER_BADGES[publisherName] || {
    bg: 'bg-purple-700',
    text: publisherName.slice(0, 3).toUpperCase(),
  };

  const articleId = encodeURIComponent(article.id || article._id || article.url || article.title);
  const fallbackImg = CATEGORY_FALLBACK_IMAGES[article.category] || DEFAULT_FALLBACK_IMAGE;
  const imageSource = !imgError && article.imageUrl ? article.imageUrl : fallbackImg;

  const handleSaveToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/auth', { state: { message: 'Sign in to bookmark live stories.' } });
      return;
    }
    try {
      if (saved) {
        await api.delete(`/articles/save/${encodeURIComponent(article.url || article.id)}`);
        setSaved(false);
      } else {
        await api.post('/articles/save', { article });
        setSaved(true);
      }
    } catch (err) {
      console.warn('Bookmark error:', err);
    }
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate('/compare', { state: { article } });
  };

  const resourceUrl = article.url || `/article/${articleId}`;
  const isExternal = Boolean(article.url);

  const handleResourceClick = () => {
    // Record reading activity
    api.post('/reading/finish', {
      articleId: article.id || article._id || article.url || article.title,
      articleTitle: article.title,
      publisher: publisherName,
      category: article.category || 'National',
      durationSeconds: 25,
    }).catch(() => {});
  };

  return (
    <div className="relative pl-10 sm:pl-12 group">
      {/* Timeline Red Pulse Dot */}
      <div className="absolute left-2.5 sm:left-3.5 top-6 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white dark:border-[#09090e] shadow-md shadow-red-500/50 group-hover:scale-125 transition-transform" />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm hover:shadow-xl dark:hover:shadow-purple-950/40 transition-all duration-300 flex flex-col sm:flex-row gap-5 items-stretch sm:items-center justify-between overflow-hidden">
        
        {/* Left Side: Rich News Image Container - touching opens original resource */}
        <a
          href={resourceUrl}
          target={isExternal ? '_blank' : '_self'}
          rel="noopener noreferrer"
          onClick={handleResourceClick}
          className="relative w-full sm:w-56 md:w-64 h-48 sm:h-36 shrink-0 rounded-xl overflow-hidden bg-gray-100 dark:bg-purple-950/20 group/img block cursor-pointer"
          title={`Touch to open full news in original resource (${publisherName})`}
        >
          <img
            src={imageSource}
            alt={article.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

          {/* Floating Category Pill on Image */}
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold rounded-md bg-black/60 backdrop-blur-md text-white border border-white/20 uppercase tracking-wider">
            {article.category || 'National'}
          </span>

          {/* Floating Bookmark Button on Image */}
          <button
            onClick={handleSaveToggle}
            title={saved ? 'Remove bookmark' : 'Bookmark live story'}
            className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg backdrop-blur-md transition-all z-10 ${
              saved
                ? 'bg-purple-600 text-white'
                : 'bg-black/40 text-white hover:bg-white hover:text-purple-600'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
          </button>

          {/* Bottom Live Pill on Image */}
          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-red-400 drop-shadow">
              LIVE STREAM
            </span>
          </div>
        </a>

        {/* Center: Headline, Description & AI Insights */}
        <div className="flex-1 space-y-2 min-w-0">
          
          {/* Metadata Row: LIVE badge, Publisher, Time */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              LIVE
            </span>
            
            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider text-white ${publisherMeta.bg} shadow-sm`}>
              {publisherMeta.text}
            </span>

            <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[140px]">
              {publisherName}
            </span>

            <span className="text-gray-400">•</span>

            <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400 text-[11px]">
              <Clock className="w-3 h-3 text-gray-400" />
              <span>{getRelativeTime(article.publishedAt)}</span>
            </div>
          </div>

          {/* Clickable Headline: Touching opens in original resource */}
          <a
            href={resourceUrl}
            target={isExternal ? '_blank' : '_self'}
            rel="noopener noreferrer"
            onClick={handleResourceClick}
            className="block group/title cursor-pointer"
            title={`Open news in ${publisherName} resource`}
          >
            <h3 className="font-extrabold text-base sm:text-lg text-gray-900 dark:text-white leading-snug group-hover/title:text-purple-600 dark:group-hover/title:text-purple-400 transition-colors line-clamp-2">
              {article.title}
            </h3>
          </a>

          {/* Description Snippet */}
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
            {article.description || article.content || 'Real-time live news bulletin received from Indian publisher feed.'}
          </p>

          {/* AI Quick Summary Trigger */}
          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={() => onOpenSummary(article)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200/60 dark:border-purple-800/30 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-purple-500 animate-pulse" />
              <span>AI Quick Summary</span>
            </button>
          </div>
        </div>

        {/* Right Side: Action Buttons */}
        <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-2 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-gray-100 dark:border-purple-900/20 sm:pl-4">
          
          <button
            onClick={handleCompare}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-600/30 flex items-center justify-center gap-1.5 transition-all w-full sm:w-32 cursor-pointer"
          >
            <Split className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>

          <a
            href={resourceUrl}
            target={isExternal ? '_blank' : '_self'}
            rel="noopener noreferrer"
            onClick={handleResourceClick}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/30 flex items-center justify-center gap-1.5 transition-colors w-full sm:w-32 cursor-pointer"
          >
            <span>Open Resource</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <Link
            to={`/article/${articleId}`}
            state={{ article }}
            className="text-[11px] font-medium text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 flex items-center justify-center gap-1 transition-colors w-full sm:w-32"
          >
            <span>AI Overview</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export const LiveNewsPage = () => {
  const [liveArticles, setLiveArticles] = useState([]);
  const [lastFetched, setLastFetched] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshCountdown, setRefreshCountdown] = useState(60);
  const [activeCategory, setActiveCategory] = useState('All');

  // AI Summary Modal state
  const [summaryArticle, setSummaryArticle] = useState(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);

  const fetchLiveNews = async () => {
    try {
      const res = await api.get('/news/breaking');
      setLiveArticles(res.data?.articles || []);
      setLastFetched(new Date());
      setRefreshCountdown(60);
    } catch (err) {
      console.error('Failed to fetch live updates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveNews();
  }, []);

  // Auto refresh timer
  useEffect(() => {
    if (!autoRefresh) return;

    const timer = setInterval(() => {
      setRefreshCountdown((prev) => {
        if (prev <= 1) {
          fetchLiveNews();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoRefresh]);

  const categories = ['All', 'National', 'Business', 'Technology', 'Politics', 'Sports', 'World'];

  const filteredArticles =
    activeCategory === 'All'
      ? liveArticles
      : liveArticles.filter(
          (a) =>
            (a.category || '').toLowerCase() === activeCategory.toLowerCase() ||
            (a.title || '').toLowerCase().includes(activeCategory.toLowerCase())
        );

  const handleOpenSummary = (article) => {
    setSummaryArticle(article);
    setIsSummaryOpen(true);
  };

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Bar */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-600/10 via-purple-600/10 to-indigo-600/10 border border-red-500/20 dark:border-red-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
              </span>
              <span className="text-xs font-black uppercase tracking-widest text-red-600 dark:text-red-400">
                Live Pulse News Stream
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white">
              Real-Time Breaking Indian News
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-xl">
              Live updates with high-resolution visual journalism directly from Times of India, The Hindu, NDTV, Indian Express, and Livemint.
            </p>
          </div>

          {/* Refresh Controls & Timestamp */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Last updated:{' '}
                <span className="font-bold text-gray-800 dark:text-gray-200">
                  {lastFetched.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </p>
              {autoRefresh && (
                <p className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">
                  Auto-refresh in {refreshCountdown}s
                </p>
              )}
            </div>

            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                autoRefresh
                  ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                  : 'bg-white dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-purple-900/30'
              }`}
            >
              {autoRefresh ? 'Auto: ON' : 'Auto: OFF'}
            </button>

            <button
              onClick={fetchLiveNews}
              className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-md shadow-purple-600/30 cursor-pointer active:scale-95"
              title="Refresh live stream now"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs font-bold text-gray-400 shrink-0 flex items-center gap-1 pl-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Topics:</span>
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'bg-white dark:bg-[#13111c] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 border border-gray-200/80 dark:border-purple-900/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Live Timeline List with Images */}
        <div>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 rounded-2xl bg-gray-200 dark:bg-purple-950/20 animate-pulse border border-gray-200 dark:border-purple-900/20"
                />
              ))}
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="space-y-5 relative before:absolute before:inset-0 before:left-4 sm:before:left-5 before:w-0.5 before:bg-gradient-to-b before:from-red-500 before:via-purple-500 before:to-transparent">
              {filteredArticles.map((article, idx) => (
                <LiveNewsItem
                  key={article.id || article._id || idx}
                  article={article}
                  onOpenSummary={handleOpenSummary}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 p-8 space-y-3">
              <Radio className="w-10 h-10 text-gray-400 mx-auto animate-pulse" />
              <div className="space-y-1">
                <p className="text-base font-bold text-gray-800 dark:text-gray-200">
                  No live stories found for {activeCategory}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Try switching back to 'All' or refresh to fetch the latest bulletin.
                </p>
              </div>
              <button
                onClick={() => setActiveCategory('All')}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-purple-600 text-white"
              >
                View All Breaking News
              </button>
            </div>
          )}
        </div>

      </div>

      {/* AI Summary Modal */}
      {summaryArticle && (
        <AISummaryModal
          article={summaryArticle}
          isOpen={isSummaryOpen}
          onClose={() => {
            setIsSummaryOpen(false);
            setSummaryArticle(null);
          }}
        />
      )}
    </div>
  );
};
