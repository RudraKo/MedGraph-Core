import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Menu } from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-900 flex">
      {/* Skip to Content for screenreaders */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-cyan-600 focus:text-slate-50 focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
      >
        Skip to Content
      </a>

      {/* Sidebar navigation */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main layout wrapper */}
      <div className="flex-1 flex flex-col lg:pl-[260px]">
        {/* Mobile top bar */}
        <header className="lg:hidden h-16 bg-slate-950 border-b border-slate-800 flex items-center px-4 justify-between sticky top-0 z-30">
          <div className="flex items-center space-x-3">
            <span className="text-base font-bold font-heading text-slate-50">Mediko Knowledge</span>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            aria-label="Open sidebar navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Page content panel */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-8 md:px-8 max-w-7xl w-full mx-auto space-y-8 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
};
