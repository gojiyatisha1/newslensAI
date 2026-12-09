import React, { useState, useEffect } from 'react';
import { Bookmark, Trash2, Split, ExternalLink, ArrowRight, Clock, Newspaper } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export const SavedArticlesPage = () => {
  const [savedArticles, setSavedArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSaved = async () => {
    try {
      setLoading(true);
      const res = await api.get('/articles/saved');
      setSavedArticles(res.data?.savedArticles || []);
    } catch (err) {
      console.error('Failed to load saved articles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSaved();
  }, []);

  const handleRemove = async (articleId) => {
    try {
      await api.delete(`/articles/save/${encodeURIComponent(articleId)}`);
      setSavedArticles((prev) => prev.filter((item) => (item.articleId || item._id) !== articleId));
    } catch (err) {
      console.error('Failed to remove saved article:', err);
    }
  };

  const fallbackImage = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80';

  return (
    <div className="min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="border-b border-gray-200 dark:border-purple-900/30 pb-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider mb-1">
              <Bookmark className="w-4 h-4" />
              <span>Personal Intelligence Library</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
              Saved Articles ({savedArticles.length})
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              Articles bookmarked for in-depth comparative study and offline reference.
            </p>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-gray-200 dark:bg-purple-950/20 animate-pulse" />
            ))}
          </div>
        ) : savedArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedArticles.map((item) => {
              const art = item.articleData || item;
              const id = item.articleId || item._id || art.url;

              return (
                <div
                  key={id}
                  className="p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200/80 dark:border-purple-900/30 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">
                        {art.publisher?.name || art.publisher || 'Indian Media'}
                      </span>
                      <button
                        onClick={() => handleRemove(id)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove from saved"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <a
                      href={art.url || `/article/${encodeURIComponent(art.url || art.id || art.title)}`}
                      target={art.url ? '_blank' : '_self'}
                      rel="noopener noreferrer"
                      className="block font-bold text-sm sm:text-base text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 line-clamp-2 cursor-pointer"
                      title="Touch to open news in original resource"
                    >
                      {art.title}
                    </a>

                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                      {art.description || 'Saved for further comparative analysis.'}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        Saved on{' '}
                        {item.savedAt
                          ? new Date(item.savedAt).toLocaleDateString('en-IN')
                          : 'Recent'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-purple-900/20 flex items-center justify-between gap-2">
                    <a
                      href={art.url || `/article/${encodeURIComponent(art.url || art.id || art.title)}`}
                      target={art.url ? '_blank' : '_self'}
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Open Resource</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={() => navigate('/compare', { state: { article: art } })}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Split className="w-3.5 h-3.5" />
                      <span>Compare</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-20 text-center rounded-3xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 p-8 space-y-4">
            <Bookmark className="w-12 h-12 text-gray-400 mx-auto" />
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
              No saved articles yet
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Click the bookmark icon on any news card to keep key stories in your library for comparative review.
            </p>
            <Link
              to="/explore"
              className="inline-block px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-700 transition-colors shadow-md shadow-purple-600/30"
            >
              Browse Indian News
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};
