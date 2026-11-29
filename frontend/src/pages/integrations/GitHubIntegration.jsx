import React, { useState, useEffect } from 'react';
import { GitBranch, Github, ExternalLink, Unlink, Star, GitCommit, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const GitHubIntegration = () => {
  const { user } = useAuth();
  const [repositories, setRepositories] = useState([]);
  const [activity, setActivity] = useState(null);
  const [skills, setSkills] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [githubUsername, setGithubUsername] = useState('');

  const fetchGitHubData = async () => {
    setLoading(true);
    try {
      const [repoRes, actRes] = await Promise.all([
        api.get('/api/integrations/github/repositories').catch(() => ({ data: { connected: false } })),
        api.get('/api/integrations/github/activity').catch(() => ({ data: { activity: null } })),
      ]);

      if (repoRes.data?.connected || Array.isArray(repoRes.data?.repositories)) {
        setConnected(true);
        setGithubUsername(repoRes.data?.githubUsername || actRes.data?.githubUsername || '');
        setRepositories(Array.isArray(repoRes.data?.repositories) ? repoRes.data.repositories : []);
        setActivity(actRes.data?.activity || null);
      } else {
        setConnected(false);
        setGithubUsername('');
      }

      // Check skill evidence
      const uId = user?._id || user?.id;
      if (uId) {
        const skillRes = await api.get(`/api/integrations/github/skills/${uId}`).catch(() => null);
        if (skillRes?.data?.skills && Array.isArray(skillRes.data.skills)) {
          setSkills(skillRes.data.skills);
        } else if (skillRes?.data?.verifiedSkills && Array.isArray(skillRes.data.verifiedSkills)) {
          setSkills(skillRes.data.verifiedSkills);
        }
      }
    } catch (err) {
      console.warn('GitHub integration fetch status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGitHubData();

    // Listen for OAuth completion message from popup window
    const handleMessage = (event) => {
      if (event.data?.type === 'GITHUB_CONNECTED') {
        toast.success('GitHub account connected successfully!');
        fetchGitHubData();
      } else if (event.data?.type === 'GITHUB_ERROR') {
        toast.error(event.data?.error || 'GitHub connection failed');
      }
    };
    window.addEventListener('message', handleMessage);

    // Check query params if redirected directly
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected') === 'true') {
      toast.success('GitHub account connected successfully!');
      fetchGitHubData();
    } else if (params.get('error')) {
      toast.error(decodeURIComponent(params.get('error')));
    }

    return () => window.removeEventListener('message', handleMessage);
  }, [user]);

  const handleConnect = async () => {
    try {
      const res = await api.get('/api/integrations/github/connect');
      const oauthUrl = res.data?.url || res.data?.authorizationUrl;
      if (oauthUrl) {
        window.open(oauthUrl, '_blank', 'width=600,height=700');
        toast('Complete authorization in the opened GitHub window.');
        // Poll for connection status after a few seconds
        setTimeout(() => fetchGitHubData(), 5000);
      } else {
        toast.error('OAuth connection endpoint unavailable.');
      }
    } catch (err) {
      toast.error('Failed to initiate GitHub OAuth flow.');
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect GitHub account from HackForge?')) return;
    try {
      await api.delete('/api/integrations/github/disconnect');
      setConnected(false);
      setRepositories([]);
      setActivity(null);
      setSkills(null);
      toast.success('GitHub disconnected successfully.');
    } catch (err) {
      toast.error('Failed to disconnect GitHub.');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Querying GitHub OAuth status & repo trees..." size="lg" />;
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="glass rounded-3xl p-8 border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-950 to-indigo-950/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white">
              <Github className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-slate-100">GitHub Integration</h1>
                <Badge color={connected ? 'green' : 'default'} size="sm">
                  {connected ? (githubUsername ? `@${githubUsername}` : 'Connected') : 'Not Linked'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400">
                Synchronize commit activity, verify repository skill evidence, and link workspaces.
              </p>
            </div>
          </div>

          <div>
            {connected ? (
              <Button
                onClick={handleDisconnect}
                variant="outline"
                size="md"
                icon={Unlink}
                className="text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
              >
                Disconnect GitHub
              </Button>
            ) : (
              <Button onClick={handleConnect} variant="primary" size="md" icon={Github}>
                Connect GitHub Account
              </Button>
            )}
          </div>
        </div>
      </div>

      {connected ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Repositories Column */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-violet-400" />
              Connected Repositories ({repositories.length})
            </h2>

            {repositories.length === 0 ? (
              <Card className="text-center py-8 text-xs text-slate-500">
                No active repositories found for this account.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {repositories.map((repo, i) => (
                  <Card key={i} hover className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="text-sm font-bold text-slate-100 truncate">
                          {repo.name}
                        </h4>
                        <div className="flex items-center gap-1 text-[11px] text-amber-400">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{repo.stargazers_count || repo.stars || 0}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                        {repo.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-[11px] text-slate-400">
                      <span className="font-mono text-violet-300">
                        {repo.language || 'Code'}
                      </span>
                      <a
                        href={repo.html_url || repo.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View
                      </a>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Skill Evidence & Activity */}
          <div className="space-y-6">
            <Card>
              <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Verified Skill Evidence
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Extracted from your public repositories to validate candidate proficiency.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {skills && Array.isArray(skills) ? (
                  skills.map((s, i) => (
                    <Badge key={i} color="purple" size="sm">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    Analysis in progress based on commit history.
                  </span>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-sky-400" />
                Recent Activity & Contributions
              </h3>
              {Array.isArray(activity) && activity.length > 0 ? (
                <div className="space-y-3">
                  {activity.slice(0, 5).map((act, i) => (
                    <div key={i} className="text-xs border-b border-slate-800 pb-2">
                      <span className="text-slate-200 font-medium block truncate">
                        {act.repo || act.type || 'Repository commit'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {act.date ? new Date(act.date).toLocaleDateString() : 'Recent push'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : activity && typeof activity === 'object' && (activity.recentCommits != null || activity.pullRequestsCount != null) ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center pb-3 border-b border-slate-800">
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-base font-bold text-violet-400">{activity.recentCommits ?? 0}</div>
                      <div className="text-[10px] text-slate-400">Commits</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-base font-bold text-sky-400">{activity.pullRequestsCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400">PRs</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-base font-bold text-emerald-400">{activity.codeReviewsCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400">Reviews</div>
                    </div>
                  </div>
                  {Array.isArray(activity.topLanguages) && activity.topLanguages.length > 0 && (
                    <div className="pt-1">
                      <span className="text-[11px] text-slate-400 block mb-1.5">Top Languages:</span>
                      <div className="flex flex-wrap gap-1">
                        {activity.topLanguages.map((lang, idx) => (
                          <Badge key={idx} color="indigo" size="sm">
                            {lang}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {activity.lastActive && (
                    <div className="text-[11px] text-slate-500 pt-1">
                      Last active: {new Date(activity.lastActive).toLocaleDateString()}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic py-2">
                  No recent commit activity recorded yet.
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <Card className="text-center py-16 max-w-xl mx-auto">
          <Github className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-100 mb-2">Connect with GitHub</h2>
          <p className="text-sm text-slate-400 mb-8 max-w-md mx-auto leading-relaxed">
            Link your GitHub account to import repositories into workspaces, verify your skills with code evidence, and track team commits.
          </p>
          <Button onClick={handleConnect} variant="primary" size="lg" icon={Github}>
            Authorize GitHub Connection
          </Button>
        </Card>
      )}
    </div>
  );
};

class GitHubIntegrationErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('GitHubIntegration error boundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="text-center py-16 max-w-xl mx-auto border-rose-500/30">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-100 mb-2">Failed to Render GitHub Integration</h2>
          <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">
            An unexpected error occurred while displaying GitHub information.
          </p>
          <Button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
            variant="primary"
          >
            Reload Page
          </Button>
        </Card>
      );
    }
    return this.props.children;
  }
}

const GitHubIntegrationWithBoundary = (props) => (
  <GitHubIntegrationErrorBoundary>
    <GitHubIntegration {...props} />
  </GitHubIntegrationErrorBoundary>
);

export default GitHubIntegrationWithBoundary;
