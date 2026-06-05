import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Card } from './Card';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'An error occurred',
  message = 'We encountered an error loading this data. Please try again.',
  onRetry,
  className = '',
}) => {
  return (
    <Card 
      variant="default" 
      className={`p-8 flex flex-col items-center justify-center text-center border-rose-500/20 bg-rose-500/5 ${className}`}
      id="error-state-card"
    >
      <div className="p-3 bg-rose-500/10 rounded-full border border-rose-500/20 text-rose-400 mb-4 animate-pulse">
        <AlertCircle className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-semibold font-heading text-slate-100 mb-1" role="alert">
        {title}
      </h3>
      <p className="text-sm text-slate-400 max-w-md mb-6">
        {message}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-slate-700 text-sm font-semibold rounded-lg text-slate-200 transition-colors focus:ring-2 focus:ring-rose-500/50"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      )}
    </Card>
  );
};
