import React from 'react';
import { NavLink } from 'react-router-dom';
import { Search, ShieldAlert, BarChart3, HeartPulse, X, FileText, Calendar } from 'lucide-react';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  setMobileOpen,
}) => {
  const navItems = [
    { to: '/search', label: 'Drug Search', icon: Search },
    { to: '/interactions', label: 'Interaction Engine', icon: ShieldAlert },
    { to: '/schedule', label: 'Schedule Generator', icon: Calendar },
    { to: '/fda', label: 'FDA Intelligence', icon: ShieldAlert },
    { to: '/analytics', label: 'Analytics Dashboard', icon: BarChart3 },
    { to: '/prescriptions', label: 'Upload Prescription', icon: FileText },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 border-r border-slate-800 text-slate-300">
      {/* Brand logo header */}
      <div className="flex items-center space-x-3 px-6 py-6 border-b border-slate-900 bg-slate-950">
        <div className="p-2 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-xl">
          <HeartPulse className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold font-heading text-slate-50 tracking-tight leading-none">
            Mediko
          </h1>
          <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-semibold font-sans">
            Knowledge Graph
          </span>
        </div>
      </div>

      {/* Nav list */}
      <nav className="flex-1 px-4 py-6 space-y-1.5" role="navigation" aria-label="Main Navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all group relative ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-500 rounded-l-none'
                  : 'hover:bg-slate-900/60 hover:text-slate-100 border-l-2 border-transparent'
              }`
            }
          >
            <item.icon className="w-5 h-5 transition-colors group-hover:text-cyan-400" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-slate-900 bg-slate-950 text-slate-500 text-xs text-center">
        <p className="font-semibold text-slate-400">Mediko Knowledge v1.0.0</p>
        <p className="mt-1 text-[10px]">Stateless Drug Intelligence Platform</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[260px] z-30" role="complementary">
        {sidebarContent}
      </aside>

      {/* Mobile side drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          {/* Backdrop overlay */}
          <div 
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          
          <aside className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-950 border-r border-slate-800 animate-slide-in">
            {/* Close button inside sidebar */}
            <div className="absolute top-4 right-4 z-50">
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 rounded-lg"
                aria-label="Close sidebar navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
