import React from 'react';

interface BadgeProps {
  label: string;
  variant?: 'teal' | 'indigo' | 'green' | 'yellow' | 'red' | 'rose' | 'gray';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ 
  label, 
  variant = 'gray', 
  className = '' 
}) => {
  const styles = {
    teal: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
    green: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    yellow: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
    red: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
    rose: 'bg-pink-500/10 text-pink-400 border border-pink-500/20',
    gray: 'bg-slate-700/30 text-slate-300 border border-slate-700/50',
  };

  return (
    <span 
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium tracking-wide transition-colors ${styles[variant]} ${className}`}
      aria-label={`Badge ${label}`}
    >
      {label}
    </span>
  );
};
