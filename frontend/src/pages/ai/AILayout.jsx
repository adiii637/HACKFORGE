import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Sparkles, FileSearch, Calendar, Cpu, FileText } from 'lucide-react';

const aiTabs = [
  { name: 'Problem Analyzer', path: '/dashboard/ai/analyze', icon: FileSearch },
  { name: 'AI Project Planner', path: '/dashboard/ai/plan', icon: Calendar },
  { name: 'System Architecture', path: '/dashboard/ai/architecture', icon: Cpu },
  { name: 'Document & Pitch Deck', path: '/dashboard/ai/documents', icon: FileText },
];

const AILayout = () => {
  return (
    <div className="space-y-6">
      {/* Top AI Studio Header */}
      <div className="glass rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-violet-950/20 via-slate-900 to-indigo-950/20">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
              AI Orchestration Studio
            </h1>
            <p className="text-xs text-slate-400">
              Powered by ai-orchestration-service (:5007) and Gemini Intelligence
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
          {aiTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.name}</span>
              </NavLink>
            );
          })}
        </div>
      </div>

      <Outlet />
    </div>
  );
};

export default AILayout;
