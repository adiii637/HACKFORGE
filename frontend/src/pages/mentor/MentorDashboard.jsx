import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  MessageSquare,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Edit3,
  Save,
  X,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const MentorDashboard = () => {
  const { user, updateProfile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Profile Edit State
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    experience: '',
    availability: 'AVAILABLE',
    skills: '',
    bio: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      const skillsStr = Array.isArray(user.skills)
        ? user.skills.map((s) => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean).join(', ')
        : '';
      setProfileData({
        experience: user.experience || '',
        availability: user.availability || 'AVAILABLE',
        skills: skillsStr,
        bio: user.bio || '',
      });
    }
  }, [user]);

  const fetchMentorData = async () => {
    setLoading(true);
    try {
      const userId = user?.id || user?._id;
      const res = await api.get(`/api/matching/mentor-requests?mentorId=${userId}`);
      setRequests(res.data?.requests || []);
    } catch (err) {
      console.error('Error loading mentor data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorData();
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const skillsArray = profileData.skills
        ? profileData.skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({
            name: s,
            proficiency: 'EXPERT',
            yearsExperience: 5,
          }))
        : [];

      await Promise.all([
        api.patch('/api/users/profile', {
          experience: profileData.experience,
          availability: profileData.availability,
          bio: profileData.bio,
        }),
        api.put('/api/users/skills', { skills: skillsArray }),
      ]);

      if (updateProfile) {
        await updateProfile({
          experience: profileData.experience,
          availability: profileData.availability,
          bio: profileData.bio,
          skills: skillsArray,
        });
      }

      toast.success('Mentor profile updated successfully!');
      setEditingProfile(false);
    } catch (err) {
      toast.error('Failed to update mentor profile');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading Mentor Dashboard..." size="lg" />;

  const pending = requests.filter((r) => r.status === 'PENDING');
  const accepted = requests.filter((r) => r.status === 'ACCEPTED');
  const rejected = requests.filter((r) => r.status === 'REJECTED');

  const skillsList = Array.isArray(user?.skills)
    ? user.skills.map((s) => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean)
    : [];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="glass rounded-3xl p-8 border border-slate-800 bg-gradient-to-r from-emerald-900/20 via-slate-900/40 to-teal-900/20 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Verified Mentor Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Welcome, {user?.name || 'Mentor'}!
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              Guide hackathon teams with your technical expertise. Review incoming requests, manage active team mentorships, and sync in real-time.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/dashboard/mentor/requests">
              <Button variant="primary" icon={ClipboardList} size="md">
                Review Requests ({pending.length})
              </Button>
            </Link>
            <Link to="/dashboard/mentor/chat">
              <Button variant="secondary" icon={MessageSquare} size="md">
                Mentor Chat
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{pending.length}</div>
            <div className="text-xs text-slate-400">Pending Requests</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{accepted.length}</div>
            <div className="text-xs text-slate-400">Active Mentorships</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{requests.length}</div>
            <div className="text-xs text-slate-400">Total Requests</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{rejected.length}</div>
            <div className="text-xs text-slate-400">Declined</div>
          </div>
        </Card>
      </div>

      {/* Mentor Profile & Availability Card */}
      <Card className="border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Mentor Profile & Availability</h2>
              <p className="text-xs text-slate-400">Visible to hackathon team leaders in the Mentor Network</p>
            </div>
          </div>
          <Button
            variant={editingProfile ? 'ghost' : 'secondary'}
            size="sm"
            icon={editingProfile ? X : Edit3}
            onClick={() => setEditingProfile(!editingProfile)}
          >
            {editingProfile ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>

        {editingProfile ? (
          <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Years of Experience / Professional Title
                </label>
                <input
                  type="text"
                  value={profileData.experience}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, experience: e.target.value }))}
                  placeholder="Senior Solutions Architect (12+ Yrs)"
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Mentorship Availability
                </label>
                <select
                  value={profileData.availability}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, availability: e.target.value }))}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="AVAILABLE">AVAILABLE (Full Hackathon)</option>
                  <option value="PART_TIME">PART_TIME (Evenings)</option>
                  <option value="WEEKENDS">WEEKENDS (Weekend Only)</option>
                  <option value="ADVISORY">ADVISORY (Asynchronous / QA)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Core Areas of Expertise (comma separated)
              </label>
              <input
                type="text"
                value={profileData.skills}
                onChange={(e) => setProfileData((prev) => ({ ...prev, skills: e.target.value }))}
                placeholder="System Design, Microservices, Python, AI/ML, Cloud Architecture"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Mentorship Bio
              </label>
              <textarea
                rows="3"
                value={profileData.bio}
                onChange={(e) => setProfileData((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="Share your technical background and how you guide teams..."
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingProfile(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" icon={Save} loading={savingProfile}>
                Save Profile
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                {user?.experience || 'Technical Mentor'}
              </span>
              <span className="text-slate-600">·</span>
              <Badge color="green" size="sm">
                Status: {user?.availability || 'AVAILABLE'}
              </Badge>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Areas of Expertise
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsList.length > 0 ? (
                  skillsList.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-xs text-emerald-300 font-medium"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">No expertise listed yet. Click Edit Profile to add skills.</span>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Bio & Background
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                {user?.bio || 'Experienced engineering leader providing architectural direction, technical mentorship, and review for hackathon teams.'}
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Pending Requests Preview */}
      {pending.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-400" />
              Pending Mentorship Requests
            </h2>
            <Link to="/dashboard/mentor/requests" className="text-xs text-violet-400 hover:text-violet-300 font-semibold">
              View all &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pending.slice(0, 4).map((req) => (
              <Card key={req._id} hover className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-100">{req.teamName || 'Hackathon Team'}</h3>
                  <Badge color="yellow" size="sm">PENDING</Badge>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {req.message || 'We would love your expertise and mentorship for our project.'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {req.domain ? `Domain: ${req.domain}` : ''}
                  {req.createdAt ? ` · ${new Date(req.createdAt).toLocaleDateString()}` : ''}
                </p>
                <Link to="/dashboard/mentor/requests">
                  <Button variant="primary" size="sm" className="w-full" icon={ArrowRight}>
                    Review Request
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active Mentorships */}
      {accepted.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Active Mentorships
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accepted.map((req) => (
              <Card key={req._id} hover className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-100">{req.teamName || 'Hackathon Team'}</h3>
                  <Badge color="green" size="sm">ACTIVE</Badge>
                </div>
                <p className="text-xs text-slate-400">
                  {req.domain ? `Domain: ${req.domain}` : 'General mentorship'}
                </p>
                <Link to={`/dashboard/mentor/chat?requestId=${req._id}&teamId=${req.teamId}`}>
                  <Button variant="secondary" size="sm" className="w-full" icon={MessageSquare}>
                    Open Chat
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorDashboard;

