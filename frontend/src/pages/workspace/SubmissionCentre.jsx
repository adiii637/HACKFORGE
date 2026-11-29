import React, { useState, useEffect } from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Github,
  Video,
  Presentation,
  Save,
  ExternalLink,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const SubmissionCentre = () => {
  const { teamId } = useParams();
  const { user } = useAuth();
  const { workspace, team } = useOutletContext();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submittingFinal, setSubmittingFinal] = useState(false);

  // Form Fields
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [presentationUrl, setPresentationUrl] = useState('');
  const [deployedUrl, setDeployedUrl] = useState('');
  const [techStack, setTechStack] = useState('');

  const leaderId = team?.leaderId || team?.leader?._id || team?.leader;
  const isLeader =
    leaderId === user?._id ||
    leaderId === user?.id ||
    (leaderId && user?._id && String(leaderId) === String(user._id)) ||
    (leaderId && user?.id && String(leaderId) === String(user.id));

  const fetchSubmission = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/workspaces/${teamId}/submission`);
      const data = res.data?.submission || res.data || {};
      setSubmission(data);
      setProjectTitle(data.projectTitle || workspace?.projectName || '');
      setProjectDescription(data.projectDescription || workspace?.projectDescription || '');
      setRepositoryUrl(data.repositoryUrl || workspace?.githubRepositoryUrl || '');
      setDemoVideoUrl(data.demoVideoUrl || '');
      setPresentationUrl(data.presentationUrl || '');
      setDeployedUrl(data.deployedUrl || '');
      setTechStack(Array.isArray(data.techStack) ? data.techStack.join(', ') : '');
    } catch (err) {
      console.warn('Could not load submission:', err);
      // Fallback defaults from workspace
      setProjectTitle(workspace?.projectName || '');
      setProjectDescription(workspace?.projectDescription || '');
      setRepositoryUrl(workspace?.githubRepositoryUrl || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmission();
  }, [teamId]);

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const stackArray = techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.patch(`/api/workspaces/${teamId}/submission`, {
        projectTitle,
        projectDescription,
        repositoryUrl,
        demoVideoUrl,
        presentationUrl,
        deployedUrl,
        techStack: stackArray,
      });

      if (res.data?.success) {
        toast.success('Submission deliverables saved as draft!');
        setSubmission(res.data.submission);
      } else {
        toast.error(res.data?.message || 'Failed to save deliverables');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving draft');
    } finally {
      setSaving(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!isLeader) {
      toast.error('Only the team leader can officially submit the project.');
      return;
    }

    if (!projectTitle || !projectDescription || !repositoryUrl) {
      toast.error('Please complete all mandatory deliverables before submitting.');
      return;
    }

    if (!window.confirm('Are you sure you want to finalize this submission?')) return;

    setSubmittingFinal(true);
    try {
      const res = await api.post(`/api/workspaces/${teamId}/submission/submit`);
      if (res.data?.success) {
        toast.success('Project officially submitted for hackathon evaluation!');
        setSubmission(res.data.submission);
      } else {
        toast.error(res.data?.message || 'Submission failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit project');
    } finally {
      setSubmittingFinal(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Compiling submission readiness checklist..." size="lg" />;
  }

  // Checklist Validation
  const checklist = [
    { label: 'Project Title & Abstract', complete: !!projectTitle && !!projectDescription },
    { label: 'GitHub Repository URL', complete: !!repositoryUrl },
    { label: 'Demonstration Video URL', complete: !!demoVideoUrl },
    { label: 'Presentation Deck / Slides', complete: !!presentationUrl },
    { label: 'Live Deployment URL', complete: !!deployedUrl },
  ];

  const completedCount = checklist.filter((c) => c.complete).length;
  const isReady = completedCount >= 2 && !!projectTitle && !!repositoryUrl;
  const isSubmitted = submission?.status === 'SUBMITTED';

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="glass rounded-3xl p-8 border border-slate-800 bg-gradient-to-r from-violet-950/30 via-slate-900 to-indigo-950/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Badge
                color={isSubmitted ? 'green' : isReady ? 'purple' : 'yellow'}
                size="md"
              >
                {submission?.status || 'DRAFT'}
              </Badge>
              <span className="text-xs text-slate-400 font-mono">
                Checklist: {completedCount} / {checklist.length} Deliverables Ready
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Final Submission Centre
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Lock in your project repository, presentation slides, and demo links before the judging cutoff.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isSubmitted ? (
              <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                Officially Submitted
              </div>
            ) : (
              <Button
                onClick={handleFinalSubmit}
                variant="primary"
                size="lg"
                icon={Send}
                disabled={!isReady || !isLeader}
                loading={submittingFinal}
              >
                Submit Project Final
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Deliverables Form */}
        <Card className="lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
            <FileText className="w-5 h-5 text-violet-400" />
            Project Submission Dossier
          </h2>

          <form onSubmit={handleSaveDraft} className="space-y-4">
            <Input
              label="Official Project Title *"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g. HackForge: Autonomous Dev Platform"
              required
            />

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Executive Abstract & Solution Summary *
              </label>
              <textarea
                rows="4"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
                placeholder="What challenge does this address and why is your implementation unique?"
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                required
              />
            </div>

            <Input
              label="GitHub Repository Link *"
              icon={Github}
              value={repositoryUrl}
              onChange={(e) => setRepositoryUrl(e.target.value)}
              placeholder="https://github.com/adiii637/HACKFORGE"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Demo Video Link (Loom / YouTube)"
                icon={Video}
                value={demoVideoUrl}
                onChange={(e) => setDemoVideoUrl(e.target.value)}
                placeholder="https://youtu.be/..."
              />

              <Input
                label="Presentation Deck (Slides / Pitch)"
                icon={Presentation}
                value={presentationUrl}
                onChange={(e) => setPresentationUrl(e.target.value)}
                placeholder="https://slides.google.com/..."
              />
            </div>

            <Input
              label="Live Production / Demo URL"
              icon={ExternalLink}
              value={deployedUrl}
              onChange={(e) => setDeployedUrl(e.target.value)}
              placeholder="https://hackforge.dev"
            />

            <Input
              label="Tech Stack Tags"
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="React, Express, Kafka, MongoDB, Tailwind"
            />

            <div className="pt-4 flex items-center justify-between border-t border-slate-800">
              <span className="text-xs text-slate-500 italic">
                * Required before final submission
              </span>
              <Button type="submit" variant="secondary" size="md" icon={Save} loading={saving}>
                Save Deliverables Draft
              </Button>
            </div>
          </form>
        </Card>

        {/* Readiness Checklist */}
        <div className="space-y-6">
          <Card>
            <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              Submission Readiness
            </h3>

            <div className="space-y-3">
              {checklist.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span
                    className={item.complete ? 'text-slate-300' : 'text-slate-500 line-through'}
                  >
                    {item.label}
                  </span>
                  {item.complete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500/80 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            {!isReady && (
              <div className="mt-6 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300/90 leading-relaxed">
                <AlertTriangle className="w-4 h-4 inline mr-1 text-amber-400" />
                Missing deliverables: Add a project title, abstract, and code repository URL to qualify for submission.
              </div>
            )}

            {!isLeader && (
              <div className="mt-4 p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs text-violet-300 leading-relaxed">
                Team leader authorization is required to press the final submit button.
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SubmissionCentre;
