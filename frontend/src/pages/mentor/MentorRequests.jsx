import React, { useState, useEffect } from 'react';
import { ClipboardList, Check, X, Clock, MessageSquare } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const MentorRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const userId = user?.id || user?._id;
      const res = await api.get(`/api/matching/mentor-requests?mentorId=${userId}`);
      setRequests(res.data?.requests || []);
    } catch (err) {
      console.error('Error loading requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const handleRespond = async (requestId, status) => {
    try {
      const res = await api.patch(`/api/matching/mentor-requests/${requestId}`, { status });
      if (res.data?.success) {
        toast.success(`Request ${status.toLowerCase()} successfully.`);
        fetchRequests();
      } else {
        toast.error(res.data?.message || 'Action failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error processing request.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading mentorship requests..." size="lg" />;

  const pending = requests.filter((r) => r.status === 'PENDING');
  const accepted = requests.filter((r) => r.status === 'ACCEPTED');
  const rejected = requests.filter((r) => r.status === 'REJECTED');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
          Mentorship Requests
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Review, accept or decline mentorship requests from hackathon teams.
        </p>
      </div>

      {/* Pending */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          Pending ({pending.length})
        </h2>

        {pending.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No pending requests at this time.</p>
        ) : (
          <div className="space-y-3">
            {pending.map((req) => (
              <Card key={req._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-bold text-slate-100">{req.teamName || 'Hackathon Team'}</h3>
                    <Badge color="yellow" size="sm">PENDING</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mb-1">
                    {req.message || 'We would love your mentorship for our project.'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {req.domain ? `Domain: ${req.domain}` : ''}
                    {req.createdAt ? ` · Requested ${new Date(req.createdAt).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    onClick={() => handleRespond(req._id, 'ACCEPTED')}
                    variant="success"
                    size="sm"
                    icon={Check}
                  >
                    Accept
                  </Button>
                  <Button
                    onClick={() => handleRespond(req._id, 'REJECTED')}
                    variant="danger"
                    size="sm"
                    icon={X}
                  >
                    Decline
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Accepted */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          Active Mentorships ({accepted.length})
        </h2>

        {accepted.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No active mentorships yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accepted.map((req) => (
              <Card key={req._id} hover className="p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-100">{req.teamName || 'Hackathon Team'}</h3>
                  <Badge color="green" size="sm">ACTIVE</Badge>
                </div>
                <p className="text-xs text-slate-400">
                  {req.domain ? `Domain: ${req.domain}` : 'General mentorship'}
                </p>
                <a href={`/dashboard/mentor/chat?requestId=${req._id}&teamId=${req.teamId}`}>
                  <Button variant="secondary" size="sm" className="w-full" icon={MessageSquare}>
                    Open Chat
                  </Button>
                </a>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Rejected */}
      {rejected.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <X className="w-4 h-4 text-red-400" />
            Declined ({rejected.length})
          </h2>
          <div className="space-y-2">
            {rejected.map((req) => (
              <Card key={req._id} className="p-4 opacity-60">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{req.teamName || 'Team'}</span>
                  <Badge color="red" size="sm">DECLINED</Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorRequests;
