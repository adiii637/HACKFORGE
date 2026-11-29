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
  MessageSquare,
  Trophy,
  Brain,
  Rocket,
  ChevronDown,
  Github,
  Target,
  BookOpen,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';

/* ─── Broed-Inspired Intro Animation ─────────────────────────────────────── */
const IntroAnimation = ({ onComplete }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 600),
      setTimeout(() => setPhase(3), 1200),
      setTimeout(() => setPhase(4), 2000),
      setTimeout(() => onComplete(), 3000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onComplete(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onComplete]);

  const letterVariants = {
    hidden: { y: 120, opacity: 0, rotateX: -90 },
    visible: (i) => ({
      y: 0,
      opacity: 1,
      rotateX: 0,
      transition: {
        delay: i * 0.06,
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      },
    }),
  };

  const hackLetters = 'HACK'.split('');
  const forgeLetters = 'FORGE'.split('');

  return (
    <motion.div
      className="fixed inset-0 z-50 cursor-pointer overflow-hidden"
      onClick={onComplete}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Animated gradient background */}
      <motion.div
        className="absolute inset-0"
        initial={{ background: 'linear-gradient(135deg, #0f0a2e 0%, #1a0533 50%, #0d1b3e 100%)' }}
        animate={{
          background: phase >= 2
            ? 'linear-gradient(135deg, #1e0a4a 0%, #2d1065 30%, #0c2461 60%, #0a1628 100%)'
            : 'linear-gradient(135deg, #0f0a2e 0%, #1a0533 50%, #0d1b3e 100%)',
        }}
        transition={{ duration: 1.5 }}
      />

      {/* Floating orbs */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full blur-[180px]"
        initial={{ x: '-30%', y: '-30%', opacity: 0 }}
        animate={{
          x: phase >= 1 ? '10%' : '-30%',
          y: phase >= 1 ? '10%' : '-30%',
          opacity: phase >= 1 ? 0.6 : 0,
        }}
        transition={{ duration: 2, ease: 'easeOut' }}
        style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[150px]"
        initial={{ right: '-20%', bottom: '-20%', opacity: 0 }}
        animate={{
          right: phase >= 1 ? '5%' : '-20%',
          bottom: phase >= 1 ? '5%' : '-20%',
          opacity: phase >= 1 ? 0.5 : 0,
        }}
        transition={{ duration: 2, ease: 'easeOut', delay: 0.3 }}
        style={{ background: 'radial-gradient(circle, #3b82f6 0%, transparent 70%)' }}
      />
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[120px]"
        initial={{ left: '50%', top: '60%', opacity: 0 }}
        animate={{
          opacity: phase >= 2 ? 0.4 : 0,
        }}
        transition={{ duration: 1.5 }}
        style={{ background: 'radial-gradient(circle, #06b6d4 0%, transparent 70%)' }}
      />

      {/* Center content */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full">
        {/* Main title reveal */}
        <div className="flex items-baseline gap-1 perspective-[1000px]">
          {hackLetters.map((letter, i) => (
            <motion.span
              key={`h-${i}`}
              custom={i}
              variants={letterVariants}
              initial="hidden"
              animate={phase >= 1 ? 'visible' : 'hidden'}
              className="text-7xl sm:text-8xl md:text-9xl font-black text-white tracking-tighter select-none"
              style={{ display: 'inline-block', fontFamily: "'Inter', sans-serif" }}
            >
              {letter}
            </motion.span>
          ))}
          {forgeLetters.map((letter, i) => (
            <motion.span
              key={`f-${i}`}
              custom={i + hackLetters.length}
              variants={letterVariants}
              initial="hidden"
              animate={phase >= 1 ? 'visible' : 'hidden'}
              className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter select-none"
              style={{
                display: 'inline-block',
                fontFamily: "'Inter', sans-serif",
                background: 'linear-gradient(135deg, #a78bfa, #38bdf8, #34d399)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {letter}
            </motion.span>
          ))}
        </div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="mt-6 text-lg sm:text-xl text-slate-300 tracking-[0.3em] uppercase font-light"
        >
          Where Ideas Become Reality
        </motion.p>

        {/* Animated line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={phase >= 3 ? { scaleX: 1 } : {}}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 h-[2px] w-32 origin-center"
          style={{ background: 'linear-gradient(90deg, #7c3aed, #38bdf8, #34d399)' }}
        />

        {/* Skip hint */}
        <motion.span
          initial={{ opacity: 0 }}
          animate={phase >= 2 ? { opacity: 0.5 } : {}}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="absolute bottom-10 text-xs text-slate-400 tracking-widest uppercase"
        >
          Click anywhere or press Esc to skip
        </motion.span>
      </div>
    </motion.div>
  );
};

/* ─── FAQ Accordion Item ─────────────────────────────────────────────────── */
const FAQItem = ({ question, answer, isOpen, onClick }) => (
  <div
    className="border border-slate-800/80 rounded-2xl overflow-hidden transition-all duration-300 hover:border-violet-500/30"
    style={{ background: 'rgba(15, 23, 42, 0.5)' }}
  >
    <button
      onClick={onClick}
      className="w-full text-left px-6 py-5 flex items-center justify-between gap-4"
    >
      <span className="text-sm font-semibold text-slate-100">{question}</span>
      <ChevronDown
        className={`w-5 h-5 text-violet-400 transition-transform duration-300 flex-shrink-0 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <p className="px-6 pb-5 text-sm text-slate-400 leading-relaxed">{answer}</p>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

/* ─── Feature Card ───────────────────────────────────────────────────────── */
const FeatureCard = ({ icon: Icon, title, description, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
  >
    <Card hover className="flex flex-col h-full group">
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-transform group-hover:scale-110 ${color}`}
      >
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-slate-100 mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed flex-1">{description}</p>
    </Card>
  </motion.div>
);

/* ─── Main Landing Component ─────────────────────────────────────────────── */
const Landing = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showIntro, setShowIntro] = useState(true);
  const [openFAQ, setOpenFAQ] = useState(null);

  const features = [
    {
      icon: Users,
      title: 'Smart Team Matching',
      description:
        'Find the perfect teammates using AI-powered matching that considers skills, experience, availability, and role preferences.',
      color: 'bg-violet-600/20 border border-violet-500/30 text-violet-400',
    },
    {
      icon: Layers,
      title: 'Team Workspaces',
      description:
        'Collaborate in real-time with Kanban boards, milestones, shared resources, and built-in team chat — everything in one place.',
      color: 'bg-sky-600/20 border border-sky-500/30 text-sky-400',
    },
    {
      icon: Brain,
      title: 'AI Project Studio',
      description:
        'Generate project plans, architecture diagrams, and task breakdowns with AI — then apply them directly to your workspace.',
      color: 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-400',
    },
    {
      icon: Github,
      title: 'GitHub Integration',
      description:
        'Connect your GitHub account to verify skills, import repositories, and sync commit activity with your team workspace.',
      color: 'bg-slate-600/20 border border-slate-500/30 text-slate-300',
    },
    {
      icon: MessageSquare,
      title: 'Mentor Network',
      description:
        'Connect with experienced mentors who can guide your hackathon journey. Chat in real-time and get expert advice when you need it.',
      color: 'bg-amber-600/20 border border-amber-500/30 text-amber-400',
    },
    {
      icon: Trophy,
      title: 'Submission Centre',
      description:
        'Submit your projects with descriptions, demo links, and repositories. Track your submissions across multiple hackathons.',
      color: 'bg-rose-600/20 border border-rose-500/30 text-rose-400',
    },
  ];

  const faqs = [
    {
      question: 'What is HackForge?',
      answer:
        'HackForge is an intelligent hackathon platform that helps developers discover hackathons, find teammates, collaborate in real-time, and submit projects — all in one place.',
    },
    {
      question: 'How does the AI team matching work?',
      answer:
        'Our matching algorithm analyzes your skills, experience level, role preferences, and availability to recommend the best teammates for you. You can also manually discover and invite developers.',
    },
    {
      question: 'Can I connect my GitHub account?',
      answer:
        'Yes! Connecting GitHub lets HackForge verify your programming skills, import your repositories, and display your contribution activity — giving your profile more credibility.',
    },
    {
      question: 'What can the AI Studio do?',
      answer:
        'The AI Studio can analyze problem statements, generate solution roadmaps, create architecture diagrams, and produce task breakdowns that you can apply directly to your team workspace.',
    },
    {
      question: 'How do mentors work on HackForge?',
      answer:
        'Experienced professionals can register as mentors. Hackathon participants can discover mentors, send connection requests, and chat in real-time to get guidance during their projects.',
    },
    {
      question: 'Is HackForge free to use?',
      answer:
        'Yes, HackForge is completely free for hackathon participants. Create an account, join hackathons, build teams, and submit projects at no cost.',
    },
    {
      question: 'How do team workspaces work?',
      answer:
        'Each team gets a dedicated workspace with a Kanban board for task management, milestone tracking, shared resources, real-time team chat, and a project blueprint editor.',
    },
    {
      question: 'Can I participate in multiple hackathons?',
      answer:
        'Absolutely! You can join multiple hackathons, create or join different teams, and manage all your projects from a single dashboard.',
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* ─── Broed-Style Intro Animation ─────────────────────────────────────── */}
      <AnimatePresence>
        {showIntro && <IntroAnimation onComplete={() => setShowIntro(false)} />}
      </AnimatePresence>

      {/* ─── Background Ambient Glows (brighter) ────────────────────────────── */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[800px] pointer-events-none overflow-hidden">
        <div className="absolute -top-20 left-1/4 w-[600px] h-[600px] bg-violet-600/25 rounded-full blur-[160px] animate-pulse-slow" />
        <div className="absolute top-40 right-1/4 w-[500px] h-[500px] bg-sky-600/20 rounded-full blur-[140px] animate-pulse-slow" />
        <div className="absolute top-60 left-1/2 w-[400px] h-[400px] bg-emerald-600/10 rounded-full blur-[120px]" />
      </div>

      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section className="relative pt-20 pb-20 md:pt-32 md:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border-violet-500/30 text-violet-300 text-xs font-medium mb-8 glow-purple">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Smartest Way to Win Hackathons</span>
            <Rocket className="w-3.5 h-3.5" />
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-100 max-w-4xl mx-auto leading-[1.1]">
            Forge Champions with{' '}
            <span className="text-gradient">Intelligent AI & Teams</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            From smart matchmaking and real-time collaboration to AI-driven project planning and
            seamless submission management.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {isAuthenticated ? (
              <Button
                onClick={() => navigate('/dashboard')}
                size="lg"
                icon={ArrowRight}
                className="w-full sm:w-auto"
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button
                  onClick={() => navigate('/register')}
                  size="lg"
                  icon={ArrowRight}
                  className="w-full sm:w-auto"
                >
                  Start Exploring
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

        {/* ─── Platform Stats Row (user-friendly) ────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
        >
          {[
            { label: 'AI-Powered Matching', value: 'Smart', icon: '🧠' },
            { label: 'Real-time Collaboration', value: 'Live', icon: '⚡' },
            { label: 'Team Workspaces', value: 'Full', icon: '🚀' },
            { label: 'Project Submissions', value: 'Easy', icon: '🏆' },
          ].map((stat, i) => (
            <div key={i} className="glass rounded-xl p-4 text-center hover:border-violet-500/30 transition-all duration-300">
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-xl font-bold text-slate-100">{stat.value}</div>
              <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ─── Features Grid ───────────────────────────────────────────────────── */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <Badge color="purple" size="md" className="mb-3">
            Platform Features
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100">
            Everything your team needs to win
          </h2>
          <p className="mt-4 text-slate-400">
            A complete suite of tools built to help you discover, collaborate, and ship winning hackathon projects.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <FeatureCard key={i} {...feature} delay={i * 0.1} />
          ))}
        </div>
      </section>

      {/* ─── How It Works ────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-3xl p-8 sm:p-12 border border-slate-800 overflow-hidden relative"
        >
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-violet-600/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="text-center mb-12 relative z-10">
            <Badge color="blue" size="md" className="mb-3">
              How It Works
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">
              From Discovery to Winning — In 4 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {[
              {
                step: '01',
                title: 'Discover Hackathons',
                desc: 'Browse and join hackathons that match your interests and skill level.',
                icon: Compass,
                color: 'text-violet-400',
              },
              {
                step: '02',
                title: 'Build Your Team',
                desc: 'Find teammates through AI matching or invite developers directly.',
                icon: Users,
                color: 'text-sky-400',
              },
              {
                step: '03',
                title: 'Collaborate & Build',
                desc: 'Work together with Kanban boards, chat, AI tools, and shared resources.',
                icon: Layers,
                color: 'text-emerald-400',
              },
              {
                step: '04',
                title: 'Submit & Shine',
                desc: 'Submit your project with demos and repos. Track your hackathon portfolio.',
                icon: Trophy,
                color: 'text-amber-400',
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="text-center group"
              >
                <div className="w-14 h-14 rounded-2xl glass border-slate-700/60 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <item.icon className={`w-7 h-7 ${item.color}`} />
                </div>
                <div className="text-xs font-bold text-violet-400 tracking-widest mb-2">
                  STEP {item.step}
                </div>
                <h3 className="text-base font-bold text-slate-100 mb-1">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ─── FAQ Section ─────────────────────────────────────────────────────── */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <Badge color="purple" size="md" className="mb-3">
            Got Questions?
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-slate-400">
            Everything you need to know about HackForge.
          </p>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
            >
              <FAQItem
                question={faq.question}
                answer={faq.answer}
                isOpen={openFAQ === i}
                onClick={() => setOpenFAQ(openFAQ === i ? null : i)}
              />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── CTA Banner ──────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.15) 0%, rgba(59,130,246,0.1) 50%, rgba(16,185,129,0.08) 100%)',
            border: '1px solid rgba(124,58,237,0.2)',
          }}
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/4 w-[300px] h-[300px] bg-violet-600/15 rounded-full blur-[100px]" />
            <div className="absolute bottom-0 right-1/4 w-[250px] h-[250px] bg-sky-600/10 rounded-full blur-[80px]" />
          </div>

          <div className="relative z-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 mb-4">
              Ready to Build Something Amazing?
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto mb-8">
              Join HackForge today and discover hackathons, find your dream team, and ship winning projects with AI-powered tools.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {isAuthenticated ? (
                <Button onClick={() => navigate('/dashboard')} size="lg" icon={ArrowRight}>
                  Go to Dashboard
                </Button>
              ) : (
                <>
                  <Button onClick={() => navigate('/register')} size="lg" icon={Rocket}>
                    Get Started Free
                  </Button>
                  <Button
                    onClick={() => navigate('/hackathons')}
                    variant="secondary"
                    size="lg"
                    icon={Compass}
                  >
                    Browse Hackathons
                  </Button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
};

export default Landing;
