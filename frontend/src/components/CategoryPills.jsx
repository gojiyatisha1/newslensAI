import React from 'react';
import { Layers } from 'lucide-react';

export const ALL_CATEGORIES = [
  'All',
  'Politics',
  'Business',
  'Technology',
  'Sports',
  'Entertainment',
  'Education',
  'Health',
  'Science',
  'World',
  'Finance',
  'Automobile',
  'Environment',
  'Crime',
  'Lifestyle',
  'Startups',
  'Government',
  'Agriculture',
];

export const CategoryPills = ({ selectedCategory = 'All', onSelectCategory }) => {
  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-3">
        <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          News Categories
        </h4>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {ALL_CATEGORIES.map((cat) => {
          const isSelected =
            selectedCategory.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/30'
                  : 'bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-200 dark:hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>
    </div>
  );
};
