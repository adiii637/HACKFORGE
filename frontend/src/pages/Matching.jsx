import React, { useState, useEffect } from 'react';
import { Sparkles, Users, Award, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import toast from 'react-hot-toast';

const Matching = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMatches = async () => {
      setLoading(true);
      try {
        const res = await api.get('/api/matching/teams/recommended');
        const list = res.data?.matches || res.data?.recommendations || [];
        setRecommendations(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load matching recommendations:', err);
        setRecommendations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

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

  return (
    <div className="space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          5-Vector Matching Algorithm
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
          Smart Team Recommendations
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-2xl">
          Compatibility scores calculated across technical skills (43.75%), role match (25%), experience level (12.5%), sprint availability (12.5%), and domain interest (6.25%).
        </p>
      </div>

      {loading ? (
        <LoadingSpinner text="Computing cosine compatibility vectors..." size="lg" />
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No Recommendations Available"
          description="Make sure your profile has up-to-date technical skills and availability parameters."
          actionLabel="Edit Profile"
          onAction={() => (window.location.href = '/dashboard/profile')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map((item, idx) => {
            const team = item.team || item;
            const teamId = team._id || team.id;
            const score = Math.round(item.compatibilityScore || item.score || 85);
            const breakdown = item.breakdown || {};

            return (
              <Card key={idx} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-100">{team.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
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

                  {/* Score Progress Bar */}
                  <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-violet-600 to-indigo-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${score}%` }}
                    />
                  </div>

                  {/* Skills Tag Cloud */}
                  <div className="flex flex-wrap gap-1.5 mb-6">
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

                <Button
                  onClick={() => handleJoin(teamId)}
                  variant="primary"
                  size="sm"
                  className="w-full"
                >
                  Join This Team
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Matching;
