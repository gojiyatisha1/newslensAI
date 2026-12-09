import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Split,
  Bookmark,
  Share2,
  Sparkles,
  ExternalLink,
  Clock,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useReading } from '../context/ReadingContext';
import api from '../services/api';

// Map of publisher colors & initials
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

const HIGHLIGHT_STOPWORDS = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'of', 'in', 'on', 'to', 'at', 'by', 'news', 'latest']);

const renderHighlightedText = (text, query) => {
  if (!text || !query || !query.trim()) return text;
  const tokens = query
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !HIGHLIGHT_STOPWORDS.has(t.toLowerCase()));
  if (tokens.length === 0) return text;

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = String(text).split(regex);
  if (parts.length === 1) return text;

  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-purple-200/80 dark:bg-purple-600/40 text-inherit rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

export const NewsCard = React.memo(({
  article,
  onOpenSummary,
  onBookmarkToggle,
  isSaved = false,
  highlightQuery = '',
}) => {
  const { isAuthenticated } = useAuth();
  const { recordQuickRead } = useReading();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(isSaved);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [article.imageUrl]);

  // Format relative time
  const getRelativeTime = (dateStr) => {
    if (!dateStr) return 'Recently';
    const now = new Date();
    const date = new Date(dateStr);
    const diffMin = Math.round((now - date) / (1000 * 60));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.round(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const publisherName = article.publisher?.name || article.publisher || 'Indian News';
  const publisherMeta = PUBLISHER_BADGES[publisherName] || {
    bg: 'bg-purple-700',
    text: publisherName.slice(0, 3).toUpperCase(),
  };

  const handleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/auth', { state: { message: 'Sign in to save articles to your library.' } });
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
      if (onBookmarkToggle) onBookmarkToggle(!saved);
    } catch (err) {
      console.error('Save toggle error:', err);
    }
  };

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = article.url || window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate('/compare', { state: { article } });
  };

  const handleResourceClick = () => {
    if (recordQuickRead) {
      recordQuickRead(article, 25);
    }
  };

  const articleId = article.id || article._id || encodeURIComponent(article.url || article.title);
  const resourceUrl = article.url || `/article/${articleId}`;
  const isExternalResource = Boolean(article.url);

  const CATEGORY_FALLBACKS = {
    sports: 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
    politics: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&auto=format&fit=crop&q=80',
    business: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80',
    finance: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
    technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
    science: 'https://images.unsplash.com/photo-1517976487502-57492c300c3b?w=800&auto=format&fit=crop&q=80',
    health: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&auto=format&fit=crop&q=80',
    education: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
    agriculture: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
    environment: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
    entertainment: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
    automobile: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop&q=80',
    crime: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
    world: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80',
    startups: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80',
    lifestyle: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop&q=80',
    government: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
  };
  const fallbackImage =
    CATEGORY_FALLBACKS[(article.category || '').toLowerCase()] ||
    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80';

  return (
    <article className="group bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/25 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl dark:hover:shadow-purple-950/40 transition-all duration-300 flex flex-col justify-between hover:-translate-y-1">
      <div>
        {/* Top Image Container: Click / Touch directly opens in authentic publisher resource */}
        <a
          href={resourceUrl}
          target={isExternalResource ? '_blank' : '_self'}
          rel="noopener noreferrer"
          onClick={handleResourceClick}
          className="block relative aspect-[16/10] overflow-hidden bg-gray-100 dark:bg-purple-950/20 cursor-pointer"
          title={`Touch to open full news in original resource (${publisherName})`}
        >
          <img
            src={!imgError && article.imageUrl ? article.imageUrl : fallbackImage}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80" />

          {/* Category Pill Tag */}
          <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-black/75 text-white border border-white/20 uppercase tracking-wider">
            {article.category || 'National'}
          </span>

          {/* Floating Actions on Image */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            <button
              onClick={handleSave}
              title={saved ? 'Remove bookmark' : 'Save article'}
              className={`p-2 rounded-xl transition-colors ${
                saved
                  ? 'bg-purple-600 text-white'
                  : 'bg-black/60 text-white hover:bg-white hover:text-purple-600'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button
              onClick={handleShare}
              title="Share article"
              className="p-2 rounded-xl bg-black/60 text-white hover:bg-white hover:text-purple-600 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Publisher Badge and Relative Time Overlay */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider text-white ${publisherMeta.bg} shadow`}>
                {publisherMeta.text}
              </span>
              <span className="font-semibold drop-shadow truncate max-w-[150px]">
                {publisherName}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-gray-200 font-medium drop-shadow shrink-0">
              <Clock className="w-3.5 h-3.5" />
              <span>{getRelativeTime(article.publishedAt)}</span>
            </div>
          </div>
        </a>

        {/* Content Body: Touching the headline opens in original resource */}
        <div className="p-4 sm:p-5">
          <a
            href={resourceUrl}
            target={isExternalResource ? '_blank' : '_self'}
            rel="noopener noreferrer"
            onClick={handleResourceClick}
            className="block group/title cursor-pointer"
            title={`Open news in ${publisherName} resource`}
          >
            <h3 className="font-bold text-base sm:text-lg leading-snug text-gray-900 dark:text-gray-100 group-hover/title:text-purple-600 dark:group-hover/title:text-purple-400 transition-colors line-clamp-2">
              {renderHighlightedText(article.title, highlightQuery)}
            </h3>
          </a>

          <p className="mt-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
            {renderHighlightedText(
              article.description || article.content || 'Read full analysis and comparative breakdown across Indian news publishers on NewsLens AI.',
              highlightQuery
            )}
          </p>

          {/* Quick AI Summary Pill */}
          {onOpenSummary && (
            <div className="mt-3">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onOpenSummary(article);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200/60 dark:border-purple-800/30 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-purple-500 animate-pulse" />
                <span>AI Quick Summary</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Footer Action Area */}
      <div className="p-4 pt-0 sm:p-5 sm:pt-0 space-y-2.5">
        <div className="flex items-center justify-between border-t border-gray-100 dark:border-purple-900/20 pt-3">
          
          {/* Primary Action: Open in Original Publisher Resource */}
          <a
            href={resourceUrl}
            target={isExternalResource ? '_blank' : '_self'}
            rel="noopener noreferrer"
            onClick={handleResourceClick}
            className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer group/res"
          >
            <span>Open Resource</span>
            <ExternalLink className="w-3.5 h-3.5 group-hover/res:translate-x-0.5 transition-transform" />
          </a>

          {/* Secondary Action: AI Analysis & Perspective */}
          <Link
            to={`/article/${articleId}`}
            state={{ article }}
            className="text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 inline-flex items-center gap-1 transition-colors"
          >
            <span>AI Details</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* SIGNATURE "COMPARE THIS ARTICLE" PURPLE BUTTON */}
        <button
          onClick={handleCompare}
          className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-600/30 hover:shadow-purple-600/50 transition-all duration-200 flex items-center justify-center gap-2 group/btn cursor-pointer"
        >
          <Split className="w-4 h-4 transform group-hover/btn:rotate-45 transition-transform duration-300" />
          <span>Compare This Article</span>
        </button>
      </div>
    </article>
  );
});
