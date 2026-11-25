import React, { useState, useEffect } from 'react';
import { useParams, Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Layers,
  Kanban,
  Flag,
  FolderOpen,
  MessageSquare,
  Users,
  Send,
  ArrowLeft,
} from 'lucide-react';
import api from '../../api/client';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ErrorState from '../../components/ui/ErrorState';
import Badge from '../../components/ui/Badge';

const WorkspaceLayout = () => {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [workspace, setWorkspace] = useState(null);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWorkspaceAndTeam = async () => {
      setLoading(true);
      try {
        const [wsRes, teamRes] = await Promise.all([
          api.get(`/api/workspaces/${teamId}`).catch(() => ({ data: { workspace: {} } })),
          api.get(`/api/teams/${teamId}`).catch(() => ({ data: { team: {} } })),
        ]);

        setWorkspace(wsRes.data?.workspace || {});
        setTeam(teamRes.data?.team || {});
      } catch (err) {
        console.error('Failed to load workspace:', err);
        setError(err.response?.data?.message || 'Failed to load workspace.');
      } finally {
        setLoading(false);
      }
    };

    fetchWorkspaceAndTeam();
  }, [teamId]);

  if (loading) {
    return <LoadingSpinner text="Mounting workspace sandbox..." size="lg" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Workspace Inaccessible"
        message={error}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const navLinks = [
    { name: 'Overview', path: `/dashboard/workspace/${teamId}`, end: true, icon: Layers },
    { name: 'Kanban Tasks', path: `/dashboard/workspace/${teamId}/tasks`, icon: Kanban },
    { name: 'Milestones', path: `/dashboard/workspace/${teamId}/milestones`, icon: Flag },
    { name: 'Resources', path: `/dashboard/workspace/${teamId}/resources`, icon: FolderOpen },
    { name: 'Team Chat', path: `/dashboard/workspace/${teamId}/chat`, icon: MessageSquare },
    { name: 'Members', path: `/dashboard/workspace/${teamId}/members`, icon: Users },
    { name: 'Submission Centre', path: `/dashboard/workspace/${teamId}/submission`, icon: Send },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Top Header */}
      <div className="glass rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard/teams')}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
                  {workspace?.projectName || team?.name || 'Team Workspace'}
                </h1>
                <Badge color="purple" size="sm">
                  {workspace?.projectStatus || 'ACTIVE'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                teamId: <span className="font-mono text-slate-300">{teamId}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Tab Sub-Navigation */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
          {navLinks.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.end}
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

      {/* Child Route Outlet with shared context */}
      <Outlet context={{ workspace, team, setWorkspace, setTeam }} />
    </div>
  );
};

export default WorkspaceLayout;
