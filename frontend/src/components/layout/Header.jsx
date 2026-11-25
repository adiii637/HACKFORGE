import React, { useState, useEffect } from 'react';
import { Menu, Bell, LogOut, User as UserIcon, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import api from '../../api/client';

const Header = ({ onOpenSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await api.get('/api/notifications');
        if (res.data?.success && Array.isArray(res.data.notifications)) {
          const unread = res.data.notifications.filter((n) => !n.isRead).length;
          setUnreadCount(unread);
        }
      } catch {
        // Silently fail if unread fails
      }
    };
    fetchUnread();
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0b0f19]/80 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
      {/* Left side: hamburger for mobile */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400">
          <Search className="w-3.5 h-3.5 text-slate-500" />
          <span>Quick search or jump to team...</span>
        </div>
      </div>

      {/* Right side: notifications & profile */}
      <div className="flex items-center gap-4">
        {/* Notifications Icon */}
        <Link
          to="/dashboard/notifications"
          className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-500 ring-4 ring-[#0b0f19]" />
          )}
        </Link>

        {/* User Profile dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 p-1 rounded-full hover:ring-2 hover:ring-slate-700 transition-all"
          >
            <Avatar name={user?.name || user?.email || 'User'} size="sm" />
            <div className="hidden md:block text-left text-xs">
              <span className="block font-medium text-slate-200">
                {user?.name || 'Hacker'}
              </span>
              <span className="text-slate-500 capitalize">{user?.role || 'Developer'}</span>
            </div>
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-48 glass-card bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-30">
                <div className="px-4 py-2 border-b border-slate-800">
                  <p className="text-xs text-slate-400">Signed in as</p>
                  <p className="text-xs font-semibold text-slate-200 truncate">
                    {user?.email}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/dashboard/profile');
                  }}
                  className="w-full px-4 py-2 text-left text-xs text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  Your Profile
                </button>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full px-4 py-2 text-left text-xs text-rose-400 hover:bg-slate-800 hover:text-rose-300 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
