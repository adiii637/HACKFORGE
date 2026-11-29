import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Users,
  Award,
  Bookmark,
  Share2,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Layers,
  Plus,
  Compass,
} from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const HackathonDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [hackathon, setHackathon] = useState(null);
  const [problemStatements, setProblemStatements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [hRes, pRes] = await Promise.all([
          api.get(`/api/hackathons/${id}`),
          api.get(`/api/hackathons/${id}/problem-statements`).catch(() => ({ data: [] })),
        ]);

        if (hRes.data?.success && hRes.data?.hackathon) {
          setHackathon(hRes.data.hackathon);
        } else if (hRes.data?.hackathon) {
          setHackathon(hRes.data.hackathon);
        } else {
          setHackathon(hRes.data);
        }

        const psData = pRes.data?.problemStatements || pRes.data || [];
        setProblemStatements(Array.isArray(psData) ? psData : []);
      } catch (err) {
        console.error('Failed to load hackathon:', err);
        setError(err.response?.data?.message || 'Could not load hackathon details.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const toggleBookmark = async () => {
    if (!isAuthenticated) {
      toast.error('Sign in to bookmark this hackathon');
      navigate('/login');
      return;
    }

    try {
      if (isBookmarked) {
        await api.delete(`/api/hackathons/${id}/bookmark`);
        setIsBookmarked(false);
        toast.success('Bookmark removed');
      } else {
        await api.post(`/api/hackathons/${id}/bookmark`);
        setIsBookmarked(true);
        toast.success('Hackathon bookmarked!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update bookmark');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Fetching hackathon intelligence..." size="lg" />;
  }

  if (error || !hackathon) {
    return (
      <ErrorState
        title="Hackathon Not Found"
        message={error || "We couldn't locate this hackathon."}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Back button */}
      <Link
        to="/hackathons"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Discovery
      </Link>

      {/* Hero card */}
      <div className="glass rounded-3xl p-8 mb-8 border border-slate-800 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-3">
              <Badge color="purple" size="md">
                {hackathon.status || 'UPCOMING'}
              </Badge>
              <span className="text-xs text-slate-400 font-mono">
                Hosted by {hackathon.organizer || 'Ecosystem Partner'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-100 mb-4">
              {hackathon.title}
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
              {hackathon.description}
            </p>

            {/* Quick Metadata */}
            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-violet-400" />
                <span>
                  Deadline:{' '}
                  {hackathon.registrationDeadline
                    ? new Date(hackathon.registrationDeadline).toLocaleDateString()
                    : 'TBA'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-400" />
                <span>
                  Starts:{' '}
                  {hackathon.eventStartDate
                    ? new Date(hackathon.eventStartDate).toLocaleDateString()
                    : 'TBA'}
                </span>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <Button
              onClick={() => {
                const firstPs = problemStatements[0] || hackathon.problemStatements?.[0];
                navigate('/dashboard/ai/analyze', {
                  state: {
                    problemStatement: firstPs?.description || firstPs?.title || hackathon.description,
                    constraints: firstPs?.constraints || '',
                  },
                });
              }}
              variant="primary"
              size="md"
              icon={Sparkles}
            >
              Analyze Problem with AI
            </Button>
            <Button
              onClick={() => navigate('/dashboard/matching')}
              variant="secondary"
              size="md"
              icon={Users}
            >
              Find Teammates
            </Button>
            <Button
              onClick={() => navigate('/dashboard/teams')}
              variant="secondary"
              size="md"
              icon={Plus}
            >
              Create a Team
            </Button>
            <Button
              onClick={() => navigate('/dashboard/teams/discover')}
              variant="secondary"
              size="md"
              icon={Compass}
            >
              Discover Existing Teams
            </Button>
            <Button
              onClick={toggleBookmark}
              variant="ghost"
              size="sm"
              icon={Bookmark}
              className={isBookmarked ? 'border-violet-500 text-violet-300' : ''}
            >
              {isBookmarked ? 'Bookmarked' : 'Bookmark Event'}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column: Problem Statements & Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Problem Statements */}
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-400" />
                Problem Statements ({problemStatements.length || hackathon.problemStatements?.length || 0})
              </h2>
            </div>

            <div className="space-y-4">
              {(problemStatements.length > 0 ? problemStatements : hackathon.problemStatements || []).length ===
              0 ? (
                <p className="text-sm text-slate-400 italic">
                  No problem statements released yet for this event.
                </p>
              ) : (
                (problemStatements.length > 0 ? problemStatements : hackathon.problemStatements).map(
                  (ps, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800/90 hover:border-slate-700 transition-colors"
                    >
                      <h4 className="text-sm font-semibold text-slate-200 mb-1">
                        {ps.title || `Challenge #${i + 1}`}
                      </h4>
                      <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                        {ps.description || ps}
                      </p>
                      {ps.constraints && (
                        <div className="text-[11px] text-amber-300/80 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 mb-3">
                          Constraints: {ps.constraints}
                        </div>
                      )}
                      <Link
                        to="/dashboard/ai/analyze"
                        state={{
                          problemStatement: ps.description || ps.title || ps,
                          constraints: ps.constraints,
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 font-semibold cursor-pointer">
                          <Sparkles className="w-3.5 h-3.5" />
                          Analyze this problem statement with AI &rarr;
                        </span>
                      </Link>
                    </div>
                  )
                )
              )}
            </div>
          </Card>
        </div>

        {/* Sidebar: Rules & Skills */}
        <div className="space-y-6">
          <Card>
            <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Event Criteria
            </h3>
            <div className="space-y-3 text-xs text-slate-300">
              <div>
                <span className="text-slate-500 block mb-1">Themes</span>
                <div className="flex flex-wrap gap-1.5">
                  {(hackathon.themes || []).map((t, i) => (
                    <Badge key={i} color="blue" size="sm">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-slate-800">
                <span className="text-slate-500 block mb-1">Recommended Skills</span>
                <div className="flex flex-wrap gap-1.5">
                  {(hackathon.requiredSkills || []).map((s, i) => (
                    <Badge key={i} color="purple" size="sm">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HackathonDetails;
