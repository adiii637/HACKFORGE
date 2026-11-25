import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Plus, ArrowRight, Shield, Layers, Calendar } from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import toast from 'react-hot-toast';

const MyTeams = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [maxMembers, setMaxMembers] = useState(4);
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathonId, setSelectedHackathonId] = useState('');

  const navigate = useNavigate();

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const [teamsRes, hRes] = await Promise.all([
        api.get('/api/teams/my'),
        api.get('/api/hackathons').catch(() => ({ data: { hackathons: [] } })),
      ]);
      const list = teamsRes.data?.teams || [];
      setTeams(Array.isArray(list) ? list : []);

      const hList = hRes.data?.hackathons || hRes.data || [];
      if (Array.isArray(hList) && hList.length > 0) {
        setHackathons(hList);
        setSelectedHackathonId(hList[0]._id || hList[0].id);
      }
    } catch (err) {
      console.error('Failed to load teams:', err);
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Team name is required');
      return;
    }

    setCreating(true);
    try {
      const skillsArray = requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post('/api/teams', {
        name: name.trim(),
        description: description.trim(),
        requiredSkills: skillsArray,
        maxMembers: Number(maxMembers),
        hackathonId: selectedHackathonId || undefined,
      });

      if (res.data?.success && res.data?.team) {
        toast.success(`Team "${res.data.team.name}" created!`);
        setModalOpen(false);
        setName('');
        setDescription('');
        setRequiredSkills('');
        await fetchTeams();
        navigate(`/dashboard/workspace/${res.data.team._id || res.data.team.id}`);
      } else {
        toast.error(res.data?.message || 'Failed to create team');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating team');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            My Teams & Workspaces
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Access your team collaboration spaces, task boards, and submission centre.
          </p>
        </div>

        <Button
          onClick={() => setModalOpen(true)}
          variant="primary"
          icon={Plus}
          size="md"
        >
          Create New Team
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading your teams..." size="lg" />
      ) : teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Teams Yet"
          description="Form a new squad for an upcoming hackathon or find recruiting teams."
          actionLabel="Create Team"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((t) => {
            const teamId = t._id || t.id;
            return (
              <Card key={teamId} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <Badge color="purple" size="sm">
                      {t.members?.length || 1} / {t.maxMembers || 4} Members
                    </Badge>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {t.status || 'FORMING'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 mb-2">{t.name}</h3>

                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                    {t.description || 'No description provided.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {(t.requiredSkills || []).map((s, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <Link to={`/dashboard/workspace/${teamId}`}>
                  <Button variant="primary" size="sm" className="w-full" icon={ArrowRight}>
                    Open Workspace
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Team Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Form a New Hackathon Team"
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <Input
            label="Team Name"
            placeholder="e.g. Neural Forge"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          {hackathons.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Target Hackathon
              </label>
              <select
                value={selectedHackathonId}
                onChange={(e) => setSelectedHackathonId(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              >
                {hackathons.map((h) => (
                  <option key={h._id || h.id} value={h._id || h.id}>
                    {h.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Mission / Project Vision
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="What are you building? What challenge are you targeting?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Input
            label="Required Skills (comma separated)"
            placeholder="React, PyTorch, Node.js, UI/UX"
            value={requiredSkills}
            onChange={(e) => setRequiredSkills(e.target.value)}
            helperText="Helps other hackers find your team via intelligent matching"
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Maximum Team Size
            </label>
            <select
              value={maxMembers}
              onChange={(e) => setMaxMembers(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
            >
              <option value="2">2 Members</option>
              <option value="3">3 Members</option>
              <option value="4">4 Members</option>
              <option value="5">5 Members</option>
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              Create Team & Workspace
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MyTeams;
