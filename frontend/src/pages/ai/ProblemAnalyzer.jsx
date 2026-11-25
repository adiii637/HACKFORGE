import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, FileText, CheckCircle2, AlertCircle, ArrowRight, Layers } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const ProblemAnalyzer = () => {
  const location = useLocation();
  const initialStatement = location.state?.problemStatement || '';
  const initialConstraints = location.state?.constraints || '';

  const [problemStatement, setProblemStatement] = useState(initialStatement);
  const [constraints, setConstraints] = useState(initialConstraints);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!problemStatement.trim()) {
      toast.error('Please input a problem statement to analyze.');
      return;
    }

    setLoading(true);
    setAnalysis(null);
    try {
      const res = await api.post('/api/ai/analyze-problem', {
        problemStatement: problemStatement.trim(),
        constraints: constraints.trim() || undefined,
      });

      if (res.data?.success && res.data?.analysis) {
        setAnalysis(res.data.analysis);
        toast.success('Problem statement successfully analyzed!');
      } else {
        toast.error(res.data?.message || 'Failed to analyze statement');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error communicating with AI engine');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Input Form */}
      <Card>
        <h2 className="text-lg font-bold text-slate-100 mb-2 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          Problem Statement Analyzer
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          Deconstruct hackathon problem statements into structured requirements, core challenges, and solution blueprints.
        </p>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Problem Statement *
            </label>
            <textarea
              rows="4"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="Paste the problem statement or challenge prompt from the hackathon..."
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Constraints & Requirements (Optional)
            </label>
            <textarea
              rows="2"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="e.g. Must run on mobile; Max latency 100ms; Must use open-source LLMs..."
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
            />
          </div>

          <Button type="submit" variant="primary" size="md" icon={Sparkles} loading={loading}>
            Analyze with AI
          </Button>
        </form>
      </Card>

      {/* Analysis Results Display */}
      {loading && (
        <LoadingSpinner text="Deconstructing problem semantics & generating blueprint..." size="lg" />
      )}

      {analysis && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              Structured Analysis Results
            </h3>
            <Badge color="purple" size="md">
              Gemini Synthesized
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Executive Summary */}
            <Card className="md:col-span-2">
              <h4 className="text-xs uppercase tracking-wider text-violet-400 font-bold mb-2">
                Executive Problem Summary
              </h4>
              <p className="text-sm text-slate-200 leading-relaxed">
                {analysis.problemSummary || analysis.summary}
              </p>
            </Card>

            {/* Target Users */}
            <Card>
              <h4 className="text-xs uppercase tracking-wider text-sky-400 font-bold mb-2">
                Target User Personas
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {(analysis.targetUsers || []).map((u, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Core Challenges */}
            <Card>
              <h4 className="text-xs uppercase tracking-wider text-amber-400 font-bold mb-2">
                Core Engineering Challenges
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {(analysis.coreChallenges || []).map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Proposed Solution */}
            <Card className="md:col-span-2">
              <h4 className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-2">
                Proposed Solution & Architecture
              </h4>
              <p className="text-sm text-slate-200 leading-relaxed mb-4">
                {analysis.proposedSolution}
              </p>

              {analysis.uniqueSellingProposition && (
                <div className="p-3 rounded-xl bg-violet-950/20 border border-violet-500/30 text-xs text-violet-300">
                  <span className="font-semibold block mb-0.5">Unique Selling Proposition (USP):</span>
                  {analysis.uniqueSellingProposition}
                </div>
              )}
            </Card>

            {/* Recommended Features */}
            {analysis.recommendedFeatures && (
              <Card className="md:col-span-2">
                <h4 className="text-xs uppercase tracking-wider text-indigo-400 font-bold mb-3">
                  Recommended MVP Feature Specifications
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {analysis.recommendedFeatures.map((feat, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs"
                    >
                      <h5 className="font-semibold text-slate-200 mb-1">
                        {feat.title || feat.name || `Feature #${i + 1}`}
                      </h5>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        {feat.description || feat}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProblemAnalyzer;
