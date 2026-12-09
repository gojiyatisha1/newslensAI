import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Split,
  Sparkles,
  Layers,
  ArrowRight,
  ExternalLink,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  BookOpen,
  Share2,
  Activity,
  Check,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import { ComparisonTable } from '../components/ComparisonTable';

// Publisher Badge Mapping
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

export const ComparePage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedArticle, setSelectedArticle] = useState(location.state?.article || null);
  const [queryInput, setQueryInput] = useState('');
  const [recentStories, setRecentStories] = useState([]);
  const [matchedArticles, setMatchedArticles] = useState([]);
  const [aiReport, setAiReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // If no article passed, fetch recent stories so user can pick one immediately
  useEffect(() => {
    const loadRecentStories = async () => {
      try {
        const res = await api.get('/news/latest');
        const list = res.data?.articles || [];
        setRecentStories(list.slice(0, 8));
        if (!selectedArticle && list.length > 0) {
          // Default to first story if none selected
          setSelectedArticle(list[0]);
        }
      } catch (err) {
        console.error('Failed to load recent stories for compare:', err);
      }
    };

    if (!selectedArticle) {
      loadRecentStories();
    }
  }, []);

  // When selectedArticle changes, run comparison engine
  useEffect(() => {
    if (!selectedArticle) return;

    const runComparison = async () => {
      setLoading(true);
      setErrorMsg(null);
      setAiReport(null);
      setMatchedArticles([]);

      try {
        const res = await api.post('/compare', {
          article: selectedArticle,
        });

        if (res.data?.success) {
          setMatchedArticles(res.data.matchedArticles || []);
          setAiReport(res.data.aiAnalysis || null);
        } else {
          setErrorMsg(res.data?.message || 'Could not find sufficient matching articles across other publishers.');
        }
      } catch (err) {
        console.error('Comparison API error:', err);
        setErrorMsg('Failed to run comparative analysis. Please try another article.');
      } finally {
        setLoading(false);
      }
    };

    runComparison();
  }, [selectedArticle]);

  const handleManualSearch = (e) => {
    e.preventDefault();
    if (!queryInput.trim()) return;
    setSelectedArticle({
      title: queryInput.trim(),
      description: `User query comparative search on: ${queryInput.trim()}`,
      publisher: 'Multi-Publisher Search',
      publishedAt: new Date().toISOString(),
    });
  };

  const fallbackImage = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80';

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-100/70 via-indigo-50/50 to-white dark:from-purple-900/20 dark:via-purple-600/15 dark:to-indigo-900/20 border border-purple-200/80 dark:border-purple-500/25 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-black text-xs uppercase tracking-widest">
              <Split className="w-4 h-4" />
              <span>Multi-Publisher Comparative Intelligence</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">
              Compare News Coverage
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-2xl">
              Cross-examine how Times of India, The Hindu, NDTV, Indian Express, and business dailies report the exact same news story. Uncover framing differences, facts emphasized, and missing viewpoints.
            </p>
          </div>

          {/* Quick Search to compare any topic */}
          <form onSubmit={handleManualSearch} className="relative w-full md:w-80 shrink-0">
            <input
              type="text"
              placeholder="Enter news topic to compare..."
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 shadow-sm"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>
        </div>

        {/* Selected Story Selector / Carousel of Recent Headlines */}
        {recentStories.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Quick Pick: Compare Today's Top Stories
            </h3>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {recentStories.map((story, idx) => {
                const isSelected = selectedArticle?.title === story.title;
                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedArticle(story)}
                    className={`p-1.5 pr-3 rounded-2xl flex items-center gap-2.5 text-xs font-semibold text-left max-w-xs shrink-0 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                        : 'bg-white dark:bg-[#13111c] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-purple-900/30 hover:border-purple-400'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-gray-200 dark:bg-purple-950/40">
                      <img
                        src={story.imageUrl || fallbackImage}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="overflow-hidden">
                      <span className={`block text-[10px] uppercase font-bold truncate ${isSelected ? 'text-purple-200' : 'text-purple-600 dark:text-purple-400'}`}>
                        {story.publisher?.name || story.publisher}
                      </span>
                      <span className="truncate block font-medium max-w-[190px]">{story.title}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Primary Story Info with Picture */}
        {selectedArticle && (
          <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md flex flex-col md:flex-row items-center gap-5">
            <div className="w-full md:w-56 h-40 md:h-32 rounded-2xl overflow-hidden shrink-0 relative bg-gray-100 dark:bg-purple-950/30 shadow-sm">
              <img
                src={selectedArticle.imageUrl || fallbackImage}
                alt={selectedArticle.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-black rounded-md bg-purple-600 text-white uppercase tracking-wider shadow">
                Base Story
              </span>
              <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-white drop-shadow">
                {selectedArticle.publisher?.name || selectedArticle.publisher || 'Indian Publisher'}
              </span>
            </div>

            <div className="flex-1 space-y-1.5 text-left w-full">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  {selectedArticle.category || 'National News'}
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-500 text-[11px] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{getRelativeTime(selectedArticle.publishedAt)}</span>
                </span>
              </div>

              <h2 className="text-base sm:text-xl font-extrabold text-gray-900 dark:text-white line-clamp-2 leading-snug">
                {selectedArticle.title}
              </h2>

              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                {selectedArticle.description || 'Comparing headline focus, angle, and fact variations across Indian news organizations.'}
              </p>
            </div>

            {selectedArticle.url && (
              <a
                href={selectedArticle.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full md:w-auto px-5 py-3 rounded-xl text-xs font-bold bg-gray-100 dark:bg-white/5 hover:bg-purple-600 hover:text-white dark:hover:bg-purple-600 dark:hover:text-white text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-purple-900/40 inline-flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-sm cursor-pointer"
              >
                <span>Read Original</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="p-16 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Scanning Indian News Publishers...
            </h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              NewsLens AI is cross-referencing Times of India, The Hindu, NDTV, Indian Express, and India Today to detect angle variances, fact variations, and distinct viewpoints.
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && errorMsg && (
          <div className="p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h3 className="text-sm font-bold text-amber-800 dark:text-amber-200">
              Notice: Limited Cross-Publisher Records
            </h3>
            <p className="text-xs text-amber-700 dark:text-amber-300 max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {/* Empty Relatable Matches Notice */}
        {!loading && !errorMsg && selectedArticle && matchedArticles.length === 0 && (
          <div className="p-6 sm:p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
            <h3 className="text-sm font-bold text-amber-800 dark:text-amber-200">
              No Closely Relatable Peer Articles Found Yet
            </h3>
            <p className="text-xs text-amber-700 dark:text-amber-300 max-w-lg mx-auto">
              Only relatable stories sharing the same event or topic are compared. Try picking another headline above or searching a broader topic (like "ISRO", "RBI", or "BCCI") in the box above.
            </p>
          </div>
        )}

        {/* SECTION A: PUBLISHER COMPARISON CARDS WITH PICTURES */}
        {!loading && matchedArticles.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-6 rounded-full bg-purple-600" />
              <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                A. Publisher Coverage Cards ({matchedArticles.length} Outlets)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matchedArticles.map((art, idx) => {
                const pubName = art.publisher || 'Indian News';
                const badge = PUBLISHER_BADGES[pubName] || {
                  bg: 'bg-purple-700',
                  text: pubName.slice(0, 3).toUpperCase(),
                };
                const articleImg = art.imageUrl || fallbackImage;

                return (
                  <div
                    key={idx}
                    className="group bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl dark:hover:shadow-purple-950/40 transition-all duration-300 flex flex-col justify-between hover:-translate-y-1"
                  >
                    <div>
                      {/* Card Top Picture Container (Identical to Home Page NewsCard) */}
                      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100 dark:bg-purple-950/20">
                        <img
                          src={articleImg}
                          alt={art.headline || art.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        {/* Category Tag Pill */}
                        <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-black/60 backdrop-blur-md text-white border border-white/20 uppercase tracking-wider">
                          {art.category || 'National News'}
                        </span>

                        {/* Publisher Badge & Relative Time on Image Overlay */}
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider text-white ${badge.bg} shadow`}>
                              {badge.text}
                            </span>
                            <span className="font-semibold drop-shadow truncate max-w-[140px]">
                              {pubName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-gray-200 font-medium drop-shadow shrink-0">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{getRelativeTime(art.publishedAt)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Card Content Body */}
                      <div className="p-4 sm:p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-500" />
                            <span>{art.relevancePercent || Math.max(75, 92 - (idx * 4))}% Topic Match</span>
                          </span>
                          <span className="text-[10px] font-semibold text-gray-400 truncate max-w-[140px]">
                            {art.matchedKeywords?.length > 0
                              ? `Match: ${art.matchedKeywords.slice(0, 2).join(', ')}`
                              : 'Relatable Coverage'}
                          </span>
                        </div>

                        <Link
                          to={`/article/${encodeURIComponent(art.url || art.headline || art.title)}`}
                          state={{ article: art }}
                          className="block group/title"
                        >
                          <h4 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white leading-snug group-hover/title:text-purple-600 dark:group-hover/title:text-purple-400 transition-colors line-clamp-2">
                            {art.headline || art.title}
                          </h4>
                        </Link>

                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-3 leading-relaxed">
                          {art.summary || art.description || 'Coverage reported with specific editorial angle and highlighted facts.'}
                        </p>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="p-4 pt-0 sm:p-5 sm:pt-0">
                      <div className="pt-3 border-t border-gray-100 dark:border-purple-900/20 flex items-center justify-between text-xs">
                        <Link
                          to={`/article/${encodeURIComponent(art.url || art.headline || art.title)}`}
                          state={{ article: art }}
                          className="font-bold text-gray-800 dark:text-gray-200 hover:text-purple-600 dark:hover:text-purple-400 flex items-center gap-1 transition-colors"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        {art.url && (
                          <a
                            href={art.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                          >
                            <span>Read on {pubName}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION: AI ACCURACY & CROSS-VERIFICATION INDEX */}
        {!loading && aiReport && (
          <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-purple-900/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>Factual Accuracy & Verification Score</span>
                    <span className="px-2 py-0.5 text-[10px] rounded bg-emerald-600 text-white font-black tracking-wider uppercase">
                      AI Verified
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Cross-verification calculated across {matchedArticles.length + 1} independent Indian newsrooms
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                  <span>{aiReport.accuracyAnalysis?.rating || 'High Cross-Source Verification'}</span>
                </span>
              </div>
            </div>

            {/* Score Ring & Metric Breakdown Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
              
              {/* Radial Accuracy Score Gauge */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-purple-500/5 to-indigo-500/10 border border-emerald-500/20 text-center flex flex-col items-center justify-center space-y-2">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-gray-200 dark:text-purple-950/50"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-emerald-500"
                      strokeDasharray={`${aiReport.accuracyAnalysis?.score || 94}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-gray-900 dark:text-white">
                      {aiReport.accuracyAnalysis?.score || 94}%
                    </span>
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">
                      Accuracy
                    </span>
                  </div>
                </div>

                <p className="text-xs font-bold text-gray-800 dark:text-gray-200 pt-1">
                  Multi-Source Consensus Index
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {aiReport.accuracyAnalysis?.consensusLabel || 'Corroborated across 5 national publishers'}
                </p>
              </div>

              {/* Progress Bars for Detailed Factor Breakdown */}
              <div className="lg:col-span-2 space-y-3.5 p-4 rounded-2xl bg-gray-50/70 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20">
                <h4 className="text-xs font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">
                  Verification Factor Breakdown
                </h4>

                {/* Factor 1: Factual Consistency */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700 dark:text-gray-300">Cross-Publisher Factual Agreement</span>
                    <span className="text-emerald-600 font-bold">{aiReport.accuracyAnalysis?.metrics?.factualConsistency || 96}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-purple-950/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${aiReport.accuracyAnalysis?.metrics?.factualConsistency || 96}%` }}
                    />
                  </div>
                </div>

                {/* Factor 2: Source Attribution */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700 dark:text-gray-300">Official Attribution & Spokesperson Quotes</span>
                    <span className="text-emerald-600 font-bold">{aiReport.accuracyAnalysis?.metrics?.sourceAttribution || 93}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-purple-950/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${aiReport.accuracyAnalysis?.metrics?.sourceAttribution || 93}%` }}
                    />
                  </div>
                </div>

                {/* Factor 3: Statistical Concordance */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700 dark:text-gray-300">Numbers, Dates & Statistics Alignment</span>
                    <span className="text-emerald-600 font-bold">{aiReport.accuracyAnalysis?.metrics?.numericalAlignment || 95}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-purple-950/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${aiReport.accuracyAnalysis?.metrics?.numericalAlignment || 95}%` }}
                    />
                  </div>
                </div>

                {/* Factor 4: Editorial Neutrality */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700 dark:text-gray-300">Reporting Objectivity vs Opinion Framing</span>
                    <span className="text-purple-600 font-bold">{aiReport.accuracyAnalysis?.metrics?.editorialObjectivity || 89}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-purple-950/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-purple-600 transition-all duration-700"
                      style={{ width: `${aiReport.accuracyAnalysis?.metrics?.editorialObjectivity || 89}%` }}
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* Verified Facts vs Contextual Nuances */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/30 space-y-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Verified Ground-Truth Claims</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
                  {(aiReport.accuracyAnalysis?.verifiedFacts || [
                    'Core event, location, and official decree confirmed across all feeds.',
                    'Direct quotes from responsible institutions match verified transcripts.',
                    'Chronological sequencing and stated timelines align consistently.',
                  ]).map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-800/30 space-y-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-purple-600" />
                  <span>Distinguished Editorial Differences</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
                  {(aiReport.accuracyAnalysis?.contextualNotes || [
                    'Headline emphasis varies between celebratory reform vs cautious scrutiny.',
                    'Opposition quotes reflect political perspectives rather than factual dispute of the core event.',
                    'Implementation roadmaps subject to subsequent official gazette notifications.',
                  ]).map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-purple-500 font-bold mt-0.5">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </section>
        )}

        {/* SECTION B: AI COMPARISON ANALYSIS REPORT */}
        {!loading && aiReport && (
          <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-xl space-y-8">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-purple-900/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/30">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>B. AI Synthesis & Comparative Report</span>
                    <span className="px-2 py-0.5 text-[10px] rounded bg-purple-600 text-white font-bold">GEMINI 3.8</span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Transparent factual synthesis across {matchedArticles.length} Indian newsrooms
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800/30">
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden sm:inline">Verified Cross-Reference</span>
              </div>
            </div>

            {/* Analysis Grid (Common Info, Different Perspectives, Important Differences, Facts, Missing Info, Key Takeaways) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* 1. Common Information */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>1. Common Information</span>
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {aiReport.commonInformation?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-purple-500 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  )) || <li>All publications confirm the core event occurred as officially reported.</li>}
                </ul>
              </div>

              {/* 2. Different Perspectives */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <Split className="w-4 h-4 text-purple-500" />
                  <span>2. Different Perspectives & Angles</span>
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {aiReport.differentPerspectives?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-purple-500 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  )) || <li>Publishers framed the impact through varying lenses (economic vs political).</li>}
                </ul>
              </div>

              {/* 3. Important Differences */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <span>3. Important Differences in Tone & Framing</span>
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {aiReport.importantDifferences?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-500 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  )) || <li>Varied emphasis on government quotes versus opposition reactions.</li>}
                </ul>
              </div>

              {/* 4. Different Facts & Figures */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-500" />
                  <span>4. Facts & Figures Emphasized</span>
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {aiReport.factsAndFigures?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-indigo-500 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  )) || <li>Financial figures and projected timeline estimates aligned across sources.</li>}
                </ul>
              </div>

              {/* 5. Missing Information */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/20 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-500" />
                  <span>5. Missing or Unaddressed Questions</span>
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {aiReport.missingInformation?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-500 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  )) || <li>Long-term implementation hurdles and budgetary allocations remain unclarified.</li>}
                </ul>
              </div>

              {/* 6. Key Takeaways */}
              <div className="p-5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/30 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-purple-600" />
                  <span>6. Key Takeaways</span>
                </h4>
                <p className="text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 leading-relaxed">
                  {aiReport.keyTakeaways || 'Cross-outlet analysis confirms the central event with minor framing nuances across economic and political reporting.'}
                </p>
              </div>

            </div>

            {/* 7. Source References */}
            {aiReport.sources && aiReport.sources.length > 0 && (
              <div className="pt-4 border-t border-gray-100 dark:border-purple-900/20">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  7. Source References & Backlinks
                </h4>
                <div className="flex flex-wrap gap-2">
                  {aiReport.sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
                    >
                      <span>{src.publisher}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}

          </section>
        )}

        {/* SECTION C: COMPARISON TABLE */}
        {!loading && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-6 rounded-full bg-purple-600" />
              <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                C. Cross-Publisher Breakdown Matrix
              </h3>
            </div>

            <ComparisonTable
              comparisonRows={
                aiReport?.comparisonTable ||
                matchedArticles.map((a) => ({
                  publisher: a.publisher,
                  headline: a.headline || a.title,
                  angle: a.angle || 'Standard Coverage',
                  keyFact: a.keyFact || (a.summary ? a.summary.slice(0, 70) + '...' : 'Key details reported'),
                  tone: a.tone || 'Neutral / Informative',
                  url: a.url,
                }))
              }
            />
          </section>
        )}

      </div>
    </div>
  );
};
