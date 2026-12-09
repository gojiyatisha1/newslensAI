import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import {
  Search,
  Filter,
  Calendar,
  Newspaper,
  Layers,
  X,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { NewsCard } from '../components/NewsCard';
import { AISummaryModal } from '../components/AISummaryModal';
import { PUBLISHERS } from '../components/PublisherFilter';
import { ALL_CATEGORIES } from '../components/CategoryPills';

const SearchBoxPanel = React.memo(({ externalQuery, onSubmitQuery }) => {
  const [query, setQuery] = useState(externalQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    setQuery(externalQuery);
  }, [externalQuery]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (!showSuggestions || clean.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .get('/news/suggestions', { params: { q: clean }, signal: controller.signal })
        .then((res) => setSuggestions(res.data?.suggestions || []))
        .catch(() => {});
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, showSuggestions]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSubmitQuery(query.trim());
  };

  return (
    <div className="relative" ref={boxRef}>
      <form onSubmit={handleSubmit} className="relative">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search Indian headlines, politics, economy, tech, cricket, publishers..."
          value={query}
          onFocus={() => setShowSuggestions(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowSuggestions(true);
          }}
          className="w-full pl-12 pr-32 py-3.5 text-sm sm:text-base rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 shadow-inner"
        />
        <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear Search Input"
            className="absolute right-24 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-700 transition-colors shadow-md shadow-purple-600/30 cursor-pointer"
        >
          Search
        </button>
      </form>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white dark:bg-[#1a1626] border border-gray-200 dark:border-purple-900/40 shadow-2xl z-30 overflow-hidden divide-y divide-gray-100 dark:divide-purple-900/20">
          {suggestions.map((item, idx) => (
            <button
              key={`${item.type}-${idx}`}
              type="button"
              onClick={() => {
                setQuery(item.query);
                setShowSuggestions(false);
                onSubmitQuery(item.query);
              }}
              className="w-full px-4 py-2.5 text-left text-xs sm:text-sm hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="truncate text-gray-800 dark:text-gray-200 font-medium">{item.label}</span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 shrink-0">
                {item.type}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

const SearchResultsGrid = React.memo(({
  loading,
  errorMsg,
  results,
  activeQuery,
  visibleCount,
  onLoadMore,
  onRetry,
  onClearAll,
  onOpenSummary,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-96 rounded-2xl bg-gray-200 dark:bg-purple-950/20 animate-pulse" />
        ))}
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="py-16 text-center rounded-3xl bg-white dark:bg-[#13111c] border border-red-200 dark:border-red-900/30 p-8 space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
          Search Connection Error
        </h3>
        <p className="text-xs text-gray-500 max-w-md mx-auto">{errorMsg}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Search</span>
        </button>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="py-20 text-center rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 p-8 space-y-4">
        <Search className="w-12 h-12 text-gray-400 mx-auto" />
        <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
          No matching articles found {activeQuery ? `for "${activeQuery}"` : ''}
        </h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Try searching for different keywords (e.g. Cricket, AI, Economy, ISRO, Elections) or reset publisher, category, and time filters.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClearAll}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 transition-colors cursor-pointer"
          >
            Clear Filters & Show All
          </button>
        </div>
      </div>
    );
  }

  const displayed = results.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayed.map((article, idx) => (
          <NewsCard
            key={article.url || article.id || `${activeQuery}-${idx}`}
            article={article}
            highlightQuery={activeQuery}
            onOpenSummary={onOpenSummary}
          />
        ))}
      </div>
      {results.length > visibleCount && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onLoadMore}
            className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#13111c] border border-purple-200 dark:border-purple-900/40 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer shadow-sm"
          >
            Show More Results ({results.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
});

export const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navSearchTs = location.state?.searchTs || 0;
  const urlQuery = searchParams.get('q') || '';
  const selectedPublisher = searchParams.get('publisher') || 'all';
  const selectedCategory = searchParams.get('category') || 'all';
  const sortBy = searchParams.get('sortBy') || 'relevance';
  const timeRange = searchParams.get('timeRange') || 'all';

  const [activeQuery, setActiveQuery] = useState(urlQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [visibleCount, setVisibleCount] = useState(24);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('newslens_recent_searches')) || [
          'Indian Economy',
          'AI Innovation',
          'ISRO Space Mission',
          'Cricket',
          'Elections',
        ]
      );
    } catch {
      return ['Indian Economy', 'AI Innovation', 'ISRO Space Mission', 'Cricket'];
    }
  });
  const [activeSummaryArticle, setActiveSummaryArticle] = useState(null);
  const requestSeqRef = useRef(0);

  const saveRecentSearch = useCallback((cleanTerm) => {
    if (!cleanTerm) return;
    setRecentSearches((prev) => {
      const updated = [
        cleanTerm,
        ...prev.filter((s) => s.toLowerCase() !== cleanTerm.toLowerCase()),
      ].slice(0, 6);
      try {
        localStorage.setItem('newslens_recent_searches', JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  }, []);

  const updateUrlParams = useCallback((overrides = {}) => {
    const next = {
      q: urlQuery,
      publisher: selectedPublisher,
      category: selectedCategory,
      sortBy,
      timeRange,
      ...overrides,
    };

    const params = {};
    if (next.q && next.q.trim()) params.q = next.q.trim();
    if (next.publisher && next.publisher !== 'all') params.publisher = next.publisher;
    if (next.category && next.category !== 'all') params.category = next.category;
    if (next.sortBy && next.sortBy !== 'relevance') params.sortBy = next.sortBy;
    if (next.timeRange && next.timeRange !== 'all') params.timeRange = next.timeRange;

    setSearchParams(params);
  }, [urlQuery, selectedPublisher, selectedCategory, sortBy, timeRange, setSearchParams]);

  // Execute search whenever URL query, filters, sort, or manual resubmit changes
  useEffect(() => {
    const cleanTerm = urlQuery.trim();
    const requestId = ++requestSeqRef.current;
    const controller = new AbortController();

    setLoading(true);
    setErrorMsg(null);
    setActiveQuery(cleanTerm);
    setVisibleCount(24);

    if (cleanTerm) {
      saveRecentSearch(cleanTerm);
    }

    const fetchWithRetry = async (attempt = 1) => {
      let retrying = false;
      try {
        const res = await api.get('/news/search', {
          signal: controller.signal,
          headers: { 'Cache-Control': 'no-cache' },
          params: {
            q: cleanTerm || undefined,
            publisher: selectedPublisher !== 'all' ? selectedPublisher : undefined,
            category: selectedCategory !== 'all' ? selectedCategory : undefined,
            sortBy,
            timeRange: timeRange !== 'all' ? timeRange : undefined,
            _t: Date.now(),
          },
        });
        if (requestId !== requestSeqRef.current) return;
        setResults(res.data?.articles || []);
      } catch (err) {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
        if (requestId !== requestSeqRef.current) return;
        if (attempt < 2) {
          retrying = true;
          await new Promise((r) => setTimeout(r, 400));
          if (requestId === requestSeqRef.current && !controller.signal.aborted) {
            return fetchWithRetry(attempt + 1);
          }
          retrying = false;
          return;
        }
        console.error('Search request failed:', err);
        setResults([]);
        setErrorMsg('Unable to reach the search server. Please ensure the backend is running on port 5000.');
      } finally {
        if (!retrying && requestId === requestSeqRef.current) {
          setLoading(false);
        }
      }
    };

    fetchWithRetry();

    return () => {
      controller.abort();
    };
  }, [urlQuery, selectedPublisher, selectedCategory, sortBy, timeRange, searchTrigger, navSearchTs, saveRecentSearch]);

  const runQuery = useCallback((term) => {
    const clean = (term || '').trim();
    if (clean === urlQuery.trim()) {
      setSearchTrigger((n) => n + 1);
    } else {
      updateUrlParams({ q: clean });
    }
  }, [urlQuery, updateUrlParams]);

  const handleClearAll = useCallback(() => {
    if (
      urlQuery ||
      selectedPublisher !== 'all' ||
      selectedCategory !== 'all' ||
      sortBy !== 'relevance' ||
      timeRange !== 'all'
    ) {
      setSearchParams({});
    } else {
      setSearchTrigger((n) => n + 1);
    }
  }, [urlQuery, selectedPublisher, selectedCategory, sortBy, timeRange, setSearchParams]);

  const handleOpenSummary = useCallback((art) => setActiveSummaryArticle(art), []);
  const handleLoadMore = useCallback(() => setVisibleCount((n) => n + 24), []);
  const handleRetry = useCallback(() => setSearchTrigger((n) => n + 1), []);

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Search Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-md space-y-4">
          <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider">
            <Search className="w-4 h-4" />
            <span>Indian News Search Engine</span>
          </div>

          <SearchBoxPanel externalQuery={urlQuery} onSubmitQuery={runQuery} />

          {/* Recent / Trending Search Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
            <span className="text-gray-400 font-semibold flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Trending Searches:</span>
            </span>
            {recentSearches.map((term, i) => (
              <button
                key={i}
                type="button"
                onClick={() => runQuery(term)}
                className={`px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                  activeQuery.toLowerCase() === term.toLowerCase()
                    ? 'bg-purple-600 text-white border-purple-600 font-bold shadow-sm shadow-purple-600/30'
                    : 'bg-gray-100 dark:bg-white/5 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 border-gray-200/60 dark:border-purple-900/20'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls (Publisher, Category, Time Range, Sort) */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <Newspaper className="w-3.5 h-3.5 text-purple-600" />
              <select
                value={selectedPublisher}
                onChange={(e) => updateUrlParams({ publisher: e.target.value })}
                className="p-1.5 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/30 text-gray-800 dark:text-gray-200 text-xs font-semibold focus:outline-none"
              >
                <option value="all">All Publishers</option>
                {PUBLISHERS.filter((p) => p.id !== 'all').map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <select
                value={selectedCategory}
                onChange={(e) => updateUrlParams({ category: e.target.value })}
                className="p-1.5 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/30 text-gray-800 dark:text-gray-200 text-xs font-semibold focus:outline-none"
              >
                <option value="all">All Categories</option>
                {ALL_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-purple-600" />
              <select
                value={timeRange}
                onChange={(e) => updateUrlParams({ timeRange: e.target.value })}
                className="p-1.5 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/30 text-gray-800 dark:text-gray-200 text-xs font-semibold focus:outline-none"
              >
                <option value="all">All Time</option>
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-purple-600" />
              <select
                value={sortBy}
                onChange={(e) => updateUrlParams({ sortBy: e.target.value })}
                className="p-1.5 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/30 text-gray-800 dark:text-gray-200 text-xs font-semibold focus:outline-none"
              >
                <option value="relevance">Most Relevant</option>
                <option value="date">Latest First</option>
                <option value="publisher">By Publisher</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-gray-500 font-medium">
            Found {results.length} {results.length === 1 ? 'article' : 'articles'} {activeQuery ? `for "${activeQuery}"` : 'across all beats'}
          </div>
        </div>

        {/* Results Grid */}
        <SearchResultsGrid
          loading={loading}
          errorMsg={errorMsg}
          results={results}
          activeQuery={activeQuery}
          visibleCount={visibleCount}
          onLoadMore={handleLoadMore}
          onRetry={handleRetry}
          onClearAll={handleClearAll}
          onOpenSummary={handleOpenSummary}
        />
      </div>

      <AISummaryModal
        article={activeSummaryArticle}
        isOpen={!!activeSummaryArticle}
        onClose={() => setActiveSummaryArticle(null)}
      />
    </div>
  );
};
