import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, User, Code, FileText, UserPlus, GraduationCap, Briefcase, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';

const Register = () => {
  const [role, setRole] = useState('USER'); // 'USER' (Developer) or 'MENTOR'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    skills: '',
    experience: '',
    availability: 'AVAILABLE',
    bio: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    // Format skills array
    const skillsArray = formData.skills
      ? formData.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: role === 'MENTOR' ? 'MENTOR' : 'USER',
      skills: skillsArray,
      experience: formData.experience,
      availability: formData.availability,
      bio: formData.bio,
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      if (result.user?.role === 'MENTOR' || role === 'MENTOR') {
        navigate('/dashboard/mentor', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } else {
      setError(result.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20 group-hover:scale-105 transition-transform">
              <Zap className="w-5 h-5 fill-white" />
            </div>
            <span className="text-2xl font-bold text-slate-100">HackForge</span>
          </Link>
          <h2 className="text-2xl font-bold text-slate-100">Join the Forge</h2>
          <p className="text-sm text-slate-400 mt-1">
            {role === 'MENTOR'
              ? 'Register as an industry mentor to guide high-impact teams'
              : 'Create your developer profile and find your dream team'}
          </p>
        </div>

        <Card className="border-slate-800">
          {/* Role Selection Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950/80 rounded-xl border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => setRole('USER')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                role === 'USER'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-4 h-4" />
              Developer / Leader
            </button>
            <button
              type="button"
              onClick={() => setRole('MENTOR')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                role === 'MENTOR'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Industry Mentor
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                {error}
              </div>
            )}

            <Input
              label={role === 'MENTOR' ? 'Mentor Full Name' : 'Full Name'}
              name="name"
              icon={User}
              placeholder={role === 'MENTOR' ? 'Dr. Sarah Chen' : 'Ada Lovelace'}
              value={formData.name}
              onChange={handleChange}
              required
            />

            <Input
              label="Email Address"
              name="email"
              type="email"
              icon={Mail}
              placeholder={role === 'MENTOR' ? 'mentor@industry.com' : 'ada@domain.com'}
              value={formData.email}
              onChange={handleChange}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Password"
                name="password"
                type="password"
                icon={Lock}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                icon={Lock}
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <Input
              label={role === 'MENTOR' ? 'Core Areas of Expertise (comma separated)' : 'Technical Skills (comma separated)'}
              name="skills"
              icon={Code}
              placeholder={role === 'MENTOR' ? 'System Design, Microservices, AI/ML, Cloud Architecture' : 'React, Node.js, Python, Docker'}
              value={formData.skills}
              onChange={handleChange}
              helperText={
                role === 'MENTOR'
                  ? 'Matched with hackathon project domains to recommend you to teams'
                  : 'Used by our matching engine to calculate team compatibility'
              }
            />

            {role === 'MENTOR' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Years of Experience / Current Title"
                  name="experience"
                  icon={Briefcase}
                  placeholder="Principal Architect (10+ Yrs)"
                  value={formData.experience}
                  onChange={handleChange}
                />

                <div className="w-full">
                  <label className="block text-sm font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400" />
                    Availability
                  </label>
                  <select
                    name="availability"
                    value={formData.availability}
                    onChange={handleChange}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="AVAILABLE">AVAILABLE (Full Hackathon)</option>
                    <option value="PART_TIME">PART_TIME (Evenings)</option>
                    <option value="WEEKENDS">WEEKENDS (Weekend Only)</option>
                    <option value="ADVISORY">ADVISORY (Asynchronous / QA)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="w-full">
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                {role === 'MENTOR' ? 'Mentorship Bio / Focus Areas' : 'Short Bio / Background'}
              </label>
              <textarea
                name="bio"
                rows="3"
                value={formData.bio}
                onChange={handleChange}
                placeholder={
                  role === 'MENTOR'
                    ? '10+ years architecting scalable cloud systems. Passionate about helping teams with MVP architecture, scalability, and pitch feedback...'
                    : 'Full-stack engineer passionate about decentralized systems and AI agents...'
                }
                className="w-full rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 focus:border-violet-500 p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
              />
            </div>

            <Button
              type="submit"
              variant={role === 'MENTOR' ? 'secondary' : 'primary'}
              size="lg"
              className="w-full mt-2"
              loading={loading}
              icon={UserPlus}
            >
              {role === 'MENTOR' ? 'Register as Mentor' : 'Create Developer Account'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-800 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-violet-400 hover:text-violet-300 font-semibold">
              Sign in &rarr;
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Register;
