import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Split, Clock, Flame, ArrowUpRight } from 'lucide-react';

export const TrendingSlider = ({ items = [] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!items || items.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [items]);

  if (!items || items.length === 0) return null;

  const current = items[currentIndex];

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  const fallbackImage = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1400&auto=format&fit=crop&q=80';

  return (
    <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-gray-800/80 group">
      
      {/* Background Image with Gradient Overlay */}
      <div className="relative h-[360px] sm:h-[440px] md:h-[500px] w-full overflow-hidden">
        <img
          src={current.imageUrl || fallbackImage}
          alt={current.title}
          className="w-full h-full object-cover transition-all duration-700 transform scale-100 group-hover:scale-102"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex items-center gap-2">
          <span className="px-3 py-1 text-xs font-black rounded-lg bg-red-600 text-white uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
            <Flame className="w-3.5 h-3.5" />
            Trending Story
          </span>
          <span className="px-3 py-1 text-xs font-bold rounded-lg bg-purple-900/80 backdrop-blur-md text-purple-200 border border-purple-500/30 uppercase tracking-wider">
            {current.category || 'Top Story'}
          </span>
        </div>

        {/* Content Info */}
        <div className="absolute bottom-6 left-6 right-6 sm:bottom-10 sm:left-10 sm:right-10 max-w-3xl">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-300 font-medium mb-3">
            <span className="px-2.5 py-1 rounded bg-white/20 backdrop-blur-md text-white font-bold uppercase tracking-wider">
              {current.publisher?.name || current.publisher || 'Indian Express'}
            </span>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {current.publishedAt
                  ? new Date(current.publishedAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Live'}
              </span>
            </div>
          </div>

          <Link
            to={`/article/${encodeURIComponent(current.url || current.id || current.title)}`}
            state={{ article: current }}
            className="block group/title"
          >
            <h2 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight group-hover/title:text-purple-300 transition-colors drop-shadow-md line-clamp-2">
              {current.title}
            </h2>
          </Link>

          <p className="mt-2 text-xs sm:text-sm text-gray-300 line-clamp-2 max-w-2xl hidden sm:block">
            {current.description || 'Deep comparative coverage across top Indian publications with AI viewpoint analysis.'}
          </p>

          {/* Action Buttons */}
          <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/article/${encodeURIComponent(current.url || current.id || current.title)}`}
              state={{ article: current }}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white text-gray-950 hover:bg-purple-100 transition-all flex items-center gap-1.5 shadow-lg"
            >
              <span>Read Full Story</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>

            <button
              onClick={() => navigate('/compare', { state: { article: current } })}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-600/40 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Split className="w-4 h-4" />
              <span>Compare Coverage</span>
            </button>
          </div>
        </div>

        {/* Carousel Prev/Next Buttons */}
        <button
          onClick={prevSlide}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-purple-600 transition-all opacity-80 sm:opacity-0 group-hover:opacity-100"
          aria-label="Previous story"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          onClick={nextSlide}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-purple-600 transition-all opacity-80 sm:opacity-0 group-hover:opacity-100"
          aria-label="Next story"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Dot Indicators */}
        <div className="absolute bottom-3 right-6 flex items-center gap-1.5">
          {items.slice(0, 7).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 rounded-full transition-all ${
                currentIndex === idx ? 'w-6 bg-purple-500' : 'w-1.5 bg-white/40'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>

      </div>

    </div>
  );
};
