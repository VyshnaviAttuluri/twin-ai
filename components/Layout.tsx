import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserRole } from '../types';
import { LayoutDashboard, Video, Settings, CreditCard, LogOut, ShieldCheck, User as UserIcon, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  user?: any;
}

export const MarketingLayout: React.FC<LayoutProps> = ({ children }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <nav className="fixed w-full z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-maroon-900 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">A</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-maroon-900">AI Twin</span>
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link to="/#features" className="text-gray-600 hover:text-maroon-900 font-medium transition">Features</Link>
              <Link to="/#pricing" className="text-gray-600 hover:text-maroon-900 font-medium transition">Pricing</Link>
              <Link to="/app" className="text-gray-600 hover:text-maroon-900 font-medium transition">Log In</Link>
              <Link to="/app" className="bg-maroon-900 text-white px-5 py-2.5 rounded-full font-medium hover:bg-maroon-800 transition shadow-lg shadow-maroon-900/20">
                Get Started
              </Link>
            </div>
            <div className="md:hidden flex items-center">
              <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600">
                {isOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden bg-white border-b border-gray-100 p-4 space-y-4">
            <Link to="/#features" className="block text-gray-600 font-medium">Features</Link>
            <Link to="/#pricing" className="block text-gray-600 font-medium">Pricing</Link>
            <Link to="/app" className="block bg-maroon-900 text-white text-center py-2 rounded-lg">Get Started</Link>
          </div>
        )}
      </nav>
      <main className="pt-16">
        {children}
      </main>
      <footer className="bg-gray-50 border-t border-gray-200 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-500">© 2024 AI Twin App. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export const AppLayout: React.FC<LayoutProps> = ({ children, user }) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/app' },
    { icon: Video, label: 'Create Twin', path: '/app/create' },
    { icon: CreditCard, label: 'Subscription', path: '/app/subscription' },
  ];

  if (user?.role === UserRole.ADMIN) {
    navItems.push({ icon: ShieldCheck, label: 'Admin', path: '/admin' });
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 fixed h-full hidden md:flex flex-col z-20">
        <div className="p-6 border-b border-gray-100">
          <Link to="/" className="flex items-center space-x-2">
             <div className="w-8 h-8 bg-maroon-900 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">A</span>
              </div>
            <span className="text-lg font-bold text-maroon-900">AI Twin App</span>
          </Link>
        </div>
        
        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors ${
                location.pathname === item.path 
                  ? 'bg-maroon-50 text-maroon-900 font-semibold' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="bg-gray-100 rounded-lg p-3 mb-4">
             <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Credits</p>
             <div className="flex justify-between items-end">
               <span className="text-xl font-bold text-maroon-900">{user?.credits || 0}</span>
               <span className="text-xs text-gray-500 mb-1">remaining</span>
             </div>
             <div className="w-full bg-gray-300 h-1.5 rounded-full mt-2 overflow-hidden">
               <div className="bg-maroon-900 h-full rounded-full" style={{ width: '45%' }}></div>
             </div>
          </div>
          <button onClick={() => navigate('/')} className="flex items-center space-x-3 text-gray-600 hover:text-red-600 transition px-2">
            <LogOut size={18} />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 className="text-lg font-semibold text-gray-800">
            {navItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
          </h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-maroon-100 flex items-center justify-center text-maroon-800 font-bold">
                {user?.name?.[0]}
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block">{user?.name}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
