import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Compass,
  Sparkles,
  GitBranch,
  GraduationCap,
  Bell,
  User,
  Zap,
  Trophy,
  MessageSquare,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const standardNavItems = [
  { section: 'Overview' },
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, end: true },
  { name: 'Explore Hackathons', path: '/hackathons', icon: Trophy },
  { name: 'My Teams', path: '/dashboard/teams', icon: Users },
  { name: 'Discover Teams', path: '/dashboard/teams/discover', icon: Compass },
  { name: 'Match Recommendations', path: '/dashboard/matching', icon: Sparkles },

  { section: 'AI Studio' },
  { name: 'AI Capabilities', path: '/dashboard/ai/analyze', icon: Sparkles },

  { section: 'Ecosystem' },
  { name: 'GitHub Integration', path: '/dashboard/integrations/github', icon: GitBranch },
  { name: 'Mentor Network', path: '/dashboard/integrations/mentors', icon: GraduationCap },
  { name: 'Mentor Chat', path: '/dashboard/mentor/chat', icon: MessageSquare },

  { section: 'Account' },
  { name: 'Notifications', path: '/dashboard/notifications', icon: Bell },
  { name: 'Profile & Skills', path: '/dashboard/profile', icon: User },
];

const mentorNavItems = [
  { section: 'Mentor Portal' },
  { name: 'Mentor Dashboard', path: '/dashboard/mentor', icon: LayoutDashboard, end: true },
  { name: 'Mentorship Requests', path: '/dashboard/mentor/requests', icon: ClipboardList },
  { name: 'My Mentorships', path: '/dashboard/mentor/teams', icon: Users },
  { name: 'Mentor Chat', path: '/dashboard/mentor/chat', icon: MessageSquare },

  { section: 'Hackathons' },
  { name: 'Explore Hackathons', path: '/hackathons', icon: Trophy },

  { section: 'Account' },
  { name: 'Notifications', path: '/dashboard/notifications', icon: Bell },
  { name: 'Profile & Availability', path: '/dashboard/profile', icon: User },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const isMentor = user?.role === 'MENTOR';
  const navItems = isMentor ? mentorNavItems : standardNavItems;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#0b0f19] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* App Logo */}
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800/80">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <span className="text-lg font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            HackForge
          </span>
          <span className="ml-auto text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
            {isMentor ? 'Mentor' : 'Pro'}
          </span>
        </div>

        {/* Nav Links */}
        <div className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {navItems.map((item, idx) => {
            if (item.section) {
              return (
                <div
                  key={idx}
                  className="px-3 pt-4 pb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
                >
                  {item.section}
                </div>
              );
            }

            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-violet-600/15 text-violet-300 font-semibold border border-violet-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Footer info in sidebar */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="glass rounded-xl p-3 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-xs text-slate-400">
              <span className="text-slate-200 font-medium block">All Systems Normal</span>
              Platform Active & Synchronized
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
