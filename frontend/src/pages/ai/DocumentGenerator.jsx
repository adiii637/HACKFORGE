import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FileText, Sparkles, Copy, Check, Download, Layers, BookOpen, MonitorPlay, Presentation } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const docTypes = [
  { id: 'abstract', name: 'Executive Abstract', endpoint: '/api/ai/generate-abstract', icon: FileText },
  { id: 'readme', name: 'GitHub README.md', endpoint: '/api/ai/generate-readme', icon: BookOpen },
  { id: 'docs', name: 'Technical Docs', endpoint: '/api/ai/generate-docs', icon: Layers },
  { id: 'presentation', name: 'Presentation Deck (PPTX Content)', endpoint: '/api/ai/generate-presentation', icon: Presentation },
  { id: 'demo-script', name: 'Judge Demo Script', endpoint: '/api/ai/generate-demo-script', icon: MonitorPlay },
];

const DocumentGenerator = () => {
  const location = useLocation();
  const initialTeamId = location.state?.teamId || '';

  const [selectedType, setSelectedType] = useState('abstract');
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(initialTeamId);
  const [projectDescription, setProjectDescription] = useState('A distributed hackathon platform with real-time workspaces and AI agents.');
  const [techStack, setTechStack] = useState('React, Express, Kafka, MongoDB');
  const [additionalContext, setAdditionalContext] = useState('');

  const [generating, setGenerating] = useState(false);
  const [resultContent, setResultContent] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchTeams = async () => {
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
    fetchTeams();
  }, [selectedTeamId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setResultContent('');

    const targetDoc = docTypes.find((d) => d.id === selectedType);
    if (!targetDoc) return;

    try {
      const res = await api.post(targetDoc.endpoint, {
        teamId: selectedTeamId || undefined,
        projectDescription,
        techStack: techStack.split(',').map((s) => s.trim()).filter(Boolean),
        context: additionalContext,
      });

      if (res.data?.success && res.data?.content) {
        setResultContent(res.data.content);
        toast.success(`${targetDoc.name} synthesized!`);
      } else {
        toast.error(res.data?.message || 'Failed to generate document');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error from AI service');
    } finally {
      setGenerating(false);
    }
  };

  const copyContent = () => {
    if (!resultContent) return;
    navigator.clipboard.writeText(resultContent);
    setCopied(true);
    toast.success('Document copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMarkdown = () => {
    if (!resultContent) return;
    const blob = new Blob([resultContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedType}-hackforge.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Type Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {docTypes.map((doc) => {
          const Icon = doc.icon;
          const isSelected = selectedType === doc.id;
          return (
            <button
              key={doc.id}
              onClick={() => setSelectedType(doc.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                  : 'glass text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{doc.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <Card className="lg:col-span-1">
          <h3 className="text-base font-bold text-slate-100 mb-4">
            Synthesis Parameters
          </h3>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Attach Team Workspace (Optional)
              </label>
              <select
                value={selectedTeamId}
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
              >
                <option value="">None / Standalone Generation</option>
                {teams.map((t) => (
                  <option key={t._id || t.id} value={t._id || t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Project Scope / Abstract *
              </label>
              <textarea
                rows="3"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                required
              />
            </div>

            <Input
              label="Tech Stack"
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              className="text-xs"
            />

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Additional Notes / Target Tone
              </label>
              <textarea
                rows="2"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
                placeholder="e.g. Focus on scalability, Kafka architecture, 3-minute pitch..."
                value={additionalContext}
                onChange={(e) => setAdditionalContext(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full"
              icon={Sparkles}
              loading={generating}
            >
              Generate Deliverable
            </Button>
          </form>
        </Card>

        {/* Preview / Results */}
        <Card className="lg:col-span-2 flex flex-col min-h-[500px]">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-400" />
              Generated Deliverable Preview
            </h3>

            {resultContent && (
              <div className="flex items-center gap-2">
                <Button onClick={copyContent} variant="ghost" size="sm" icon={copied ? Check : Copy}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button onClick={downloadMarkdown} variant="secondary" size="sm" icon={Download}>
                  Download .md
                </Button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {generating ? (
              <LoadingSpinner text="Drafting professional project artifact..." size="lg" />
            ) : !resultContent ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                <FileText className="w-12 h-12 mb-3 text-slate-600" />
                <p className="text-sm font-medium text-slate-400">Ready to Generate</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Choose a deliverable type and provide project details to synthesize presentation slides, READMEs, or pitch abstracts.
                </p>
              </div>
            ) : (
              <div className="prose prose-invert prose-sm max-w-none p-2 text-slate-200">
                <ReactMarkdown>{resultContent}</ReactMarkdown>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DocumentGenerator;
