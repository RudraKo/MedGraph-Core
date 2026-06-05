import React from 'react';

interface SkeletonLoaderProps {
  variant?: 'card' | 'table-row' | 'text' | 'profile' | 'chart';
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  count = 1,
  className = '',
}) => {
  const elements = Array.from({ length: count });

  const renderSkeleton = (index: number) => {
    switch (variant) {
      case 'card':
        return (
          <div
            key={index}
            className="p-5 rounded-xl border border-slate-800 bg-slate-800/40 animate-pulse space-y-4"
          >
            <div className="h-5 bg-slate-700 rounded w-1/3" />
            <div className="h-6 bg-slate-600 rounded w-3/4" />
            <div className="h-4 bg-slate-700 rounded w-1/2" />
          </div>
        );
      case 'table-row':
        return (
          <div key={index} className="flex space-x-4 py-4 px-6 border-b border-slate-850 animate-pulse">
            <div className="h-4 bg-slate-700 rounded w-1/4" />
            <div className="h-4 bg-slate-700 rounded w-1/4" />
            <div className="h-4 bg-slate-700 rounded w-2/4" />
          </div>
        );
      case 'chart':
        return (
          <div
            key={index}
            className="h-80 w-full rounded-xl border border-slate-800 bg-slate-800/40 animate-pulse flex flex-col justify-end p-6 space-y-4"
          >
            <div className="flex items-end space-x-6 h-full">
              <div className="h-1/3 bg-slate-700 rounded w-full" />
              <div className="h-2/3 bg-slate-600 rounded w-full" />
              <div className="h-1/2 bg-slate-700 rounded w-full" />
              <div className="h-4/5 bg-slate-600 rounded w-full" />
              <div className="h-1/4 bg-slate-700 rounded w-full" />
              <div className="h-3/4 bg-slate-600 rounded w-full" />
            </div>
            <div className="h-4 bg-slate-700 rounded w-1/4 self-center" />
          </div>
        );
      case 'profile':
        return (
          <div key={index} className="space-y-6 animate-pulse">
            <div className="space-y-3">
              <div className="h-4 bg-slate-700 rounded w-24" />
              <div className="h-10 bg-slate-600 rounded w-1/3" />
              <div className="h-6 bg-slate-700 rounded w-1/4" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-24 bg-slate-800/60 rounded-xl border border-slate-800" />
              <div className="h-24 bg-slate-800/60 rounded-xl border border-slate-800" />
              <div className="h-24 bg-slate-800/60 rounded-xl border border-slate-800" />
            </div>
            <div className="h-12 bg-slate-850 rounded-lg w-full" />
            <div className="h-64 bg-slate-800/40 rounded-xl border border-slate-800" />
          </div>
        );
      case 'text':
      default:
        return (
          <div key={index} className="space-y-2 animate-pulse" aria-busy="true" aria-label="Loading text content">
            <div className="h-4 bg-slate-700 rounded w-full" />
            <div className="h-4 bg-slate-700 rounded w-5/6" />
            <div className="h-4 bg-slate-700 rounded w-3/4" />
          </div>
        );
    }
  };

  return (
    <div className={`space-y-4 ${className}`} aria-busy="true" aria-label="Loading content">
      {elements.map((_, idx) => renderSkeleton(idx))}
    </div>
  );
};
