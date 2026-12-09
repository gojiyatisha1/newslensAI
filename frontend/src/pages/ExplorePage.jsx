import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Compass, Filter, Search, Newspaper, Sparkles, RefreshCw, X } from 'lucide-react';
import api from '../services/api';
import { NewsCard } from '../components/NewsCard';
import { PublisherFilter } from '../components/PublisherFilter';
import { CategoryPills, ALL_CATEGORIES } from '../components/CategoryPills';
import { AISummaryModal } from '../components/AISummaryModal';

export const ExplorePage = ({ categoryParam }) => {
  const { category: routeParam } = useParams();
  const effectiveParam = categoryParam || routeParam || 'all';
  const navigate = useNavigate();

  const activeCategory =
    effectiveParam.toLowerCase() === 'all'
      ? 'All'
      : effectiveParam.charAt(0).toUpperCase() + effectiveParam.slice(1);

  const [selectedPublisher, setSelectedPublisher] = useState('all');
  const [queryFilter, setQueryFilter] = useState('');
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(24);
  const [activeSummaryArticle, setActiveSummaryArticle] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;
    setLoading(true);

    const cat = effectiveParam.toLowerCase();
    const endpoint = cat !== 'all' ? `/news/category/${cat}` : '/news/latest?limit=80';

    api
      .get(endpoint, { signal: controller.signal })
      .then((res) => {
        if (isCurrent) {
          setArticles(res.data?.articles || []);
        }
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
        console.error(`Failed to load ${cat} articles:`, err);
        if (isCurrent) setArticles([]);
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [effectiveParam]);

  const filteredArticles = useMemo(() => {
    const q = queryFilter.trim().toLowerCase();
    return articles.filter((art) => {
      const pubName = (art.publisher?.name || art.publisher || '').toLowerCase();
      const matchesPub =
        selectedPublisher === 'all' || pubName.includes(selectedPublisher.toLowerCase());
      if (!q) return matchesPub;
      const searchable = `${art.title || ''} ${art.description || ''} ${art.content || ''} ${art.category || ''} ${pubName}`.toLowerCase();
      return matchesPub && searchable.includes(q);
    });
  }, [articles, selectedPublisher, queryFilter]);

  const handleOpenSummary = useCallback((art) => setActiveSummaryArticle(art), []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = queryFilter.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`, { state: { searchTs: Date.now() } });
    }
  };

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-purple-900/30 pb-6">
          <div>
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider mb-1">
              <Compass className="w-4 h-4" />
              <span>Explore News Intelligence</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
              {activeCategory === 'All' ? 'All Indian News Categories' : `${activeCategory} News Coverage`}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              17 specialized English beats across top Indian national & business publications.
            </p>
          </div>

          {/* Quick in-page search input */}
          <form onSubmit={handleSearchSubmit} className="relative max-w-sm w-full flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder={`Filter in ${activeCategory}... (Enter for full search)`}
                value={queryFilter}
                onChange={(e) => setQueryFilter(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              {queryFilter && (
                <button
                  type="button"
                  onClick={() => setQueryFilter('')}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filter Controls */}
        <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-4">
          <CategoryPills
            selectedCategory={activeCategory}
            onSelectCategory={(cat) => {
              if (cat.toLowerCase() === 'all') {
                navigate('/explore');
              } else {
                navigate(`/category/${cat.toLowerCase()}`);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <div className="border-t border-gray-100 dark:border-purple-900/20 pt-3">
            <PublisherFilter
              selectedPublisher={selectedPublisher}
              onSelectPublisher={(pub) => setSelectedPublisher(pub)}
            />
          </div>
        </div>

        {/* Article Grid */}
        <div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 rounded-2xl bg-gray-200 dark:bg-purple-950/20 animate-pulse" />
              ))}
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredArticles.slice(0, visibleCount).map((article, idx) => (
                  <NewsCard
                    key={article.url || article.id || idx}
                    article={article}
                    onOpenSummary={handleOpenSummary}
                  />
                ))}
              </div>
              {filteredArticles.length > visibleCount && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + 24)}
                    className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#13111c] border border-purple-200 dark:border-purple-900/40 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer shadow-sm"
                  >
                    Show More Articles ({filteredArticles.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-20 text-center rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 p-8 space-y-4">
              <Newspaper className="w-12 h-12 text-gray-400 mx-auto" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No matching articles found in {activeCategory}
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                No articles matching query "{queryFilter}" or publisher "{selectedPublisher}".
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {queryFilter.trim() && (
                  <button
                    onClick={() => navigate(`/search?q=${encodeURIComponent(queryFilter.trim())}`)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    Search All News for "{queryFilter.trim()}"
                  </button>
                )}
                <button
                  onClick={() => {
                    setSelectedPublisher('all');
                    setQueryFilter('');
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
                <button
                  onClick={() => navigate('/explore')}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-200 transition-colors"
                >
                  View All Categories
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      <AISummaryModal
        article={activeSummaryArticle}
        isOpen={!!activeSummaryArticle}
        onClose={() => setActiveSummaryArticle(null)}
      />
    </div>
  );
};
