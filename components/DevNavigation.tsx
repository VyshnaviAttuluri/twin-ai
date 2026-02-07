import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Globe, LayoutDashboard, ShieldCheck } from 'lucide-react';

export const DevNavigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navs = [
    { path: '/', label: 'Landing', icon: Globe },
    { path: '/app', label: 'App', icon: LayoutDashboard },
    { path: '/admin', label: 'Admin', icon: ShieldCheck },
  ];

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-[100] flex items-center bg-gray-900/90 backdrop-blur-md text-white p-1.5 rounded-full shadow-2xl border border-white/10 ring-1 ring-black/5">
      {navs.map((nav) => {
        // Simple logic to check active state, treating /app and /admin as section roots
        const isActive = nav.path === '/' 
          ? location.pathname === '/'
          : location.pathname.startsWith(nav.path);

        return (
          <button
            key={nav.path}
            onClick={() => navigate(nav.path)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              isActive 
                ? 'bg-white text-gray-900 shadow-md' 
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <nav.icon size={14} />
            <span>{nav.label}</span>
          </button>
        );
      })}
    </div>
  );
};