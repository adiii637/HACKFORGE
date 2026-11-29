import React, { useState } from 'react';
import { User, Mail, Code, Sparkles, CheckCircle2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';

const Profile = () => {
  const { user, updateProfile } = useAuth();

  const getSkillsString = (skillsList) => {
    if (!Array.isArray(skillsList)) return '';
    return skillsList
      .map((s) => (typeof s === 'string' ? s : s?.name || ''))
      .filter(Boolean)
      .join(', ');
  };

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skills, setSkills] = useState(getSkillsString(user?.skills));
  const [experience, setExperience] = useState(user?.experience || 'INTERMEDIATE');
  const [availability, setAvailability] = useState(user?.availability || 'AVAILABLE');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setSkills(getSkillsString(user.skills));
      setExperience(user.experience || 'INTERMEDIATE');
      setAvailability(user.availability || 'AVAILABLE');
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    const skillsArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await updateProfile({
      name,
      bio,
      skills: skillsArray,
      experience,
      availability,
    });

    setSaving(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
          User Profile & Matchmaking Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Your skills and availability drive HackForge's multi-variable matching algorithm.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Avatar & Summary */}
        <Card className="flex flex-col items-center text-center p-8">
          <Avatar name={user?.name || user?.email} size="xl" className="mb-4 ring-4 ring-violet-500/20" />
          <h2 className="text-lg font-bold text-slate-100">{user?.name || 'Hacker'}</h2>
          <p className="text-xs text-slate-400 mb-4">{user?.email}</p>
          <Badge color="purple" size="md" className="mb-6">
            {user?.role || 'DEVELOPER'}
          </Badge>

          <div className="w-full pt-6 border-t border-slate-800 text-left space-y-3 text-xs text-slate-400">
            <div>
              <span className="text-slate-500 block">Experience Level</span>
              <span className="text-slate-200 font-medium">{experience}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Sprint Availability</span>
              <span className="text-slate-200 font-medium">{availability}</span>
            </div>
          </div>
        </Card>

        {/* Right Column: Edit Form */}
        <Card className="md:col-span-2">
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Full Name"
              icon={User}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Email Address"
              icon={Mail}
              value={user?.email || ''}
              disabled
              helperText="Managed by auth-user-service"
            />

            <Input
              label="Skills (comma-separated)"
              icon={Code}
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              helperText="e.g. React, Node.js, Python, Kafka, MongoDB, Docker"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Experience Tier
                </label>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="BEGINNER">Beginner (&lt;1 yr)</option>
                  <option value="INTERMEDIATE">Intermediate (1-3 yrs)</option>
                  <option value="ADVANCED">Advanced (3-5 yrs)</option>
                  <option value="EXPERT">Expert (5+ yrs)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Availability
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="AVAILABLE">Available (Open to Teams)</option>
                  <option value="FULL_TIME">Full Time (Dedicated Sprint)</option>
                  <option value="PART_TIME">Part Time (&gt;20 hrs/wk)</option>
                  <option value="WEEKENDS">Weekends Only</option>
                  <option value="ADVISORY">Advisory / Mentoring</option>
                  <option value="BUSY">Busy (Limited Hours)</option>
                  <option value="NOT_LOOKING">Not Looking for Team</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Bio / Engineering Interests
              </label>
              <textarea
                rows="4"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What kinds of projects excite you? What technologies are you exploring?"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={Save}
              loading={saving}
              className="mt-4"
            >
              Save Profile Changes
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
