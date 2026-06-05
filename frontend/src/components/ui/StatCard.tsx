import React from 'react';
import { Card } from './Card';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  description,
  className = '',
}) => {
  return (
    <Card variant="glass" className={`p-5 flex flex-col justify-between ${className}`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <span className="text-sm font-medium text-slate-400 uppercase tracking-wider">{title}</span>
          <div className="text-2xl md:text-3xl font-bold font-heading text-slate-50 tracking-tight">
            {value}
          </div>
        </div>
        {Icon && (
          <div className="p-2.5 bg-slate-800/80 rounded-lg border border-slate-700/50 text-cyan-400">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(trend || description) && (
        <div className="mt-4 flex items-center space-x-1.5 text-xs text-slate-400">
          {trend === 'up' && <span className="text-emerald-400 font-medium">↑ Increase</span>}
          {trend === 'down' && <span className="text-rose-400 font-medium">↓ Decrease</span>}
          {description && <span>{description}</span>}
        </div>
      )}
    </Card>
  );
};
