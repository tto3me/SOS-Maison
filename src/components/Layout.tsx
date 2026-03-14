import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { Hammer, User, LogOut, LayoutDashboard, MapPin } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import NotificationBell from './NotificationBell';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  if (profile?.role === 'client') {
    navItems.splice(1, 0, { name: 'Order Service', path: '/order', icon: Hammer });
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <nav className="bg-white border-b border-stone-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/dashboard" className="flex items-center gap-2 text-emerald-600 font-bold text-xl">
                <Hammer className="w-8 h-8" />
                <span>FixIt France</span>
              </Link>
            </div>
            <div className="hidden sm:flex items-center space-x-8">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 text-sm font-medium transition-colors",
                    location.pathname === item.path ? "text-emerald-600" : "text-stone-500 hover:text-stone-900"
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              ))}
              <NotificationBell />
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
            <div className="sm:hidden flex items-center">
              {/* Mobile menu could go here */}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-stone-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-stone-400">
            <Hammer className="w-5 h-5" />
            <span className="text-sm font-medium">© 2026 FixIt France. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4 text-stone-400 text-sm">
            <Link to="#" className="hover:text-stone-600">Terms</Link>
            <Link to="#" className="hover:text-stone-600">Privacy</Link>
            <Link to="#" className="hover:text-stone-600">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
