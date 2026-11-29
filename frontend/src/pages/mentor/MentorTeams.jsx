import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, MessageSquare, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

const MentorTeams = () => {
  const { user } = useAuth();
  const [mentorships, setMentorships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMentorships = async () => {
      setLoading(true);
      try {
        const userId = user?.id || user?._id;
        const res = await api.get(`/api/matching/mentor-requests?mentorId=${userId}&status=ACCEPTED`);
        setMentorships(res.data?.requests || []);
      } catch (err) {
        console.error('Error loading mentorships:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMentorships();
  }, [user]);

  if (loading) return <LoadingSpinner text="Loading your mentorships..." size="lg" />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
          My Mentorships
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Teams you are actively mentoring.
        </p>
      </div>

      {mentorships.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Active Mentorships"
          description="Accept mentorship requests to start guiding hackathon teams."
          actionLabel="View Requests"
          onAction={() => (window.location.href = '/dashboard/mentor/requests')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentorships.map((m) => (
            <Card key={m._id} hover className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge color="green" size="sm">ACTIVE</Badge>
                  <span className="text-[10px] text-slate-500">
                    {m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-100 mb-2">{m.teamName || 'Hackathon Team'}</h3>
                <p className="text-xs text-slate-400 line-clamp-2 mb-4">
                  {m.domain ? `Domain: ${m.domain}` : 'General mentorship guidance'}
                </p>
              </div>
              <Link to={`/dashboard/mentor/chat?requestId=${m._id}&teamId=${m.teamId}`}>
                <Button variant="primary" size="sm" className="w-full" icon={MessageSquare}>
                  Open Mentorship Chat
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MentorTeams;
