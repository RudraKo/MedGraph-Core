import React from 'react';
import { Pill, Activity, ChevronRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { DrugSearchResult } from '../../types/api';

interface DrugCardProps {
  drug: DrugSearchResult;
  onClick: (id: string) => void;
  className?: string;
}

export const DrugCard: React.FC<DrugCardProps> = ({
  drug,
  onClick,
  className = '',
}) => {
  // Format score as percentage
  const scorePercent = Math.round(drug.match_score * 100);

  return (
    <Card
      variant="default"
      onClick={() => onClick(drug.id)}
      className={`p-5 group hover:shadow-cyan-500/5 relative overflow-hidden flex flex-col justify-between h-full border-slate-800 ${className}`}
    >
      {/* Background glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 to-cyan-500/0 group-hover:from-cyan-500/5 group-hover:to-indigo-500/5 transition-all duration-300 pointer-events-none" />

      <div className="space-y-3 relative z-10">
        <div className="flex items-start justify-between">
          <div className="p-2 bg-cyan-950/40 text-cyan-400 border border-cyan-800/30 rounded-lg">
            <Pill className="w-5 h-5" />
          </div>
          {drug.match_score > 0 && (
            <div className="flex items-center space-x-1 text-xs text-slate-400" aria-label={`Match score ${scorePercent}%`}>
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>{scorePercent}% match</span>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <h4 className="text-lg font-bold font-heading text-slate-50 tracking-tight leading-snug group-hover:text-cyan-400 transition-colors">
            {drug.brand_name}
          </h4>
          <p className="text-sm text-slate-400 italic font-medium leading-normal">
            {drug.generic_name}
          </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between relative z-10">
        {drug.drug_class ? (
          <Badge label={drug.drug_class} variant="indigo" className="max-w-[180px] truncate" />
        ) : (
          <span className="text-xs text-slate-500 italic">No class specified</span>
        )}
        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
      </div>
    </Card>
  );
};
