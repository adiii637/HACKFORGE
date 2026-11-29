import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Compass,
  Sparkles,
  CheckCircle2,
  Bell,
  ArrowRight,
  Plus,
  GitBranch,
  ShieldCheck,
  Award,
  Trophy,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'MENTOR') {
      navigate('/dashboard/mentor', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [teamsRes, notifRes, hRes] = await Promise.all([
          api.get('/api/teams/my').catch(() => ({ data: { teams: [] } })),
          api.get('/api/notifications').catch(() => ({ data: { notifications: [] } })),
          api.get('/api/hackathons').catch(() => ({ data: { hackathons: [] } })),
        ]);

        const teamList = teamsRes.data?.teams || [];
        setTeams(Array.isArray(teamList) ? teamList : []);

        const notifList = notifRes.data?.notifications || [];
        setNotifications(Array.isArray(notifList) ? notifList : []);

        const hList = hRes.data?.hackathons || hRes.data || [];
        setHackathons(Array.isArray(hList) ? hList.slice(0, 3) : []);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="Synchronizing telemetry across microservices..." size="lg" />;
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="glass rounded-3xl p-8 border border-slate-800 bg-gradient-to-r from-violet-900/20 via-slate-900/40 to-indigo-900/20 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Verified Developer
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Welcome to the Hub, {user?.name || 'Hacker'}!
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              Track your hackathon progress, collaborate in real-time workspaces, and leverage AI capabilities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              onClick={() => navigate('/hackathons')}
              variant="secondary"
              icon={Trophy}
              size="md"
            >
              Explore Hackathons
            </Button>
            <Button
              onClick={() => navigate('/dashboard/teams')}
              variant="primary"
              icon={Plus}
              size="md"
            >
              Manage Teams
            </Button>
            <Button
              onClick={() => navigate('/dashboard/ai/analyze')}
              variant="ghost"
              icon={Sparkles}
              size="md"
            >
              AI Studio
            </Button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{teams.length}</div>
            <div className="text-xs text-slate-400">Active Teams</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{unreadCount}</div>
            <div className="text-xs text-slate-400">Unread Alerts</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{hackathons.length}</div>
            <div className="text-xs text-slate-400">Discovered Events</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">AI Active</div>
            <div className="text-xs text-slate-400">Ready to Analyze</div>
          </div>
        </Card>
      </div>

      {/* Featured Hackathons Showcase */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-slate-100">Featured Hackathons</h2>
          </div>
          <Link
            to="/hackathons"
            className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1"
          >
            Explore all {hackathons.length > 0 ? `(${hackathons.length}+)` : ''} &rarr;
          </Link>
        </div>

        {hackathons.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No published hackathons found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {hackathons.slice(0, 3).map((h) => {
              const hId = h._id || h.id;
              return (
                <Card key={hId} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge color="purple" size="sm">
                        {h.status || 'UPCOMING'}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {h.organizer || 'Ecosystem'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-100 mb-1">{h.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                      {h.description || 'Global developer competition.'}
                    </p>

                    <div className="flex flex-wrap gap-1 mb-4">
                      {(h.themes || []).slice(0, 3).map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <Link to={`/hackathons/${hId}`}>
                    <Button variant="secondary" size="sm" className="w-full" icon={ArrowRight}>
                      View Challenges
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Your Teams Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-400" />
              Your Active Teams
            </h2>
            <Link
              to="/dashboard/teams"
              className="text-xs text-violet-400 hover:text-violet-300 font-semibold"
            >
              View all ({teams.length}) &rarr;
            </Link>
          </div>

          {teams.length === 0 ? (
            <Card className="text-center py-10">
              <p className="text-sm text-slate-400 mb-4">You have not joined or formed any teams yet.</p>
              <div className="flex items-center justify-center gap-3">
                <Button
                  onClick={() => navigate('/dashboard/teams/discover')}
                  variant="primary"
                  size="sm"
                  icon={Compass}
                >
                  Discover Teams
                </Button>
                <Button
                  onClick={() => navigate('/dashboard/teams')}
                  variant="secondary"
                  size="sm"
                  icon={Plus}
                >
                  Create Team
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((t) => {
                const teamId = t._id || t.id;
                return (
                  <Card key={teamId} hover className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-base font-bold text-slate-100 line-clamp-1">
                          {t.name}
                        </h3>
                        <Badge color="purple" size="sm">
                          {t.members?.length || 1} members
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                        {t.description || 'No description provided.'}
                      </p>
                    </div>

                    <Link to={`/dashboard/workspace/${teamId}`}>
                      <Button variant="outline" size="sm" className="w-full" icon={ArrowRight}>
                        Open Workspace
                      </Button>
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Notifications / Quick Links */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Bell className="w-5 h-5 text-sky-400" />
              Recent Alerts
            </h2>
            <Link
              to="/dashboard/notifications"
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              View all
            </Link>
          </div>

          <Card className="divide-y divide-slate-800/80 p-0 overflow-hidden">
            {notifications.slice(0, 4).length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No recent notifications
              </div>
            ) : (
              notifications.slice(0, 4).map((n, i) => (
                <div key={i} className="p-4 flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-violet-400 mt-1.5 shrink-0" />
                  <div className="text-xs">
                    <p className="text-slate-300 font-medium">{n.message || n.title}</p>
                    <span className="text-[10px] text-slate-500">
                      {n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : 'Just now'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
