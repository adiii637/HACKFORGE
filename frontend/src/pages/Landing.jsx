import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Sparkles,
  Users,
  Compass,
  GitBranch,
  ShieldCheck,
  ArrowRight,
  Code2,
  Cpu,
  Layers,
  Award,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showIntro, setShowIntro] = useState(true);

  // Auto-hide intro after 2.5 seconds or allow skipping
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 2400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative overflow-hidden">
      {/* ─── Brief Skippable Opening Animation ─────────────────────────────────── */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 bg-[#090d16] flex flex-col items-center justify-center p-4 cursor-pointer"
            onClick={() => setShowIntro(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="flex flex-col items-center gap-4 text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/50">
                <Zap className="w-9 h-9 text-white fill-white animate-pulse" />
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                HACK<span className="text-violet-400">FORGE</span>
              </h1>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-mono">
                Intelligent Distributed Hackathon Ecosystem
              </p>
            </motion.div>
            <button
              onClick={() => setShowIntro(false)}
              className="absolute bottom-8 text-xs text-slate-500 hover:text-slate-300 font-mono transition-colors"
            >
              Click anywhere or press Esc to skip &rarr;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Background Ambient Glows ───────────────────────────────────────── */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden opacity-40">
        <div className="absolute -top-40 left-1/4 w-[500px] h-[500px] bg-violet-600/30 rounded-full blur-[140px]" />
        <div className="absolute top-20 right-1/4 w-[400px] h-[400px] bg-sky-600/20 rounded-full blur-[120px]" />
      </div>

      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section className="relative pt-20 pb-20 md:pt-32 md:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass border-violet-500/30 text-violet-300 text-xs font-medium mb-8 glow-purple">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Phase 9 Production Release — Powered by 8 Microservices</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-100 max-w-4xl mx-auto leading-[1.1]">
            Forge Champions with{' '}
            <span className="text-gradient">Intelligent AI & Teams</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            From smart matchmaking and real-time collaboration to AI-driven architecture design
            and seamless submission management.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {isAuthenticated ? (
              <Button
                onClick={() => navigate('/dashboard')}
                size="lg"
                icon={ArrowRight}
                className="w-full sm:w-auto"
              >
                Go to Workspace Dashboard
              </Button>
            ) : (
              <>
                <Button
                  onClick={() => navigate('/register')}
                  size="lg"
                  icon={ArrowRight}
                  className="w-full sm:w-auto"
                >
                  Start Hacking Free
                </Button>
                <Button
                  onClick={() => navigate('/hackathons')}
                  variant="secondary"
                  size="lg"
                  icon={Compass}
                  className="w-full sm:w-auto"
                >
                  Explore Hackathons
                </Button>
              </>
            )}
          </div>
        </motion.div>

        {/* ─── Platform Metrics Row ─────────────────────────────────────────── */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {[
            { label: 'Microservices', value: '8 Native' },
            { label: 'Event Streaming', value: 'Kafka KRaft' },
            { label: 'Match Precision', value: '5-Vector' },
            { label: 'Realtime Latency', value: '<15ms' },
          ].map((stat, i) => (
            <div key={i} className="glass rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-slate-100">{stat.value}</div>
              <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Features Grid ───────────────────────────────────────────────────── */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <Badge color="purple" size="md" className="mb-3">
            Architected for Scale
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100">
            Everything your team needs to win
          </h2>
          <p className="mt-4 text-slate-400">
            A complete suite of collaborative engineering tools built specifically for hackathon sprints.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card hover className="flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-6">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 mb-2">
              Weighted Matchmaking
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4 flex-1">
              Algorithms score candidate compatibility using technical skills (43.75%), role match (25%),
              experience, and availability to assemble winning squads.
            </p>
            <div className="text-xs text-violet-400 font-mono">matching-service :5004</div>
          </Card>

          <Card hover className="flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 mb-6">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 mb-2">
              Team Workspaces & Kanban
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4 flex-1">
              Integrated real-time task board, milestones, shared resource repository, and WebSocket team
              chat keep all members synchronized.
            </p>
            <div className="text-xs text-sky-400 font-mono">team-workspace :5003 + chat :5006</div>
          </Card>

          <Card hover className="flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-6">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 mb-2">
              AI Orchestration Studio
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4 flex-1">
              Analyze complex problem statements, synthesize solution roadmaps, generate Mermaid architecture
              diagrams, and apply project tasks directly into your workspace.
            </p>
            <div className="text-xs text-emerald-400 font-mono">ai-orchestration-service :5007</div>
          </Card>
        </div>
      </section>

      {/* ─── Microservices Architecture Banner ─────────────────────────────────── */}
      <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="glass rounded-3xl p-8 sm:p-12 border border-slate-800">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <Badge color="blue" size="md" className="mb-3">
                Distributed Core
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">
                8 Decoupled Microservices, 1 Unified Experience
              </h2>
              <p className="mt-4 text-slate-400 text-sm leading-relaxed">
                HackForge runs on an API Gateway routing to eight specialized microservices:
                Authentication, Hackathons, Workspaces, Matching, Notifications, WebSocket Chat, AI Orchestration, and Integrations.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  'API Gateway (:5000)',
                  'Auth (:5001)',
                  'Hackathons (:5002)',
                  'Workspaces (:5003)',
                  'Matching (:5004)',
                  'Notifications (:5005)',
                  'Chat Socket (:5006)',
                  'AI Engine (:5007)',
                  'Integrations (:5008)',
                ].map((s, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border-slate-700/60 font-mono text-xs text-slate-300 space-y-2">
              <div className="text-slate-500">// Realtime System Telemetry</div>
              <div className="text-emerald-400">&gt; MongoDB Replica Set: CONNECTED</div>
              <div className="text-emerald-400">&gt; Redis Cache Cluster: READY</div>
              <div className="text-emerald-400">&gt; Apache Kafka Event Bus: ONLINE</div>
              <div className="text-violet-400">&gt; AI Provider: Gemini Engine active</div>
              <div className="text-sky-400">&gt; Gateway JWT Authentication: VERIFIED</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
