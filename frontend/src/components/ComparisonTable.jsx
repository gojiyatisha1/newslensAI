import React from 'react';
import { ExternalLink, Split, ShieldCheck, Check } from 'lucide-react';

export const ComparisonTable = ({ comparisonRows = [] }) => {
  if (!comparisonRows || comparisonRows.length === 0) {
    return (
      <div className="p-8 text-center bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-purple-900/20 text-gray-500 text-sm">
        No comparative publisher records currently compiled for this story.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-purple-900/30 bg-white dark:bg-[#13111c] shadow-md">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="bg-purple-50/70 dark:bg-purple-950/40 border-b border-gray-200 dark:border-purple-900/30 text-purple-900 dark:text-purple-300">
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Publisher</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Headline Framing</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Primary Focus</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Key Fact Highlighted</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Reporting Tone</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Accuracy & Consensus</th>
            <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] text-right">Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-purple-900/20 text-gray-700 dark:text-gray-300">
          {comparisonRows.map((row, idx) => (
            <tr
              key={idx}
              className="hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors"
            >
              {/* Publisher */}
              <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-600" />
                  <span>{row.publisher}</span>
                </div>
              </td>

              {/* Headline Framing */}
              <td className="py-3.5 px-4 max-w-xs font-semibold text-gray-900 dark:text-gray-100 leading-snug">
                {row.headline}
              </td>

              {/* Primary Focus */}
              <td className="py-3.5 px-4 max-w-xs text-xs text-gray-600 dark:text-gray-400">
                {row.angle || row.focus || 'General coverage'}
              </td>

              {/* Key Fact */}
              <td className="py-3.5 px-4 max-w-xs text-xs font-medium text-gray-800 dark:text-gray-200">
                {row.keyFact || 'Standard press release details'}
              </td>

              {/* Tone */}
              <td className="py-3.5 px-4 whitespace-nowrap">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/30">
                  {row.tone || 'Neutral / Factual'}
                </span>
              </td>

              {/* Accuracy & Consensus */}
              <td className="py-3.5 px-4 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    <span>{row.accuracyRate || 95}% Match</span>
                  </span>
                </div>
              </td>

              {/* Link */}
              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                {row.url ? (
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    <span>Read</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-gray-400 text-xs">Direct Feed</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
