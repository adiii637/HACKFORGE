import React, { useState, useEffect } from 'react';
import { useParams, useOutletContext, Link } from 'react-router-dom';
import {
  Layers,
  Github,
  CheckCircle2,
  Clock,
  Sparkles,
  Edit2,
  Save,
  BarChart2,
} from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const WorkspaceOverview = () => {
  const { teamId } = useParams();
  const { workspace, setWorkspace } = useOutletContext();

  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  // Form edit state
  const [projectName, setProjectName] = useState(workspace?.projectName || '');
  const [projectDescription, setProjectDescription] = useState(
    workspace?.projectDescription || ''
  );
  const [techStack, setTechStack] = useState(
    Array.isArray(workspace?.techStack) ? workspace.techStack.join(', ') : ''
  );
  const [githubUrl, setGithubUrl] = useState(workspace?.githubRepositoryUrl || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProgress = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/workspaces/${teamId}/progress`);
        if (res.data?.success && res.data?.progress) {
          setProgress(res.data.progress);
        } else if (res.data) {
          setProgress(res.data);
        }
      } catch (err) {
        console.warn('Could not load progress metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, [teamId]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const stackArray = techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.patch(`/api/workspaces/${teamId}`, {
        projectName,
        projectDescription,
        techStack: stackArray,
        githubRepositoryUrl: githubUrl,
      });

      if (res.data?.success && res.data?.workspace) {
        setWorkspace(res.data.workspace);
        setEditing(false);
        toast.success('Workspace updated successfully!');
      } else {
        toast.error(res.data?.message || 'Update failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating workspace');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <BarChart2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">
              {progress?.completionPercentage ?? 0}%
            </div>
            <div className="text-xs text-slate-400">Overall Sprint Progress</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">
              {progress?.completedTasks ?? progress?.tasks?.done ?? 0}
            </div>
            <div className="text-xs text-slate-400">Completed Tasks</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">
              {progress?.totalTasks ?? progress?.pendingTasks ?? 0}
            </div>
            <div className="text-xs text-slate-400">Total Work Items</div>
          </div>
        </Card>

        <Card hover className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">
              {progress?.completedMilestones ?? progress?.milestones?.completed ?? 0} / {progress?.totalMilestones ?? progress?.milestones?.total ?? 0}
            </div>
            <div className="text-xs text-slate-400">Milestones Reached</div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Information */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-violet-400" />
              Project Blueprint
            </h2>
            <Button
              onClick={() => setEditing(!editing)}
              variant="ghost"
              size="sm"
              icon={Edit2}
            >
              {editing ? 'Cancel' : 'Edit Blueprint'}
            </Button>
          </div>

          {editing ? (
            <form onSubmit={handleUpdate} className="space-y-4">
              <Input
                label="Project Name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required
              />

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Project Description & Vision
                </label>
                <textarea
                  rows="4"
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                />
              </div>

              <Input
                label="Tech Stack (comma separated)"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="React, Express, PyTorch, MongoDB"
              />

              <Input
                label="GitHub Repository URL"
                icon={Github}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
              />

              <Button type="submit" variant="primary" size="md" icon={Save} loading={saving}>
                Save Blueprint
              </Button>
            </form>
          ) : (
            <div className="space-y-4 text-sm">
              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider block mb-1">
                  Description
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {workspace?.projectDescription || 'No detailed description set yet.'}
                </p>
              </div>

              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider block mb-2">
                  Technologies Deployed
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(workspace?.techStack || []).length === 0 ? (
                    <span className="text-slate-500 text-xs italic">No tech stack specified</span>
                  ) : (
                    workspace.techStack.map((tech, i) => (
                      <Badge key={i} color="purple" size="sm">
                        {tech}
                      </Badge>
                    ))
                  )}
                </div>
              </div>

              {workspace?.githubRepositoryUrl && (
                <div className="pt-4 border-t border-slate-800">
                  <a
                    href={workspace.githubRepositoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs text-sky-400 hover:text-sky-300 font-mono"
                  >
                    <Github className="w-4 h-4" />
                    {workspace.githubRepositoryUrl}
                  </a>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Quick Launch Panel */}
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              AI Studio Actions
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Accelerate your hackathon sprint by running AI workflows directly for this team.
            </p>
            <div className="space-y-2">
              <Link
                to="/dashboard/ai/plan"
                state={{ teamId, projectDescription: workspace?.projectDescription }}
                className="block"
              >
                <Button variant="secondary" size="sm" className="w-full justify-start text-xs">
                  Generate AI Project Plan & Tasks
                </Button>
              </Link>
              <Link
                to="/dashboard/ai/architecture"
                state={{
                  projectName: workspace?.projectName,
                  techStack: workspace?.techStack,
                }}
                className="block"
              >
                <Button variant="secondary" size="sm" className="w-full justify-start text-xs">
                  Generate Mermaid Architecture
                </Button>
              </Link>
              <Link
                to="/dashboard/ai/documents"
                state={{ teamId }}
                className="block"
              >
                <Button variant="secondary" size="sm" className="w-full justify-start text-xs">
                  Generate Project Documentation
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceOverview;
