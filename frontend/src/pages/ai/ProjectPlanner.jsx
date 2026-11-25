import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, Check, Sparkles, CheckCircle2, ArrowRight, Layers } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const ProjectPlanner = () => {
  const location = useLocation();
  const initialTeamId = location.state?.teamId || '';
  const initialDesc = location.state?.projectDescription || '';

  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(initialTeamId);
  const [projectDescription, setProjectDescription] = useState(initialDesc);
  const [techStack, setTechStack] = useState('React, Node.js, Express, MongoDB');
  const [deadline, setDeadline] = useState('');

  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState(null);
  const [applying, setApplying] = useState(false);
  const [appliedResult, setAppliedResult] = useState(null);

  useEffect(() => {
    const fetchUserTeams = async () => {
      try {
        const res = await api.get('/api/teams/my');
        const list = res.data?.teams || [];
        setTeams(list);
        if (!selectedTeamId && list.length > 0) {
          setSelectedTeamId(list[0]._id || list[0].id);
        }
      } catch (err) {
        console.warn('Could not load teams:', err);
      }
    };
    fetchUserTeams();
  }, [selectedTeamId]);

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!selectedTeamId || !projectDescription.trim()) {
      toast.error('Team ID and Project Description are required.');
      return;
    }

    setGenerating(true);
    setPlan(null);
    setAppliedResult(null);

    try {
      const stackArray = techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post('/api/ai/generate-project-plan', {
        teamId: selectedTeamId,
        projectDescription: projectDescription.trim(),
        techStack: stackArray,
        deadline: deadline || undefined,
      });

      if (res.data?.success && res.data?.plan) {
        setPlan(res.data.plan);
        toast.success('Project plan generated! Review and approve below.');
      } else {
        toast.error(res.data?.message || 'Plan generation failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error generating plan');
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyPlan = async () => {
    if (!plan || !selectedTeamId) return;

    setApplying(true);
    try {
      const res = await api.post('/api/ai/apply-project-plan', {
        teamId: selectedTeamId,
        milestones: plan.milestones || [],
        tasks: plan.tasks || [],
      });

      if (res.data?.success) {
        setAppliedResult(res.data.applied);
        toast.success(
          `Plan successfully applied! Created ${res.data.applied?.tasksCreated} tasks and ${res.data.applied?.milestonesCreated} milestones.`
        );
      } else {
        toast.error(res.data?.message || 'Failed to apply plan');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error applying plan to workspace');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Input Form */}
      <Card>
        <h2 className="text-lg font-bold text-slate-100 mb-2 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-violet-400" />
          AI Sprint Planner
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          Synthesize an end-to-end hackathon execution schedule. Review milestones and tasks before applying them directly into your team Kanban workspace.
        </p>

        <form onSubmit={handleGeneratePlan} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Target Team Workspace *
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              required
            >
              {teams.length === 0 ? (
                <option value="">No teams available (Create a team first)</option>
              ) : (
                teams.map((t) => (
                  <option key={t._id || t.id} value={t._id || t.id}>
                    {t.name} ({t._id || t.id})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Project Vision & Scope *
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="What are you building during this hackathon?"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Tech Stack"
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
            />
            <Input
              label="Submission Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <Button type="submit" variant="primary" size="md" icon={Sparkles} loading={generating}>
            Generate Sprint Plan
          </Button>
        </form>
      </Card>

      {/* Plan Review Section */}
      {generating && (
        <LoadingSpinner text="Computing task dependencies & timeline estimation..." size="lg" />
      )}

      {plan && (
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-100">AI Plan Ready for Approval</h3>
              <p className="text-xs text-slate-400 mt-1">
                Generated {(plan.milestones || []).length} Milestones and {(plan.tasks || []).length} Sprint Tasks
              </p>
            </div>

            {appliedResult ? (
              <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Applied to Workspace
              </div>
            ) : (
              <Button
                onClick={handleApplyPlan}
                variant="primary"
                size="md"
                icon={Check}
                loading={applying}
              >
                Approve & Apply to Workspace
              </Button>
            )}
          </div>

          {/* Generated Milestones */}
          <Card>
            <h4 className="text-sm font-bold text-slate-200 mb-4 uppercase tracking-wider text-violet-400">
              Generated Checkpoints / Milestones
            </h4>
            <div className="space-y-3">
              {(plan.milestones || []).map((m, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-200">{m.title}</span>
                    {m.dueDate && <span className="text-[10px] text-slate-500">{m.dueDate}</span>}
                  </div>
                  <p className="text-slate-400 leading-relaxed">{m.description}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Generated Tasks */}
          <Card>
            <h4 className="text-sm font-bold text-slate-200 mb-4 uppercase tracking-wider text-sky-400">
              Generated Kanban Work Items
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(plan.tasks || []).map((t, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-200">{t.title}</span>
                    <Badge color="purple" size="sm">
                      {t.priority || 'MEDIUM'}
                    </Badge>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed mb-2">
                    {t.description}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProjectPlanner;
