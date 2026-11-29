import React, { useState, useEffect } from 'react';
import { Sparkles, Users, Award, CheckCircle2, ArrowRight, UserPlus, Shield, Compass } from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import toast from 'react-hot-toast';

const Matching = () => {
  const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'developers'
  const [myLeadingTeams, setMyLeadingTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [teamRecommendations, setTeamRecommendations] = useState([]);
  const [devRecommendations, setDevRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load user's leading teams to enable leader tab if applicable
  useEffect(() => {
    const fetchLeadingTeams = async () => {
      try {
        const res = await api.get('/api/teams/my');
        const list = res.data?.teams || [];
        if (Array.isArray(list) && list.length > 0) {
          setMyLeadingTeams(list);
          setSelectedTeamId(list[0]._id || list[0].id);
        }
      } catch (err) {
        // Non-blocking
      }
    };
    fetchLeadingTeams();
  }, []);

  // Fetch Recommended Teams for Developer
  const fetchTeamMatches = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/matching/teams/recommended');
      const list = res.data?.teams || res.data?.matches || res.data?.recommendations || [];
      setTeamRecommendations(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load matching recommendations:', err);
      setTeamRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Recommended Developers for Team Leader's selected team
  const fetchDevMatches = async (tId) => {
    if (!tId) return;
    setLoading(true);
    try {
      const res = await api.get(`/api/matching/teams/${tId}/developers`);
      const list = res.data?.developers || res.data?.matches || res.data?.recommendations || [];
      setDevRecommendations(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load developer recommendations:', err);
      setDevRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'teams') {
      fetchTeamMatches();
    } else if (activeTab === 'developers' && selectedTeamId) {
      fetchDevMatches(selectedTeamId);
    }
  }, [activeTab, selectedTeamId]);

  const handleJoin = async (teamId) => {
    try {
      await api.post(`/api/teams/${teamId}/join-requests`, {
        message: 'Hi, matched via HackForge AI compatibility recommendation.',
      });
      toast.success('Join request submitted successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error submitting join request');
    }
  };

  const handleInviteDeveloper = async (developerId, devName) => {
    if (!selectedTeamId) return;
    try {
      await api.post(`/api/teams/${selectedTeamId}/invitations`, {
        inviteeId: developerId,
        userId: developerId,
        message: 'We matched via HackForge AI Recommendations. Join our squad!',
      });
      toast.success(`Invitation sent to ${devName || 'developer'}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error sending invitation');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            5-Vector Cosine Compatibility Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            Smart Match Recommendations
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Calculated across technical skills (43.75%), role match (25%), experience level (12.5%), sprint availability (12.5%), and domain interest (6.25%).
          </p>
        </div>

        {/* Tab switchers if user has squads */}
        {myLeadingTeams.length > 0 && (
          <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 self-start md:self-auto">
            <button
              onClick={() => setActiveTab('teams')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'teams'
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Recommended Teams
            </button>
            <button
              onClick={() => setActiveTab('developers')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'developers'
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Candidates for My Squad
            </button>
          </div>
        )}
      </div>

      {/* Team selector when viewing candidates */}
      {activeTab === 'developers' && myLeadingTeams.length > 1 && (
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-400 font-medium">Select Squad:</label>
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
          >
            {myLeadingTeams.map((t) => (
              <option key={t._id || t.id} value={t._id || t.id}>
                {t.name} ({t.vacancies ?? 1} vacancies)
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Computing compatibility score vectors across active profiles..." size="lg" />
      ) : activeTab === 'teams' ? (
        teamRecommendations.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No Team Recommendations Available"
            description="Update your skills and sprint availability to match with recruiting hackathon squads."
            actionLabel="Update Profile Skills"
            onAction={() => (window.location.href = '/dashboard/profile')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {teamRecommendations.map((item, idx) => {
              const team = item.team || item;
              const teamId = team._id || team.id;
              const score = Math.round(item.matchScore || item.compatibilityScore || item.score || 85);
              const reasons = item.reasons || item.explanation || [];
              const matched = item.matchedSkills || [];
              const missing = item.missingSkills || [];

              return (
                <Card key={idx} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-slate-100">{team.name}</h3>
                          <Badge color="purple" size="sm">
                            {team.vacancies ?? 1} Slot(s) Open
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {team.description || 'Dedicated hackathon project team.'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-extrabold text-violet-400">{score}%</div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                          Match Score
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-violet-600 to-indigo-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${score}%` }}
                      />
                    </div>

                    {/* Matched vs Missing Skills */}
                    <div className="space-y-2 mb-4 text-xs">
                      {matched.length > 0 && (
                        <div>
                          <span className="text-emerald-400 font-semibold block mb-1">Matching Skills:</span>
                          <div className="flex flex-wrap gap-1">
                            {matched.map((s, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px]">
                                ✓ {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {missing.length > 0 && (
                        <div>
                          <span className="text-slate-500 block mb-1">Desired Skills:</span>
                          <div className="flex flex-wrap gap-1">
                            {missing.map((s, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 text-[11px]">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {reasons.length > 0 && (
                        <p className="text-[11px] text-slate-400 italic mt-2 border-t border-slate-800/80 pt-2">
                          "{reasons[0]}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-slate-800/80">
                    <Button
                      onClick={() => handleJoin(teamId)}
                      variant="primary"
                      size="sm"
                      className="flex-1"
                    >
                      Join This Team
                    </Button>
                    <Button
                      onClick={() => (window.location.href = `/dashboard/teams/discover`)}
                      variant="secondary"
                      size="sm"
                    >
                      View Details
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* Candidates for My Squad */
        devRecommendations.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Candidates Found"
            description="No active developers found matching the squad's open requirements."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {devRecommendations.map((item, idx) => {
              const dev = item.developer || item;
              const devId = dev.id || dev._id;
              const score = Math.round(item.matchScore || item.compatibilityScore || item.score || 85);
              const reasons = item.reasons || [];
              const matched = item.matchedSkills || [];

              return (
                <Card key={idx} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={dev.name} size="lg" />
                        <div>
                          <h3 className="text-base font-bold text-slate-100">{dev.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge color="blue" size="sm">
                              {dev.experience || 'INTERMEDIATE'}
                            </Badge>
                            <Badge color="green" size="sm">
                              {dev.availability || 'AVAILABLE'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-extrabold text-violet-400">{score}%</div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                          Match Score
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-violet-600 to-indigo-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${score}%` }}
                      />
                    </div>

                    {/* Skills */}
                    <div className="space-y-2 mb-4 text-xs">
                      <span className="text-slate-400 font-medium block">Skills:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(dev.skills || []).map((s, i) => {
                          const sName = typeof s === 'string' ? s : s?.name || '';
                          const isMatch = matched.includes(sName);
                          return (
                            <span
                              key={i}
                              className={`px-2 py-0.5 rounded-md text-[11px] ${
                                isMatch
                                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-medium'
                                  : 'bg-slate-900 border border-slate-800 text-slate-400'
                              }`}
                            >
                              {isMatch && '✓ '}
                              {sName}
                            </span>
                          );
                        })}
                      </div>

                      {reasons.length > 0 && (
                        <p className="text-[11px] text-slate-400 italic mt-2 border-t border-slate-800/80 pt-2">
                          "{reasons[0]}"
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={() => handleInviteDeveloper(devId, dev.name)}
                    variant="primary"
                    size="sm"
                    icon={UserPlus}
                    className="w-full"
                  >
                    Invite to Squad
                  </Button>
                </Card>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default Matching;
