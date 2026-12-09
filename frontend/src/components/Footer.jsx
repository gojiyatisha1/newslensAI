import React from 'react';
import { Link } from 'react-router-dom';
import { Split, ShieldCheck, Heart, Sparkles, ExternalLink } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white dark:bg-[#0b0a12] border-t border-gray-200 dark:border-purple-900/30 text-gray-600 dark:text-gray-400 text-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1: Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-700 to-indigo-500 flex items-center justify-center text-white">
                <Split className="w-4 h-4 rotate-45" />
              </div>
              <span className="font-extrabold text-lg text-gray-900 dark:text-white">
                NewsLens <span className="text-purple-600">AI</span>
              </span>
            </Link>
            <p className="text-xs text-gray-500 leading-relaxed">
              AI-Powered Indian News Intelligence Platform. Analyze publisher perspectives, compare coverage differences, and understand stories with transparent AI.
            </p>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tagline: Analyze. Compare. Understand.</span>
            </div>
          </div>

          {/* Col 2: Top Indian Publishers */}
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] mb-3">
              Monitored Indian Publishers
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>Times of India (TOI)</li>
              <li>The Hindu (TH)</li>
              <li>The Indian Express (IE)</li>
              <li>NDTV 24x7 & Profit</li>
              <li>India Today Group</li>
              <li>Hindustan Times</li>
              <li>The Economic Times</li>
              <li>Business Standard & Mint</li>
            </ul>
          </div>

          {/* Col 3: Core Capabilities */}
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] mb-3">
              Platform Features
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link to="/compare" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                  Multi-Publisher Comparison Engine
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                  AI News Assistant & Chatbot
                </Link>
              </li>
              <li>
                <Link to="/live" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                  Real-Time Live News Stream
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                  17 Category Intelligence Filters
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                  Screen Time & Reading Streak Tracker
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Ethics & Compliance */}
          <div className="space-y-3">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] mb-1">
              Publisher Integrity
            </h4>
            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/20 border border-purple-200/50 dark:border-purple-900/30 text-[11px] leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-purple-700 dark:text-purple-300 mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Ethical Aggregation</span>
              </div>
              NewsLens AI displays official headlines and excerpts with full publisher attribution and direct links. Never generates synthetic publisher claims.
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-6 border-t border-gray-100 dark:border-purple-900/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-gray-500 text-[11px]">
          <p>© {new Date().getFullYear()} NewsLens AI. All rights reserved. Made for Indian News Intelligence.</p>
          <p className="flex items-center gap-1">
            Built with React, Vite, Tailwind, Express & Python AI
          </p>
        </div>
      </div>
    </footer>
  );
};
