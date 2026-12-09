import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Split,
  Bookmark,
  Share2,
  Sparkles,
  ExternalLink,
  Clock,
  ArrowLeft,
  Check,
  User,
  Calendar,
  Layers,
  BookOpen,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useReading } from '../context/ReadingContext';
import { AISummaryModal } from '../components/AISummaryModal';

export const ArticleDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { startReadingArticle, finishReadingArticle, sessionDuration } = useReading();

  const [article, setArticle] = useState(location.state?.article || null);
  const [loading, setLoading] = useState(!article);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const fetchArticleDetails = async () => {
      if (article) {
        startReadingArticle(article);
        return;
      }
      try {
        setLoading(true);
        const res = await api.get(`/articles/${encodeURIComponent(id)}`);
        if (res.data?.article) {
          setArticle(res.data.article);
          startReadingArticle(res.data.article);
        }
      } catch (err) {
        console.error('Error fetching article:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticleDetails();

    return () => {
      finishReadingArticle();
    };
  }, [id]);

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { message: 'Sign in to bookmark articles.' } });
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
      console.error('Failed to toggle save:', err);
    }
  };

  const handleShare = () => {
    const shareUrl = article?.url || window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCompare = () => {
    navigate('/compare', { state: { article } });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Article Not Found</h2>
        <p className="text-xs text-gray-500">The requested article could not be retrieved from the feed.</p>
        <Link to="/" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold">
          Return to Home
        </Link>
      </div>
    );
  }

  const publisherName = article.publisher?.name || article.publisher || 'Indian Media';
  const fallbackImage = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&auto=format&fit=crop&q=80';

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Back navigation & Reading Time Live indicator */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to News</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/30">
            <BookOpen className="w-3.5 h-3.5 text-purple-600" />
            <span>Active Reading: {Math.floor(sessionDuration / 60)}m {sessionDuration % 60}s</span>
          </div>
        </div>

        {/* Hero Article Card */}
        <article className="bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 rounded-3xl overflow-hidden shadow-xl">
          
          {/* Main Media Image - clicking opens original resource */}
          <a
            href={article.url || '#'}
            target={article.url ? '_blank' : '_self'}
            rel="noopener noreferrer"
            className="block relative aspect-[16/9] w-full overflow-hidden bg-gray-100 dark:bg-purple-950/20 group/hero cursor-pointer"
            title={`Touch to open full news in original resource (${publisherName})`}
          >
            <img
              src={!imgError && article.imageUrl ? article.imageUrl : fallbackImage}
              alt={article.title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover/hero:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Badges on Image */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold rounded-lg bg-purple-600 text-white uppercase tracking-wider shadow">
                {article.category || 'National News'}
              </span>
              {article.url && (
                <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-black/60 backdrop-blur-md text-white border border-white/20 uppercase tracking-wider flex items-center gap-1 shadow">
                  <span>Open Resource</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              )}
            </div>

            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs">
              <span className="px-2.5 py-1 rounded bg-black/60 backdrop-blur-md font-bold uppercase tracking-wider">
                {publisherName}
              </span>
              <div className="flex items-center gap-1.5 text-gray-200 font-medium">
                <Clock className="w-4 h-4" />
                <span>
                  {article.publishedAt
                    ? new Date(article.publishedAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : 'Recent'}
                </span>
              </div>
            </div>
          </a>

          {/* Article Header & Metadata */}
          <div className="p-6 sm:p-10 space-y-6">
            
            <a
              href={article.url || '#'}
              target={article.url ? '_blank' : '_self'}
              rel="noopener noreferrer"
              className="block group/title cursor-pointer"
              title={`Open news in ${publisherName} resource`}
            >
              <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 dark:text-white leading-tight group-hover/title:text-purple-600 dark:group-hover/title:text-purple-400 transition-colors">
                {article.title}
              </h1>
            </a>

            {/* Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-gray-100 dark:border-purple-900/20 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-600" />
                  <span>{article.author || `${publisherName} Bureau`}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  <span>
                    {article.publishedAt
                      ? new Date(article.publishedAt).toLocaleDateString('en-IN')
                      : 'Today'}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Save, Share, AI Summary */}
              <div className="flex items-center gap-2">
                {article.url && (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-md shadow-purple-600/30 transition-all cursor-pointer"
                    title={`Read complete article on ${publisherName}`}
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  onClick={handleSaveToggle}
                  className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all border ${
                    saved
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-purple-900/30 hover:border-purple-400'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                  <span>{saved ? 'Saved' : 'Save Article'}</span>
                </button>

                <button
                  onClick={handleShare}
                  className="px-3 py-1.5 rounded-xl font-bold bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-purple-900/30 hover:border-purple-400 flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Share'}</span>
                </button>

                <button
                  onClick={() => setShowSummary(true)}
                  className="px-3.5 py-1.5 rounded-xl font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 hover:bg-purple-200 flex items-center gap-1.5 transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
                  <span>AI Summary</span>
                </button>
              </div>
            </div>

            {/* Article Body Content */}
            <div className="prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-200 leading-relaxed text-sm sm:text-base space-y-4">
              <p className="font-semibold text-base sm:text-lg text-gray-900 dark:text-gray-100 leading-normal">
                {article.description}
              </p>

              {article.content && (
                <div className="mt-4 whitespace-pre-line text-gray-700 dark:text-gray-300">
                  {article.content}
                </div>
              )}

              {/* Publisher Attribution & Excerpt Disclosure */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 text-xs text-gray-500 space-y-2 mt-6">
                <p>
                  <strong className="text-gray-800 dark:text-gray-200">Publisher Attribution:</strong> This article is aggregated from{' '}
                  <span className="font-bold text-purple-600 dark:text-purple-400">{publisherName}</span>. In adherence to copyright and news reproduction guidelines, NewsLens AI provides excerpt intelligence and links directly to the publisher's official platform for full reading.
                </p>
                {article.url && (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    <span>Read full unedited coverage on {publisherName}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* MAIN FEATURE: BIG PURPLE COMPARE THIS ARTICLE BUTTON */}
            <div className="pt-6 border-t border-gray-100 dark:border-purple-900/30">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-900/10 via-purple-600/10 to-indigo-900/10 border border-purple-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <h4 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center justify-center sm:justify-start gap-2">
                    <Split className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    <span>How are other Indian publishers covering this story?</span>
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Compare perspective framing across Times of India, The Hindu, NDTV, and Indian Express.
                  </p>
                </div>

                <button
                  onClick={handleCompare}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-xl shadow-purple-600/30 hover:shadow-purple-600/50 hover:scale-102 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Split className="w-5 h-5" />
                  <span>Compare This Article</span>
                </button>
              </div>
            </div>

          </div>
        </article>

      </div>

      <AISummaryModal
        article={article}
        isOpen={showSummary}
        onClose={() => setShowSummary(false)}
      />
    </div>
  );
};
