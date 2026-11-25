import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Cpu, Sparkles, Copy, Check, Download, Layers } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const ArchitectureGenerator = () => {
  const location = useLocation();
  const initialName = location.state?.projectName || '';
  const initialStack = Array.isArray(location.state?.techStack)
    ? location.state.techStack.join(', ')
    : '';

  const [projectName, setProjectName] = useState(initialName || 'HackForge Platform');
  const [problemStatement, setProblemStatement] = useState(
    'Distributed hackathon team formation and sprint execution platform.'
  );
  const [techStack, setTechStack] = useState(
    initialStack || 'React, Express, MongoDB, Redis, Apache Kafka, Socket.IO'
  );

  const [loading, setLoading] = useState(false);
  const [architecture, setArchitecture] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setArchitecture(null);

    try {
      const stackArray = techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post('/api/ai/generate-architecture', {
        projectName,
        problemStatement,
        techStack: stackArray,
      });

      if (res.data?.success && res.data?.architecture) {
        setArchitecture(res.data.architecture);
        toast.success('Architecture diagram generated!');
      } else {
        toast.error(res.data?.message || 'Architecture generation failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error communicating with AI engine');
    } finally {
      setLoading(false);
    }
  };

  const copyMermaid = () => {
    if (!architecture?.mermaidDiagram) return;
    navigator.clipboard.writeText(architecture.mermaidDiagram);
    setCopied(true);
    toast.success('Mermaid code copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      <Card>
        <h2 className="text-lg font-bold text-slate-100 mb-2 flex items-center gap-2">
          <Cpu className="w-5 h-5 text-violet-400" />
          System Architecture Generator
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          Generate clean, production-grade Mermaid architecture flowcharts for your project documentation and pitch decks.
        </p>

        <form onSubmit={handleGenerate} className="space-y-4">
          <Input
            label="Project Name *"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              System Context / Problem Statement
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
            />
          </div>

          <Input
            label="Target Tech Stack"
            value={techStack}
            onChange={(e) => setTechStack(e.target.value)}
            helperText="e.g. React, Express, Kafka, PostgreSQL, Docker"
          />

          <Button type="submit" variant="primary" size="md" icon={Sparkles} loading={loading}>
            Generate Architecture
          </Button>
        </form>
      </Card>

      {loading && (
        <LoadingSpinner text="Synthesizing distributed component topography..." size="lg" />
      )}

      {architecture && (
        <div className="space-y-6">
          {/* Mermaid Code Box */}
          <Card className="relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-violet-400" />
                Mermaid Flowchart Specification
              </h3>

              <Button onClick={copyMermaid} variant="secondary" size="sm" icon={copied ? Check : Copy}>
                {copied ? 'Copied' : 'Copy Mermaid Code'}
              </Button>
            </div>

            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 text-xs text-sky-300 font-mono overflow-x-auto leading-relaxed">
              {architecture.mermaidDiagram}
            </pre>
          </Card>

          {/* Component Breakdown */}
          {architecture.components && (
            <Card>
              <h3 className="text-sm font-bold text-slate-200 mb-4 uppercase tracking-wider text-emerald-400">
                Architectural Components & Responsibilities
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {architecture.components.map((comp, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                    <h4 className="font-bold text-slate-100 mb-1">{comp.name}</h4>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      {comp.description || comp.responsibility}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default ArchitectureGenerator;
