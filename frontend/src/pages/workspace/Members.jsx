import React, { useState, useEffect } from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Check,
  X,
  Shield,
  Crown,
  Search,
  Filter,
  Sparkles,
  GitBranch,
  Send,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const Members = () => {
  const { teamId } = useParams();
  const { user } = useAuth();
  const { team, setTeam } = useOutletContext();

  const [members, setMembers] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [respondingReqId, setRespondingReqId] = useState(null);

  // Developer Discovery State
  const [developers, setDevelopers] = useState([]);
  const [devLoading, setDevLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState('');
  const [selectedDeveloper, setSelectedDeveloper] = useState(null);
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviting, setInviting] = useState(false);

  const leaderId = team?.leaderId || team?.leader?._id || team?.leader;
  const isLeader =
    leaderId === user?._id ||
    leaderId === user?.id ||
    (leaderId && user?._id && String(leaderId) === String(user._id)) ||
    (leaderId && user?.id && String(leaderId) === String(user.id));

  const fetchMembersAndRequests = async () => {
    setLoading(true);
    try {
      const [teamRes, reqRes] = await Promise.all([
        api.get(`/api/teams/${teamId}`),
        isLeader
          ? api.get(`/api/teams/${teamId}/join-requests`).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);

      if (teamRes.data?.team) {
        let teamMembers = teamRes.data.team.members || [];
        // If members do not have resolved user details, fetch them via /api/users/:id
        const needsEnrichment = teamMembers.some((m) => !m.user?.name || m.user?.name === 'Hacker');
        if (needsEnrichment) {
          teamMembers = await Promise.all(
            teamMembers.map(async (m) => {
              if (m.user?.name && m.user?.name !== 'Hacker') return m;
              const uId = m.userId || m.id || m._id;
              if (!uId) return m;
              try {
                const uRes = await api.get(`/api/users/${uId}`);
                const dev = uRes.data?.developer || uRes.data?.user;
                return {
                  ...m,
                  user: {
                    ...(m.user || {}),
                    ...(dev || {}),
                  },
                };
              } catch {
                return m;
              }
            })
          );
        }
        setMembers(teamMembers);
        if (setTeam) setTeam({ ...teamRes.data.team, members: teamMembers });
      }

      const rawReqList = reqRes.data?.joinRequests || reqRes.data?.requests || reqRes.data || [];
      let reqList = Array.isArray(rawReqList) ? rawReqList : [];
      const reqNeedsEnrichment = reqList.some((r) => !r.user?.name);
      if (reqNeedsEnrichment) {
        reqList = await Promise.all(
          reqList.map(async (r) => {
            if (r.user?.name) return r;
            const uId = r.userId;
            if (!uId) return r;
            try {
              const uRes = await api.get(`/api/users/${uId}`);
              const dev = uRes.data?.developer || uRes.data?.user;
              return {
                ...r,
                user: {
                  ...(r.user || {}),
                  ...(dev || {}),
                },
              };
            } catch {
              return r;
            }
          })
        );
      }
      setJoinRequests(reqList);
    } catch (err) {
      console.error('Failed to load team members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembersAndRequests();
  }, [teamId, isLeader]);

  // Load registered developers when invite modal is opened
  const fetchDevelopers = async () => {
    setDevLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('role', 'USER');
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (selectedSkill.trim()) params.append('skill', selectedSkill.trim());
      if (selectedAvailability.trim()) params.append('availability', selectedAvailability.trim());

      const res = await api.get(`/api/users?${params.toString()}`);
      const list = res.data?.developers || [];
      setDevelopers(list);
    } catch (err) {
      console.error('Failed to load developers:', err);
      setDevelopers([]);
    } finally {
      setDevLoading(false);
    }
  };

  useEffect(() => {
    if (inviteModalOpen) {
      fetchDevelopers();
    }
  }, [inviteModalOpen, searchQuery, selectedSkill, selectedAvailability]);

  const handleRespondRequest = async (requestId, status) => {
    if (respondingReqId) return;
    setRespondingReqId(requestId);
    try {
      const action = status === 'ACCEPTED' ? 'ACCEPT' : 'REJECT';
      const res = await api.patch(`/api/teams/${teamId}/join-requests/${requestId}`, {
        action,
        status, // 'ACCEPTED' | 'REJECTED'
      });
      if (res.data?.success) {
        toast.success(`Request ${status.toLowerCase()}ed`);
        await fetchMembersAndRequests();
      } else {
        toast.error(res.data?.message || 'Action failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process request');
    } finally {
      setRespondingReqId(null);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!selectedDeveloper) {
      toast.error('Please select a developer to invite.');
      return;
    }

    setInviting(true);
    try {
      const res = await api.post(`/api/teams/${teamId}/invitations`, {
        inviteeId: selectedDeveloper.id,
        userId: selectedDeveloper.id,
        message: inviteMessage || `Hey ${selectedDeveloper.name}, join our hackathon squad on HackForge!`,
      });
      if (res.data?.success) {
        toast.success(`Invitation dispatched to ${selectedDeveloper.name}!`);
        setInviteModalOpen(false);
        setSelectedDeveloper(null);
        setInviteMessage('');
      } else {
        toast.error(res.data?.message || 'Failed to dispatch invite');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error sending invite');
    } finally {
      setInviting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Retrieving team roster..." size="lg" />;
  }

  // Filter out members who are already in the team
  const existingMemberIds = new Set(members.map((m) => m.userId || m.user?.id || m.user?._id));
  const availableCandidates = developers.filter((d) => !existingMemberIds.has(d.id));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Squad Roster & Permissions</h2>
          <p className="text-xs text-slate-400">
            {members.length} / {team?.maxMembers || 4} positions filled.
          </p>
        </div>

        {isLeader && (
          <Button
            onClick={() => {
              setSelectedDeveloper(null);
              setInviteMessage('');
              setInviteModalOpen(true);
            }}
            variant="primary"
            icon={UserPlus}
            size="sm"
          >
            Discover & Invite Developers
          </Button>
        )}
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((m, idx) => {
          const memUser = m.user || {};
          const isMemLeader =
            m.role === 'LEADER' ||
            m.userId === leaderId ||
            memUser._id === leaderId ||
            memUser.id === leaderId;

          const memberName =
            memUser.name ||
            (m.userId === user?._id || m.userId === user?.id ? user?.name : 'Developer');
          const memberEmail =
            memUser.email ||
            (isMemLeader ? 'Squad Leader' : 'Team Contributor');

          return (
            <Card key={idx} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Avatar name={memberName} size="md" />
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-100">{memberName}</h4>
                    {isMemLeader && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        <Crown className="w-3 h-3" />
                        Leader
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{memberEmail}</p>
                </div>
              </div>

              <Badge color={isMemLeader ? 'purple' : 'blue'} size="sm">
                {isMemLeader ? 'SQUAD LEADER' : 'CONTRIBUTOR'}
              </Badge>
            </Card>
          );
        })}
      </div>

      {/* Pending Join Requests (Leader Only) */}
      {isLeader && (
        <div className="space-y-4 pt-6 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Pending Join Requests ({joinRequests.filter((r) => r.status === 'PENDING').length})
            </h3>
          </div>

          {joinRequests.filter((r) => r.status === 'PENDING').length === 0 ? (
            <p className="text-xs text-slate-500 italic">No incoming join requests at this time.</p>
          ) : (
            <div className="space-y-3">
              {joinRequests
                .filter((r) => r.status === 'PENDING')
                .map((req) => {
                  const reqId = req._id || req.id;
                  const candidate = req.user || {};

                  return (
                    <div
                      key={reqId}
                      className="p-4 rounded-2xl glass-card flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={candidate.name || 'Applicant'} size="md" />
                        <div>
                          <h4 className="text-sm font-bold text-slate-100">
                            {candidate.name || 'Candidate'}
                          </h4>
                          <p className="text-xs text-slate-400 mt-0.5">
                            "{req.message || 'I would like to join this squad.'}"
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handleRespondRequest(reqId, 'ACCEPTED')}
                          disabled={Boolean(respondingReqId)}
                          loading={respondingReqId === reqId}
                          variant="success"
                          size="sm"
                          icon={Check}
                        >
                          Accept
                        </Button>
                        <Button
                          onClick={() => handleRespondRequest(reqId, 'REJECTED')}
                          disabled={Boolean(respondingReqId)}
                          variant="danger"
                          size="sm"
                          icon={X}
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Developer Discovery & Invitation Modal */}
      <Modal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title="Discover & Invite Registered Developers"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Browse registered HackForge developers by tech stack, experience, and sprint availability.
          </p>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <Input
                placeholder="Search by name/bio..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={Search}
              />
            </div>
            <div>
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              >
                <option value="">All Technical Skills</option>
                <option value="React">React</option>
                <option value="Node.js">Node.js</option>
                <option value="Python">Python</option>
                <option value="Kafka">Kafka</option>
                <option value="MongoDB">MongoDB</option>
                <option value="Docker">Docker</option>
                <option value="TypeScript">TypeScript</option>
              </select>
            </div>
            <div>
              <select
                value={selectedAvailability}
                onChange={(e) => setSelectedAvailability(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              >
                <option value="">All Availabilities</option>
                <option value="AVAILABLE">Available</option>
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="WEEKENDS">Weekends Only</option>
                <option value="ADVISORY">Advisory / Mentoring</option>
              </select>
            </div>
          </div>

          {/* Candidates List */}
          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {devLoading ? (
              <div className="py-6 text-center text-xs text-slate-400">Searching developers...</div>
            ) : availableCandidates.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No matching available developers found. Try adjusting your filters.
              </div>
            ) : (
              availableCandidates.map((dev) => {
                const isSelected = selectedDeveloper?.id === dev.id;
                return (
                  <div
                    key={dev.id}
                    onClick={() => setSelectedDeveloper(dev)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-violet-600/15 border-violet-500 shadow-md shadow-violet-500/10'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={dev.name} size="md" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-100">{dev.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {dev.experience || 'INTERMEDIATE'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                            {dev.availability || 'AVAILABLE'}
                          </span>
                        </div>
                        {dev.bio && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{dev.bio}</p>
                        )}
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(dev.skills || []).slice(0, 4).map((s, i) => (
                            <span
                              key={i}
                              className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800/80 text-violet-300"
                            >
                              {typeof s === 'string' ? s : s?.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        isSelected
                          ? 'bg-violet-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Invitation Form if selected */}
          {selectedDeveloper && (
            <form onSubmit={handleSendInvite} className="pt-3 border-t border-slate-800 space-y-3">
              <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs text-violet-200 flex items-center justify-between">
                <span>
                  Inviting: <strong>{selectedDeveloper.name}</strong>
                </span>
                <span className="text-[10px] text-violet-400">
                  {selectedDeveloper.availability || 'Available'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Invitation Note (Optional)
                </label>
                <textarea
                  rows="2"
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
                  placeholder="Tell them why you'd like them on the squad..."
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setInviteModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={inviting}
                  icon={Send}
                >
                  Dispatch Invitation
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Members;
