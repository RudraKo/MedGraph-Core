import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  children,
  className = '',
}) => {
  return (
    <div className={`flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-800 gap-4 ${className}`}>
      <div className="space-y-1.5">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-50 font-heading">
          {title}
        </h1>
        {description && (
          <p className="text-sm md:text-base text-slate-400 font-medium leading-relaxed max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="flex items-center space-x-3 self-start md:self-center">
          {children}
        </div>
      )}
    </div>
  );
};
