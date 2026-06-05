import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card } from './Card';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <Card 
      variant="glass" 
      className={`p-10 flex flex-col items-center justify-center text-center border-slate-800 bg-slate-900/40 ${className}`}
    >
      {Icon && (
        <div className="p-4 bg-slate-800/80 rounded-full border border-slate-700/50 text-slate-400 mb-5">
          <Icon className="w-8 h-8" />
        </div>
      )}
      <h3 className="text-lg font-semibold font-heading text-slate-200 mb-2">
        {title}
      </h3>
      <p className="text-sm text-slate-400 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-1">{action}</div>}
    </Card>
  );
};
