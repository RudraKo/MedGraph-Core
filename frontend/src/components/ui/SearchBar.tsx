import React, { useRef, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  loading?: boolean;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search drugs... (e.g. Aspirin)',
  loading = false,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit();
  };

  return (
    <form 
      onSubmit={handleFormSubmit}
      className={`relative w-full ${className}`}
      role="search"
      aria-label="Drug query form"
    >
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-12 pr-24 py-3.5 bg-slate-800/80 border border-slate-700/60 rounded-xl text-slate-50 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-base shadow-inner shadow-black/20"
          aria-label="Search drug catalog"
        />
        <div className="absolute left-4 text-slate-400 pointer-events-none">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
          ) : (
            <Search className="w-5 h-5" />
          )}
        </div>
        <div className="absolute right-4 flex items-center space-x-2 pointer-events-none">
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-[10px] font-medium text-slate-400">
            ⌘K
          </kbd>
          {onSubmit && (
            <button
              type="submit"
              onClick={onSubmit}
              className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-slate-50 text-xs font-semibold rounded-lg pointer-events-auto transition-colors"
            >
              Search
            </button>
          )}
        </div>
      </div>
    </form>
  );
};
