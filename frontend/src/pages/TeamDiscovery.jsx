import React, { useState, useEffect } from 'react';
import { Users, Search, Sparkles, Send, CheckCircle2, Filter, Crown } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import toast from 'react-hot-toast';

const TeamDiscovery = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'RECOMMENDED'
  const [searchQuery, setSearchQuery] = useState('');
  const [requestingId, setRequestingId] = useState(null);
  const [pendingTeamIds, setPendingTeamIds] = useState(new Set());

  // Load user's existing pending join requests
  const fetchMyPendingRequests = async () => {
    try {
      const res = await api.get('/api/teams/join-requests/me');
      const reqList = res.data?.joinRequests || [];
      const pendingIds = new Set(
        reqList
          .filter((r) => r.status === 'PENDING')
          .map((r) => r.teamId?._id || r.teamId?.id || r.teamId)
      );
      setPendingTeamIds(pendingIds);
    } catch {
      // Non-blocking
    }
  };

  const fetchTeams = async (recommended = false, search = '') => {
    setLoading(true);
    try {
      if (recommended) {
        const res = await api.get('/api/matching/teams/recommended');
        const list = res.data?.matches || res.data?.recommendations || [];
        setTeams(Array.isArray(list) ? list : []);
      } else {
        const params = new URLSearchParams();
        params.append('limit', '50');
        if (search.trim()) params.append('q', search.trim());
        const res = await api.get(`/api/teams?${params.toString()}`);
        const list = res.data?.teams || [];
        setTeams(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error('Failed to discover teams:', err);
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPendingRequests();
  }, []);

  useEffect(() => {
    fetchTeams(activeTab === 'RECOMMENDED', searchQuery);
  }, [activeTab, searchQuery]);

  const handleJoinRequest = async (teamId, teamName = 'team') => {
    setRequestingId(teamId);
    try {
      const res = await api.post(`/api/teams/${teamId}/join-requests`, {
        message: 'Hi! I would love to join your team for the hackathon.',
      });
      if (res.data?.success) {
        toast.success(`Join request sent to ${teamName} leader!`);
        setPendingTeamIds((prev) => new Set([...prev, teamId]));
      } else {
        toast.error(res.data?.message || 'Could not send join request');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit join request');
    } finally {
      setRequestingId(null);
    }
  };

  const filteredTeams = teams.filter((item) => {
    const t = item.team || item;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      (t.requiredSkills || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
          Discover Hackathon Teams
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Explore public squads or check intelligent AI compatibility recommendations.
        </p>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'ALL'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                : 'glass text-slate-400 hover:text-slate-200'
            }`}
          >
            All Open Teams
          </button>
          <button
            onClick={() => setActiveTab('RECOMMENDED')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'RECOMMENDED'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                : 'glass text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            AI Recommended Teams
          </button>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search teams or skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Querying team matching indexes..." size="lg" />
      ) : filteredTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Teams Found"
          description={
            activeTab === 'RECOMMENDED'
              ? 'Complete your profile skills to help our algorithm generate personalized recommendations.'
              : 'There are no open teams matching your criteria.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((item) => {
            const team = item.team || item;
            const teamId = team._id || team.id;
            const matchScore = item.compatibilityScore || item.score;
            const myId = user?._id || user?.id;

            const isLeader =
              (myId && team.leaderId === myId) ||
              (myId && team.leader?._id === myId) ||
              (myId && team.leader?.id === myId);

            const isMember =
              (team.members || []).some(
                (m) => (myId && m.userId === myId) || (myId && m.user?.id === myId)
              );

            const isRequested = pendingTeamIds.has(teamId);
            const totalMembers = team.members?.length || 1;
            const maxCap = team.maximumMembers || team.maxMembers || 4;
            const isFull = team.vacancies <= 0 || totalMembers >= maxCap;

            return (
              <Card key={teamId} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-slate-100 line-clamp-1">
                      {team.name}
                    </h3>
                    {matchScore !== undefined ? (
                      <Badge color="purple" size="sm">
                        {Math.round(matchScore)}% Match
                      </Badge>
                    ) : isLeader ? (
                      <Badge color="purple" size="sm">
                        Leader
                      </Badge>
                    ) : isMember ? (
                      <Badge color="green" size="sm">
                        Member
                      </Badge>
                    ) : (
                      <Badge color="blue" size="sm">
                        {totalMembers} / {maxCap}
                      </Badge>
                    )}
                  </div>

                  {team.leader?.name && (
                    <p className="text-[11px] text-violet-300 font-medium mb-1.5 flex items-center gap-1">
                      <Crown className="w-3 h-3 text-amber-400" />
                      Leader: {team.leader.name}
                    </p>
                  )}

                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                    {team.description || 'No project description provided.'}
                  </p>

                  <div className="mb-4">
                    <span className="text-[11px] text-slate-500 block mb-1">Looking for:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(team.requiredSkills || []).map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  {isLeader ? (
                    <Button disabled variant="outline" size="sm" className="w-full text-slate-400">
                      Your Squad
                    </Button>
                  ) : isMember ? (
                    <Button disabled variant="outline" size="sm" className="w-full text-emerald-400 border-emerald-500/30">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mr-1.5" />
                      Already in Squad
                    </Button>
                  ) : isRequested ? (
                    <Button disabled variant="outline" size="sm" className="w-full text-amber-400 border-amber-500/30">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 mr-1.5" />
                      Request Pending
                    </Button>
                  ) : isFull ? (
                    <Button disabled variant="outline" size="sm" className="w-full text-slate-500">
                      Squad Full
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleJoinRequest(teamId, team.name)}
                      variant="primary"
                      size="sm"
                      className="w-full"
                      icon={Send}
                      loading={requestingId === teamId}
                    >
                      Request to Join
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TeamDiscovery;
