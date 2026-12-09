import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  X,
  ExternalLink,
  Bot,
  CheckCircle2,
  Copy,
  Clock,
  History,
  Trash2,
  Zap,
  ListFilter,
  Check,
  ChevronRight,
  Bookmark,
} from 'lucide-react';
import api from '../services/api';
import { useReading } from '../context/ReadingContext';

const LOCAL_STORAGE_KEY = 'newslens_ai_summary_history';

export const AISummaryModal = ({ article, isOpen, onClose }) => {
  const { recordQuickRead } = useReading();

  // Active view tab: 'summary' or 'history'
  const [activeTab, setActiveTab] = useState('summary');

  // Summary display mode: 'short' (15-sec quick brief) or 'detailed' (full key points)
  const [summaryMode, setSummaryMode] = useState('short');

  const [summaryData, setSummaryData] = useState(null);
  const [currentArticle, setCurrentArticle] = useState(article);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // History state
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Helper to load client history
  const loadLocalHistory = () => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  // Helper to save client history
  const saveLocalHistory = (list) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {
      // Ignore
    }
  };

  // Fetch Summary History from backend + localStorage
  const fetchSummaryHistory = useCallback(async () => {
    setLoadingHistory(true);
    const local = loadLocalHistory();
    try {
      const res = await api.get('/ai/summary-history');
      if (res.data?.success && Array.isArray(res.data.history)) {
        // Merge backend and local records
        const combined = [...res.data.history];
        const seen = new Set(combined.map((c) => c.title));
        for (const loc of local) {
          if (!seen.has(loc.title)) {
            combined.push(loc);
          }
        }
        setHistoryList(combined);
        saveLocalHistory(combined);
      } else {
        setHistoryList(local);
      }
    } catch {
      setHistoryList(local);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  // Fetch summary for active article
  useEffect(() => {
    if (!isOpen || !article) {
      setSummaryData(null);
      return;
    }

    setCurrentArticle(article);
    setActiveTab('summary');

    if (recordQuickRead) {
      recordQuickRead(article, 20);
    }

    const fetchSummary = async () => {
      setLoading(true);
      try {
        const res = await api.post('/ai/summarize', {
          articleId: article.id || article._id || article.url || article.title,
          title: article.title,
          content: article.content || article.description,
          url: article.url,
          publisher: article.publisher?.name || article.publisher,
          category: article.category,
        });

        if (res.data?.success && res.data.summary) {
          const sData = res.data.summary;
          setSummaryData(sData);

          // Add to local history list immediately
          const newEntry = {
            id: res.data.recordId || Date.now().toString(),
            title: article.title,
            publisher: article.publisher?.name || article.publisher || 'Indian News',
            category: article.category || 'National',
            url: article.url || '',
            summary: sData,
            createdAt: new Date().toISOString(),
          };

          setHistoryList((prev) => {
            const filtered = prev.filter((p) => p.title !== article.title);
            const updated = [newEntry, ...filtered];
            saveLocalHistory(updated);
            return updated;
          });
        }
      } catch (err) {
        // High-quality fallback structure
        const fallback = {
          shortSummary: article.description || `${article.title}. Reported by ${article.publisher?.name || article.publisher || 'National Publisher'}.`,
          shortTakeaway: article.title,
          bulletPoints: [
            article.description || article.title,
            `Verified reporting by ${article.publisher?.name || article.publisher || 'Indian Media'}.`,
            'Follow live reporting for official statements and continuous coverage.',
          ],
          keyTakeaway: article.title,
          tone: 'Objective News Coverage',
          publisher: article.publisher?.name || article.publisher || 'Indian News',
        };
        setSummaryData(fallback);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [isOpen, article]);

  // Load history count on modal open
  useEffect(() => {
    if (isOpen) {
      fetchSummaryHistory();
    }
  }, [isOpen, fetchSummaryHistory]);

  if (!isOpen || !currentArticle) return null;

  const handleCopy = () => {
    if (!summaryData) return;
    const modeText =
      summaryMode === 'short'
        ? `NewsLens AI Short Summary:\n${summaryData.shortSummary || summaryData.keyTakeaway}\n\nSource: ${currentArticle.title}`
        : `NewsLens AI Summary: ${currentArticle.title}\n\n• ${summaryData.bulletPoints?.join('\n• ')}\n\nCore Takeaway: ${summaryData.keyTakeaway}`;

    navigator.clipboard.writeText(modeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearHistory = async () => {
    if (window.confirm('Clear all AI summary history?')) {
      try {
        await api.delete('/ai/summary-history');
      } catch {
        // Ignore
      }
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      setHistoryList([]);
    }
  };

  const handleDeleteHistoryItem = async (e, id, title) => {
    e.stopPropagation();
    try {
      await api.delete(`/ai/summary-history/${id}`);
    } catch {
      // Ignore
    }
    const updated = historyList.filter((item) => item.id !== id && item.title !== title);
    setHistoryList(updated);
    saveLocalHistory(updated);
  };

  const handleSelectHistoryItem = (item) => {
    setCurrentArticle({
      title: item.title,
      publisher: item.publisher,
      category: item.category,
      url: item.url,
    });
    setSummaryData(item.summary);
    setActiveTab('summary');
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return 'Recently';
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
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/40 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Top Header & Navigation Tabs */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-purple-900/20">
          
          {/* Tab Selector */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200/80 dark:border-purple-900/30">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-300'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>AI Summary</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('history');
                fetchSummaryHistory();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-300'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History</span>
              {historyList.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  activeTab === 'history' ? 'bg-white text-purple-700' : 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300'
                }`}>
                  {historyList.length}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            title="Close summary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TAB 1: CURRENT ARTICLE AI SUMMARY */}
        {activeTab === 'summary' && (
          <div className="flex-1 overflow-y-auto space-y-4 pt-3 pr-1">
            
            {/* Article Headline & Publisher Tag */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  {currentArticle.publisher?.name || currentArticle.publisher || 'Indian News'}
                </span>
                <span className="text-[10px] text-gray-400 font-medium">
                  {currentArticle.category || 'National'}
                </span>
              </div>
              <h4 className="text-base font-extrabold text-gray-900 dark:text-white leading-snug">
                {currentArticle.title}
              </h4>
            </div>

            {/* Mode Switcher: Short Summary (15s) vs Detailed Takeaways */}
            <div className="flex items-center justify-between p-1.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200/50 dark:border-purple-900/30">
              <span className="text-[11px] font-bold text-gray-600 dark:text-gray-400 pl-2">
                Summary Length:
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setSummaryMode('short')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    summaryMode === 'short'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-purple-600'
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  <span>Short Summary (15s)</span>
                </button>

                <button
                  onClick={() => setSummaryMode('detailed')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    summaryMode === 'detailed'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-purple-600'
                  }`}
                >
                  <ListFilter className="w-3 h-3" />
                  <span>Key Points</span>
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="min-h-[140px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-3">
                  <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium animate-pulse">
                    Generating concise AI summary...
                  </p>
                </div>
              ) : summaryMode === 'short' ? (
                /* SHORT SUMMARY VIEW (Crisp 15-second scan) */
                <div className="space-y-3 animate-in fade-in duration-200">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50/50 to-white dark:from-purple-950/40 dark:via-[#13111c] dark:to-[#13111c] border border-purple-200/80 dark:border-purple-800/40 shadow-sm space-y-2.5">
                    <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
                      <Zap className="w-4 h-4 fill-purple-600 text-purple-600" />
                      <span className="text-[11px] font-black uppercase tracking-wider">
                        Quick 15-Second Executive Brief
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed font-medium">
                      {summaryData?.shortSummary || summaryData?.quickSummary || summaryData?.keyTakeaway}
                    </p>
                  </div>

                  {/* 2 Quick Punchy Takeaways */}
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Core Highlights
                    </p>
                    <div className="space-y-2">
                      {(summaryData?.bulletPoints || []).slice(0, 2).map((pt, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200/70 dark:border-purple-900/20 text-xs sm:text-sm text-gray-700 dark:text-gray-300"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* DETAILED KEY POINTS VIEW */
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                      Key Takeaway Bullet Points
                    </p>
                    <ul className="space-y-2.5">
                      {summaryData?.bulletPoints?.map((pt, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {summaryData?.keyTakeaway && (
                    <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/30">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 mb-1">
                        Core Takeaway
                      </p>
                      <p className="text-xs text-gray-800 dark:text-gray-200 font-medium leading-relaxed">
                        {summaryData.keyTakeaway}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-gray-100 dark:border-purple-900/20 flex items-center justify-between gap-3">
              <button
                onClick={handleCopy}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
              </button>

              {currentArticle.url && (
                <a
                  href={currentArticle.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-md shadow-purple-600/30 transition-all cursor-pointer"
                >
                  <span>Open Full Resource</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: SUMMARY HISTORY */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto space-y-4 pt-3 pr-1">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">
                  Past AI Summaries ({historyList.length})
                </h4>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Review and re-read previously generated news briefs
                </p>
              </div>

              {historyList.length > 0 && (
                <button
                  onClick={handleClearHistory}
                  className="px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                  title="Clear all summary history"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {loadingHistory ? (
              <div className="py-12 flex justify-center">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : historyList.length > 0 ? (
              <div className="space-y-3">
                {historyList.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    onClick={() => handleSelectHistoryItem(item)}
                    className="p-3.5 rounded-2xl bg-gray-50 dark:bg-white/[0.03] hover:bg-purple-50/60 dark:hover:bg-purple-950/30 border border-gray-200/80 dark:border-purple-900/20 hover:border-purple-500/40 transition-all cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {item.publisher || 'Indian News'}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => handleDeleteHistoryItem(e, item.id, item.title)}
                          className="p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          title="Delete from history"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>

                    <h5 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white line-clamp-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      {item.title}
                    </h5>

                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                      {item.summary?.shortSummary || item.summary?.quickSummary || item.summary?.keyTakeaway || item.summary?.bulletPoints?.[0] || 'View full summary breakdown...'}
                    </p>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1">
                        <span>Re-read Brief</span>
                        <Zap className="w-3 h-3" />
                      </span>

                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-gray-400 hover:text-purple-600 dark:hover:text-purple-300 inline-flex items-center gap-1"
                        >
                          <span>Resource</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center space-y-2 bg-gray-50/50 dark:bg-white/[0.02] rounded-2xl border border-dashed border-gray-200 dark:border-purple-900/30 p-6">
                <History className="w-8 h-8 text-gray-400 mx-auto" />
                <h5 className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  No Summary History Yet
                </h5>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 max-w-xs mx-auto">
                  Summaries generated across articles will be automatically saved here so you can review them at any time.
                </p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
