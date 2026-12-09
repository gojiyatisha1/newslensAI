import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Newspaper, Sparkles, TrendingUp, Flame, Globe, Compass, RefreshCw, Search } from 'lucide-react';
import api from '../services/api';
import { BreakingTicker } from '../components/BreakingTicker';
import { TrendingSlider } from '../components/TrendingSlider';
import { PublisherFilter } from '../components/PublisherFilter';
import { CategoryPills } from '../components/CategoryPills';
import { NewsCard } from '../components/NewsCard';
import { AISummaryModal } from '../components/AISummaryModal';

const HomeSearchBar = ({ onSearch }) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
      <div className="relative flex-1">
        <input
          type="text"
          placeholder="Search Indian headlines, politics, economy, cricket, ISRO, publishers..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
        />
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      </div>
      <button
        type="submit"
        className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm shadow-purple-600/30 transition-colors cursor-pointer shrink-0"
      >
        Search
      </button>
    </form>
  );
};

export const HomePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [breakingNews, setBreakingNews] = useState([]);
  const [trendingNews, setTrendingNews] = useState([]);
  const [latestNews, setLatestNews] = useState([]);
  const [topIndianNews, setTopIndianNews] = useState([]);
  const [worldNews, setWorldNews] = useState([]);
  
  const [selectedPublisher, setSelectedPublisher] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categoryArticles, setCategoryArticles] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [activeSummaryArticle, setActiveSummaryArticle] = useState(null);

  const handleHomeSearchSubmit = (q) => {
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search', {
      state: { searchTs: Date.now() },
    });
  };

  const fetchHomeData = async () => {
    try {
      setRefreshing(true);
      const [breakingRes, trendingRes, latestRes] = await Promise.all([
        api.get('/news/breaking').catch(() => ({ data: { articles: [] } })),
        api.get('/news/trending').catch(() => ({ data: { articles: [] } })),
        api.get('/news/latest').catch(() => ({ data: { articles: [] } })),
      ]);

      setBreakingNews(breakingRes.data?.articles || []);
      setTrendingNews(trendingRes.data?.articles || []);
      
      const allLatest = latestRes.data?.articles || [];
      setLatestNews(allLatest);
      
      // Separate Top Indian and World
      const indian = allLatest.filter(
        (a) => !a.category || a.category.toLowerCase() !== 'world'
      );
      const world = allLatest.filter(
        (a) => a.category && a.category.toLowerCase() === 'world'
      );
      setTopIndianNews(indian.slice(0, 6));
      setWorldNews(world.slice(0, 4));
    } catch (err) {
      console.error('Error fetching homepage news:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  // Fetch category-specific articles when a user selects a beat
  useEffect(() => {
    if (selectedCategory && selectedCategory.toLowerCase() !== 'all') {
      setCategoryLoading(true);
      api
        .get(`/news/category/${selectedCategory.toLowerCase()}`)
        .then((res) => {
          setCategoryArticles(res.data?.articles || []);
        })
        .catch((err) => {
          console.error('Error loading home category news:', err);
          setCategoryArticles([]);
        })
        .finally(() => {
          setCategoryLoading(false);
        });
    } else {
      setCategoryArticles([]);
    }
  }, [selectedCategory]);

  // Determine active articles list based on category filter
  const activeList = selectedCategory.toLowerCase() !== 'all' ? categoryArticles : latestNews;

  // Filter by selected publisher
  const filteredLatestNews = activeList.filter((article) => {
    const pubName = (article.publisher?.name || article.publisher || '').toLowerCase();
    return selectedPublisher === 'all' || pubName.includes(selectedPublisher.toLowerCase());
  });

  return (
    <div className="min-h-screen pb-16">
      
      {/* Breaking News Ticker */}
      <BreakingTicker breakingNews={breakingNews} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-10">
        
        {/* Hero Section: Trending News Carousel */}
        <section>
          {loading ? (
            <div className="h-[360px] sm:h-[480px] rounded-3xl bg-gray-200 dark:bg-purple-950/20 animate-pulse flex items-center justify-center">
              <RefreshCw className="w-8 h-8 text-purple-600 animate-spin" />
            </div>
          ) : (
            <TrendingSlider items={trendingNews.length > 0 ? trendingNews : latestNews.slice(0, 5)} />
          )}
        </section>

        {/* Global Search & Filter Bar: Search, Indian Publishers & Categories */}
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm space-y-4">
          <HomeSearchBar onSearch={handleHomeSearchSubmit} />

          <PublisherFilter
            selectedPublisher={selectedPublisher}
            onSelectPublisher={(pub) => setSelectedPublisher(pub)}
          />
          <div className="border-t border-gray-100 dark:border-purple-900/20 pt-3">
            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                if (cat.toLowerCase() === 'all') {
                  setSelectedCategory('All');
                } else {
                  navigate(`/category/${cat.toLowerCase()}`);
                }
              }}
            />
          </div>
        </section>

        {/* Section: Latest Indian News */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-7 rounded-full bg-purple-600" />
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                  {selectedCategory === 'All' ? 'Latest English Coverage' : `${selectedCategory} Coverage`}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedPublisher !== 'all' ? `Filtered by ${selectedPublisher}` : 'Aggregated from top Indian publishers'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedCategory !== 'All' && (
                <Link
                  to={`/category/${selectedCategory.toLowerCase()}`}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 flex items-center gap-1 transition-colors"
                >
                  <span>Full {selectedCategory} Beat</span>
                  <Compass className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                onClick={fetchHomeData}
                disabled={refreshing}
                className="p-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 border border-gray-200 dark:border-purple-900/30 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-purple-600' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {loading || categoryLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 rounded-2xl bg-gray-200 dark:bg-purple-950/20 animate-pulse" />
              ))}
            </div>
          ) : filteredLatestNews.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredLatestNews.slice(0, visibleCount).map((article, idx) => (
                  <NewsCard
                    key={article.id || article.url || idx}
                    article={article}
                    onOpenSummary={(art) => setActiveSummaryArticle(art)}
                  />
                ))}
              </div>
              {filteredLatestNews.length > visibleCount && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#13111c] border border-purple-200 dark:border-purple-900/40 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer shadow-sm"
                  >
                    Show More Articles ({filteredLatestNews.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 p-8 space-y-3">
              <Newspaper className="w-12 h-12 text-gray-400 mx-auto" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No {selectedCategory !== 'All' ? selectedCategory : ''} articles found for selected filters
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Try selecting "All Publishers" or reset filters to view full coverage.
              </p>
              <button
                onClick={() => {
                  setSelectedPublisher('all');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-700 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          )}
        </section>

        {/* Section: Top Indian News Highlight */}
        {topIndianNews.length > 0 && selectedPublisher === 'all' && selectedCategory === 'All' && (
          <section className="space-y-6 pt-6">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-7 rounded-full bg-indigo-600" />
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                  <span>Top Indian Perspectives</span>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold uppercase">
                    National
                  </span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Leading front-page stories from Times of India, The Hindu, Indian Express & NDTV
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topIndianNews.slice(0, 3).map((article, idx) => (
                <NewsCard
                  key={`top-in-${article.id || article.url || idx}`}
                  article={article}
                  onOpenSummary={(art) => setActiveSummaryArticle(art)}
                />
              ))}
            </div>
          </section>
        )}

      </main>

      {/* AI Summary Modal */}
      <AISummaryModal
        article={activeSummaryArticle}
        isOpen={!!activeSummaryArticle}
        onClose={() => setActiveSummaryArticle(null)}
      />
    </div>
  );
};
