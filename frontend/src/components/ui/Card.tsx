import React from 'react';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'glass';
  onClick?: () => void;
  className?: string;
  id?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  onClick,
  className = '',
  id,
}) => {
  const baseStyle = 'rounded-xl border transition-all duration-300';
  
  const styles = {
    default: 'bg-slate-800/80 border-slate-700/50 hover:border-slate-600/60 shadow-lg shadow-black/10',
    elevated: 'bg-slate-850 border-slate-700 hover:border-cyan-500/30 shadow-xl shadow-cyan-500/2 hover:shadow-cyan-500/5',
    glass: 'glass-card',
  };

  const clickableStyle = onClick 
    ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0' 
    : '';

  return (
    <div
      id={id}
      onClick={onClick}
      className={`${baseStyle} ${styles[variant]} ${clickableStyle} ${className}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick 
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {children}
    </div>
  );
};
