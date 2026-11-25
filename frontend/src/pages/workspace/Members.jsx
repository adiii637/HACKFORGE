import React, { useState, useEffect } from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import { Users, UserPlus, Check, X, Shield, Crown, Mail } from 'lucide-react';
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

  // Invite state
  const [inviteUserId, setInviteUserId] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviting, setInviting] = useState(false);

  const isLeader =
    team?.leader === user?._id ||
    team?.leader === user?.id ||
    team?.leader?._id === user?._id;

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
        setMembers(teamRes.data.team.members || []);
        if (setTeam) setTeam(teamRes.data.team);
      }

      const reqList = reqRes.data?.requests || reqRes.data || [];
      setJoinRequests(Array.isArray(reqList) ? reqList : []);
    } catch (err) {
      console.error('Failed to load team members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembersAndRequests();
  }, [teamId, isLeader]);

  const handleRespondRequest = async (requestId, status) => {
    try {
      const res = await api.patch(`/api/teams/${teamId}/join-requests/${requestId}`, {
        status, // 'ACCEPTED' | 'REJECTED'
      });
      if (res.data?.success) {
        toast.success(`Request ${status.toLowerCase()}ed`);
        await fetchMembersAndRequests();
      } else {
        toast.error(res.data?.message || 'Action failed');
      }
    } catch (err) {
      toast.error('Failed to process request');
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteUserId.trim()) return;

    setInviting(true);
    try {
      const res = await api.post(`/api/teams/${teamId}/invitations`, {
        userId: inviteUserId.trim(),
        message: inviteMessage || 'Join our hackathon squad on HackForge!',
      });
      if (res.data?.success) {
        toast.success('Invitation dispatched successfully');
        setInviteModalOpen(false);
        setInviteUserId('');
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
            onClick={() => setInviteModalOpen(true)}
            variant="primary"
            size="sm"
            icon={UserPlus}
          >
            Invite Member
          </Button>
        )}
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((m, i) => {
          const mUser = m.user || m;
          const memberId = mUser._id || mUser.id;
          const isMemberLeader =
            memberId === team?.leader || memberId === team?.leader?._id;

          return (
            <Card key={memberId || i} hover className="flex items-center gap-4">
              <Avatar name={mUser.name || mUser.email || 'Member'} size="lg" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-100 truncate">
                    {mUser.name || 'Hacker'}
                  </h4>
                  {isMemberLeader && (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">{mUser.email}</p>
                <div className="mt-2">
                  <Badge color={isMemberLeader ? 'purple' : 'default'} size="sm">
                    {isMemberLeader ? 'Leader' : m.role || 'Member'}
                  </Badge>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Pending Join Requests (Leader Only) */}
      {isLeader && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <Mail className="w-4 h-4 text-violet-400" />
            Pending Join Requests ({joinRequests.filter((r) => r.status === 'PENDING').length})
          </h3>

          {joinRequests.filter((r) => r.status === 'PENDING').length === 0 ? (
            <p className="text-xs text-slate-500 italic">No pending applications at this time.</p>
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
                          variant="success"
                          size="sm"
                          icon={Check}
                        >
                          Accept
                        </Button>
                        <Button
                          onClick={() => handleRespondRequest(reqId, 'REJECTED')}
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

      {/* Invite Modal */}
      <Modal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title="Invite Teammate by ID"
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <Input
            label="Target User ID"
            placeholder="e.g. 660f1b2c3d4e5f6a7b8c9d0e"
            value={inviteUserId}
            onChange={(e) => setInviteUserId(e.target.value)}
            required
            helperText="Direct dispatch via Kafka notification bus"
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Invitation Note
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="Tell them about your project vision..."
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={inviting}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Members;
