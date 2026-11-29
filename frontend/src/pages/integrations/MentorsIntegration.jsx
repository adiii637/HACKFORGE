import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Sparkles, Send, CheckCircle2, Clock, Mail, MessageSquare } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const MentorsIntegration = () => {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [mentors, setMentors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Request modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchTeamsAndRequests = async () => {
      setLoading(true);
      try {
        const [teamsRes, reqRes] = await Promise.all([
          api.get('/api/teams/my'),
          api.get('/api/matching/mentor-requests').catch(() => ({ data: { requests: [] } })),
        ]);

        const teamList = teamsRes.data?.teams || [];
        setTeams(teamList);
        if (teamList.length > 0) {
          setSelectedTeamId(teamList[0]._id || teamList[0].id);
        }

        setRequests(reqRes.data?.requests || []);
      } catch (err) {
        console.warn('Could not load teams or mentor requests:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTeamsAndRequests();
  }, []);

  useEffect(() => {
    const fetchMentorsList = async () => {
      try {
        const endpoint = selectedTeamId
          ? `/api/matching/teams/${selectedTeamId}/mentors`
          : '/api/matching/mentors';
        const res = await api.get(endpoint);
        const list = res.data?.mentors || res.data?.matches || [];
        setMentors(Array.isArray(list) ? list : []);
      } catch (err) {
        console.warn('Failed to fetch mentors:', err);
        setMentors([]);
      }
    };

    fetchMentorsList();
  }, [selectedTeamId]);

  const handleOpenRequestModal = (mentor) => {
    setSelectedMentor(mentor);
    setRequestMessage('We would love your mentorship on architecture review and performance tuning.');
    setModalOpen(true);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!selectedMentor || !selectedTeamId) return;

    setSubmitting(true);
    try {
      const mentorId = selectedMentor._id || selectedMentor.id || selectedMentor.userId;
      const res = await api.post('/api/matching/mentor-requests', {
        mentorId,
        teamId: selectedTeamId,
        message: requestMessage,
      });

      if (res.data?.success) {
        toast.success('Mentorship request dispatched!');
        setModalOpen(false);
        // Refresh requests
        const reqRes = await api.get('/api/matching/mentor-requests').catch(() => ({ data: {} }));
        setRequests(reqRes.data?.requests || []);
      } else {
        toast.error(res.data?.message || 'Request failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error submitting mentor request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Searching mentor network indexes..." size="lg" />;
  }

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="glass rounded-3xl p-8 border border-slate-800 bg-gradient-to-r from-violet-950/20 via-slate-900 to-amber-950/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              Industry Expert Network
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Mentor Discovery & Guidance
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Connect with senior architects and domain experts to guide your hackathon deliverables.
            </p>
          </div>

          {teams.length > 0 && (
            <div className="shrink-0">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Select Team to Match
              </label>
              <select
                value={selectedTeamId}
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
              >
                {teams.map((t) => (
                  <option key={t._id || t.id} value={t._id || t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Recommended Mentors */}
      <div>
        <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          Recommended Mentors for Your Team Tech Stack
        </h2>

        {mentors.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No Matching Mentors Found"
            description="Mentors are matched against your team's declared tech stack and problem domain."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((m, i) => {
              const mUser = m.mentor || m.user || m;
              const mentorId = mUser._id || mUser.id;
              const matchScore = Math.round(m.matchScore || m.compatibilityScore || m.score || 92);
              const mentorSkills = Array.isArray(mUser.skills)
                ? mUser.skills.map((s) => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean)
                : ['System Design', 'Architecture'];

              // Check if mentorship is already accepted or pending with this mentor
              const acceptedRequest = requests.find(
                (r) =>
                  (String(r.mentorId) === String(mentorId) || String(r.mentor?._id) === String(mentorId)) &&
                  r.status === 'ACCEPTED'
              );
              const pendingRequest = requests.find(
                (r) =>
                  (String(r.mentorId) === String(mentorId) || String(r.mentor?._id) === String(mentorId)) &&
                  r.status === 'PENDING'
              );

              return (
                <Card key={mentorId || i} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={mUser.name || 'Mentor'} size="lg" />
                        <div>
                          <h4 className="text-sm font-bold text-slate-100">{mUser.name}</h4>
                          <p className="text-xs text-slate-400">{mUser.title || mUser.experience || 'Technical Mentor'}</p>
                        </div>
                      </div>
                      {acceptedRequest ? (
                        <Badge color="green" size="sm">
                          Active Mentor
                        </Badge>
                      ) : (
                        <Badge color="purple" size="sm">
                          {matchScore}% Match
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                      {mUser.bio || 'Experienced software architect offering design sprint support.'}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {mentorSkills.map(
                        (skillName, j) => (
                          <span
                            key={j}
                            className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                          >
                            {skillName}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    {acceptedRequest ? (
                      <Link
                        to={`/dashboard/mentor/chat?requestId=${acceptedRequest._id}&teamId=${acceptedRequest.teamId}`}
                        className="block w-full"
                      >
                        <Button
                          variant="success"
                          size="sm"
                          className="w-full"
                          icon={MessageSquare}
                        >
                          Open Chat with Mentor
                        </Button>
                      </Link>
                    ) : pendingRequest ? (
                      <Button
                        disabled
                        variant="outline"
                        size="sm"
                        className="w-full text-amber-400 border-amber-500/30"
                      >
                        <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                        Request Pending
                      </Button>
                    ) : (
                      <Button
                        onClick={() => {
                          if (!selectedTeamId && teams.length === 0) {
                            toast.error('Please create a project team first to request mentorship.');
                            return;
                          }
                          handleOpenRequestModal(mUser);
                        }}
                        variant="primary"
                        size="sm"
                        className="w-full"
                        icon={Send}
                      >
                        Request Mentorship Session
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Requests */}
      {requests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <Mail className="w-4 h-4 text-sky-400" />
            Your Dispatched Mentorship Requests ({requests.length})
          </h3>

          <div className="space-y-3">
            {requests.map((r, i) => {
              const isReqAccepted = r.status === 'ACCEPTED';
              return (
                <div
                  key={r._id || i}
                  className="p-4 rounded-2xl glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-slate-200">
                        {r.mentorName || 'Industry Mentor'}
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-violet-300 font-medium">Team: {r.teamName || r.teamId}</span>
                      <Badge
                        color={
                          r.status === 'ACCEPTED'
                            ? 'green'
                            : r.status === 'REJECTED'
                            ? 'red'
                            : 'yellow'
                        }
                        size="sm"
                      >
                        {r.status || 'PENDING'}
                      </Badge>
                    </div>
                    <p className="text-slate-400">"{r.message}"</p>
                  </div>

                  {isReqAccepted ? (
                    <Link
                      to={`/dashboard/mentor/chat?requestId=${r._id}&teamId=${r.teamId}`}
                      className="shrink-0"
                    >
                      <Button variant="success" size="sm" icon={MessageSquare}>
                        Open Chat
                      </Button>
                    </Link>
                  ) : r.status === 'PENDING' ? (
                    <span className="text-[11px] text-amber-400/80 italic flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      Awaiting response
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Request Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Request Mentorship with ${selectedMentor?.name || 'Mentor'}`}
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4">
          <Input
            label="Assigned Team"
            value={teams.find((t) => (t._id || t.id) === selectedTeamId)?.name || selectedTeamId}
            disabled
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Specific Questions or Architecture Review Focus
            </label>
            <textarea
              rows="4"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              required
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Send Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MentorsIntegration;
