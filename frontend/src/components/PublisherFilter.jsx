import React from 'react';
import { Newspaper, Check } from 'lucide-react';

export const PUBLISHERS = [
  { id: 'all', name: 'All Publishers', badge: 'ALL', color: 'from-purple-600 to-indigo-600' },
  { id: 'Times of India', name: 'Times of India', badge: 'TOI', color: 'from-red-600 to-red-800' },
  { id: 'The Hindu', name: 'The Hindu', badge: 'TH', color: 'from-blue-700 to-blue-900' },
  { id: 'The Indian Express', name: 'The Indian Express', badge: 'IE', color: 'from-rose-600 to-rose-800' },
  { id: 'NDTV', name: 'NDTV', badge: 'NDTV', color: 'from-red-500 to-orange-600' },
  { id: 'India Today', name: 'India Today', badge: 'IT', color: 'from-yellow-600 to-amber-700' },
  { id: 'Hindustan Times', name: 'Hindustan Times', badge: 'HT', color: 'from-cyan-700 to-blue-800' },
  { id: 'Economic Times', name: 'Economic Times', badge: 'ET', color: 'from-amber-600 to-yellow-800' },
  { id: 'Business Standard', name: 'Business Standard', badge: 'BS', color: 'from-orange-700 to-red-700' },
  { id: 'Moneycontrol', name: 'Moneycontrol', badge: 'MC', color: 'from-emerald-700 to-teal-800' },
  { id: 'Mint', name: 'Mint', badge: 'MINT', color: 'from-orange-600 to-amber-700' },
];

export const PublisherFilter = ({ selectedPublisher = 'all', onSelectPublisher }) => {
  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-3">
        <Newspaper className="w-4 h-4 text-purple-600 dark:text-purple-400" />
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Filter by Indian Publisher
        </h4>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar">
        {PUBLISHERS.map((pub) => {
          const isSelected = selectedPublisher === pub.id;
          return (
            <button
              key={pub.id}
              onClick={() => onSelectPublisher(pub.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 flex items-center gap-2 cursor-pointer border ${
                isSelected
                  ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                  : 'bg-white dark:bg-[#13111c] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-purple-900/30 hover:border-purple-400 dark:hover:border-purple-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isSelected ? 'bg-white' : 'bg-purple-500'
                }`}
              />
              <span>{pub.name}</span>
              {isSelected && <Check className="w-3.5 h-3.5 text-white ml-0.5" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
