import React from 'react';
import { Link } from 'react-router-dom';
import { Flame, Clock, Radio } from 'lucide-react';

export const BreakingTicker = ({ breakingNews = [] }) => {
  if (!breakingNews || breakingNews.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-red-600 via-purple-700 to-indigo-700 text-white shadow-md relative overflow-hidden z-20">
      <div className="max-w-7xl mx-auto flex items-stretch">
        
        {/* Left Badge */}
        <div className="px-4 py-2.5 bg-black/40 backdrop-blur-md font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shrink-0 z-10 border-r border-white/10">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
          </span>
          <Flame className="w-4 h-4 text-amber-300 animate-pulse" />
          <span className="hidden sm:inline">Breaking News</span>
          <span className="sm:hidden">Breaking</span>
        </div>

        {/* Scrolling Headlines */}
        <div className="overflow-hidden relative flex-1 flex items-center py-2">
          <div className="animate-ticker flex items-center gap-8 text-xs sm:text-sm font-medium whitespace-nowrap">
            {breakingNews.concat(breakingNews).map((item, idx) => (
              <Link
                key={`${item.title}-${idx}`}
                to={`/article/${encodeURIComponent(item.url || item.id || item.title)}`}
                state={{ article: item }}
                className="hover:underline flex items-center gap-2 text-white/95 hover:text-white"
              >
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20 uppercase">
                  {item.publisher?.name || item.publisher || 'Live'}
                </span>
                <span>{item.title}</span>
                <span className="text-white/40">•</span>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
