import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  Sun,
  Moon,
  Search,
  Bookmark,
  Radio,
  Split,
  Bot,
  User,
  Menu,
  X,
  Compass,
  ChevronDown,
  Layers,
  LogOut,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIES = [
  'Politics', 'Business', 'Technology', 'Sports', 'Entertainment',
  'Education', 'Health', 'Science', 'World', 'Finance',
  'Automobile', 'Environment', 'Crime', 'Lifestyle', 'Startups',
  'Government', 'Agriculture'
];

const NavbarSearchStrip = ({ onNavigateSearch }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .get('/news/suggestions', { params: { q: clean }, signal: controller.signal })
        .then((res) => setSuggestions(res.data?.suggestions || []))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onNavigateSearch(query.trim());
  };

  return (
    <div className="border-t border-gray-200/80 dark:border-purple-900/30 bg-white/95 dark:bg-[#13111c]/95 px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-3xl mx-auto relative">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search Indian headlines, politics, economy, cricket, ISRO, publishers..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                  inputRef.current?.focus();
                }}
                aria-label="Clear input"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm shadow-purple-600/30 cursor-pointer shrink-0"
          >
            Search
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className="mt-2 rounded-xl bg-white dark:bg-[#1a1626] border border-gray-200 dark:border-purple-900/40 shadow-xl overflow-hidden divide-y divide-gray-100 dark:divide-purple-900/20">
            {suggestions.map((item, idx) => (
              <button
                key={`${item.type}-${idx}`}
                type="button"
                onClick={() => onNavigateSearch(item.query)}
                className="w-full px-3.5 py-2 text-left text-xs hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center justify-between gap-2 cursor-pointer"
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
    </div>
  );
};

export const Navbar = () => {
  const { theme, toggleTheme, isDark } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const categoriesRef = useRef(null);
  const searchRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (categoriesRef.current && !categoriesRef.current.contains(event.target)) {
        setCategoriesOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCategoriesOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close menus on route change
  useEffect(() => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const navigateToSearch = (q) => {
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search', {
      state: { searchTs: Date.now() },
    });
  };

  const handleMobileSearchSubmit = (e) => {
    e.preventDefault();
    navigateToSearch(mobileSearchQuery.trim());
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 glass-nav transition-colors duration-200" ref={searchRef}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-purple-600/30 group-hover:scale-105 transition-transform">
              <Split className="w-6 h-6 rotate-45 transform group-hover:rotate-90 transition-transform duration-300" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl sm:text-2xl tracking-tight bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 dark:from-purple-400 dark:via-purple-300 dark:to-indigo-300 bg-clip-text text-transparent">
                  NewsLens
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-purple-600 text-white uppercase tracking-wider">
                  AI
                </span>
              </div>
              <p className="text-[10px] tracking-widest uppercase font-semibold text-gray-500 dark:text-gray-400 hidden sm:block -mt-1">
                Analyze • Compare • Understand
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                isActive('/')
                  ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              Home
            </Link>

            <Link
              to="/explore"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/explore')
                  ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              <Compass className="w-4 h-4" />
              Explore
            </Link>

            {/* Categories Mega Dropdown */}
            <div className="relative" ref={categoriesRef}>
              <button
                type="button"
                onClick={() => setCategoriesOpen(!categoriesOpen)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  categoriesOpen || location.pathname.startsWith('/category/')
                    ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                    : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
                }`}
                aria-expanded={categoriesOpen}
              >
                <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Categories</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${categoriesOpen ? 'rotate-180' : ''}`} />
              </button>

              {categoriesOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[440px] p-4 bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/40 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-gray-100 dark:border-purple-900/30">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                        17 News Beats • India
                      </span>
                    </div>
                    <Link
                      to="/explore"
                      onClick={() => setCategoriesOpen(false)}
                      className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      Explore All Beats →
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
                    {CATEGORIES.map((cat) => {
                      const isCurrent = location.pathname.toLowerCase() === `/category/${cat.toLowerCase()}`;
                      return (
                        <Link
                          key={cat}
                          to={`/category/${cat.toLowerCase()}`}
                          onClick={() => setCategoriesOpen(false)}
                          className={`px-2.5 py-2 text-xs font-medium rounded-xl transition-all flex items-center justify-between ${
                            isCurrent
                              ? 'bg-purple-600 text-white font-bold shadow-sm shadow-purple-600/30'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-950/60 hover:text-purple-600 dark:hover:text-purple-300'
                          }`}
                        >
                          <span className="truncate">{cat}</span>
                          {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 ml-1" />}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/live"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/live')
                  ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30'
                  : 'text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              Live News
            </Link>

            <Link
              to="/compare"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/compare')
                  ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              <Split className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Compare
            </Link>

            <Link
              to="/ai-assistant"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/ai-assistant')
                  ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              <Bot className="w-4 h-4 text-purple-500" />
              AI Assistant
            </Link>

            <Link
              to="/saved"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/saved')
                  ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-white/5'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              Saved
            </Link>
          </div>

          {/* Right Action Icons: Search, Theme Toggle, User Profile */}
          <div className="flex items-center gap-2">
            {/* Search Toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search News"
              title="Search Indian News"
              className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                isActive('/search') || searchOpen
                  ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'
              }`}
            >
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-2.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-purple-700" />}
            </button>

            {/* User Profile or Login CTA */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1.5 pl-2 pr-3 rounded-full bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/40 hover:scale-102 transition-transform"
                >
                  <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center">
                    {user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 max-w-[80px] truncate hidden sm:inline">
                    {user?.fullName?.split(' ')[0] || 'Profile'}
                  </span>
                </Link>
              </div>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-600/20 transition-all flex items-center gap-1.5"
              >
                <User className="w-4 h-4" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Mobile Hamburger Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Expandable Full-Width Search Strip */}
      {searchOpen && <NavbarSearchStrip onNavigateSearch={navigateToSearch} />}

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden px-4 pt-3 pb-6 bg-white dark:bg-[#0f0e17] border-b border-gray-200 dark:border-purple-900/30 space-y-3">
          <form onSubmit={handleMobileSearchSubmit} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search news, topics, publishers..."
                value={mobileSearchQuery}
                onChange={(e) => setMobileSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium pt-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-200"
            >
              Home
            </Link>
            <Link
              to="/explore"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-200"
            >
              Explore News
            </Link>
            <Link
              to="/live"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-bold flex items-center gap-1.5"
            >
              <Radio className="w-4 h-4" />
              Live News
            </Link>
            <Link
              to="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 font-bold flex items-center gap-1.5"
            >
              <Split className="w-4 h-4" />
              Compare News
            </Link>
            <Link
              to="/ai-assistant"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-200 flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4 text-purple-500" />
              AI Assistant
            </Link>
            <Link
              to="/saved"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-200 flex items-center gap-1.5"
            >
              <Bookmark className="w-4 h-4" />
              Saved Articles
            </Link>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-purple-900/20">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>All 17 News Beats</span>
              </p>
              <Link
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold text-purple-600 dark:text-purple-400"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {CATEGORIES.map((cat) => {
                const isCurrent = location.pathname.toLowerCase() === `/category/${cat.toLowerCase()}`;
                return (
                  <Link
                    key={cat}
                    to={`/category/${cat.toLowerCase()}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg text-center transition-colors truncate ${
                      isCurrent
                        ? 'bg-purple-600 text-white font-bold'
                        : 'bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                    }`}
                  >
                    {cat}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
