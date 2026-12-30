import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { automationAPI, chatAPI } from '../../services/api';
import PromptBar from '../../components/dashboard/PromptBar';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, Circle, Trash2, Plus, Target, BookOpen, Zap,
  Terminal, Activity, Cpu, FolderKanban, Clock, AlertCircle,
  ChevronRight, Sparkles, Bot, ArrowRight, X, Check,
  BarChart3, Code2, Database, Layers, Mic, Loader2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

// ─── Calm background wash ───────────────────────────────────────────────────
const ParticleBg = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
    <div className="absolute -top-40 left-1/4 w-[480px] h-[480px] bg-violet-600/[0.05] rounded-full blur-3xl" />
    <div className="absolute -bottom-40 right-1/4 w-[400px] h-[400px] bg-cyan-500/[0.04] rounded-full blur-3xl" />
  </div>
);

// ─── Section panel ───────────────────────────────────────────────────
const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
const GlowCard = ({ children, className = '' }) => (
  <section onMouseMove={spot} className={`spotlight-card relative rounded-2xl border border-white/[0.08] bg-white/[0.025] shadow-[0_1px_2px_rgba(0,0,0,0.35)] overflow-hidden w-full max-w-full ${className}`}>
    {children}
  </section>
);

// ─── Card section header ─────────────────────────────────────────────────────
const CardHeader = ({ icon: Icon, iconBg, label, title, right }) => (
  <div className="flex items-center justify-between gap-3 mb-5">
    <div className="flex items-center gap-2.5 min-w-0">
      <div className={`w-9 h-9 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon size={14} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-gray-500 truncate">{label}</p>
        <p className="text-[15px] font-semibold text-white leading-snug truncate">{title}</p>
      </div>
    </div>
    <div className="shrink-0">{right}</div>
  </div>
);

// ─── Tooltip for Recharts ───────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#10141F] border border-white/10 rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-gray-400 mb-1">{label}</p>
      <p className="text-violet-300 font-semibold tabular-nums">{payload[0].value}h studied</p>
    </div>
  );
};

// ─── Priority badge ─────────────────────────────────────────────────────────
const PriorityBadge = ({ p }) => {
  const styles = {
    high: 'bg-rose-500/10 border-rose-500/25 text-rose-300',
    medium: 'bg-amber-500/10 border-amber-500/25 text-amber-300',
    low: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300',
  };
  return (
    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${styles[p] || styles.medium}`}>
      {p?.toUpperCase()}
    </span>
  );
};

// ─── BSCS Subject icons ─────────────────────────────────────────────────────
const SUBJECT_META = {
  'AI': { icon: Cpu, color: '#A78BFA', shadow: 'rgba(190,92,246,0.3)', bar: 'from-purple-600 to-purple-400' },
  'Database': { icon: Database, color: '#22D3EE', shadow: 'rgba(0,240,255,0.3)', bar: 'from-cyan-600 to-cyan-400' },
  'Software Engineering': { icon: Layers, color: '#6EE7B7', shadow: 'rgba(52,211,153,0.3)', bar: 'from-green-600 to-green-400' },
  'Assembly Language': { icon: Code2, color: '#f87171', shadow: 'rgba(248,113,113,0.3)', bar: 'from-rose-600 to-rose-400' },
};

// ─── Quick-action command tiles ─────────────────────────────────────────────
const QUICK_COMMANDS = [
  { label: 'New Project', icon: Code2, path: '/app/chat', prompt: 'Create a new Next.js, Node/Express, or React project', neon: '#7C3AED', glow: 'rgba(138,43,226,0.3)' },
  { label: 'Generate Notes', icon: BookOpen, path: '/app/chat', prompt: 'Generate study notes for my BSCS subjects', neon: '#22D3EE', glow: 'rgba(0,240,255,0.3)' },
  { label: 'Debug Project', icon: AlertCircle, path: '/app/debug', prompt: '', neon: '#FCA5A5', glow: 'rgba(255,95,86,0.3)' },
  { label: 'Workspace', icon: FolderKanban, path: '/app/workspace/default', prompt: '', neon: '#6EE7B7', glow: 'rgba(52,211,153,0.3)' },
  { label: 'Voice Autopilot', icon: Mic, path: '/app/voice', prompt: '', neon: '#FCD34D', glow: 'rgba(255,189,46,0.3)' },
  { label: 'AI Chat', icon: Bot, path: '/app/chat', prompt: '', neon: '#A78BFA', glow: 'rgba(255,0,200,0.3)' },
];

// ─── First-visit onboarding tour ────────────────────────────────────────────
const ONBOARDING_KEY = 'harvox_onboarding_v1';
const TOUR_STEPS = [
  {
    icon: Sparkles,
    title: 'Welcome to HARVOX',
    text: 'This dashboard keeps your tasks, study progress, projects and recent chats in one place. This short tour shows the essentials.',
  },
  {
    icon: Bot,
    title: 'Start a chat',
    text: 'Open AI Chat and ask anything. Use the Prompt library (Study, Code, Business and Writing) to fill the message box with one click.',
  },
  {
    icon: FolderKanban,
    title: 'Organize your chats',
    text: 'In Chat History you can create folders, add tags and set display names. Organization is saved in your browser and never changes your saved chats.',
  },
  {
    icon: Zap,
    title: 'Compare models honestly',
    text: 'Comparison stays off by default. When you choose Compare models, two answers appear side by side, and model speed badges show only real measured response times.',
  },
];

// ────────────────────────────────────────────────────────────────────────────
// MAIN DASHBOARD
// ────────────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const loadUser = useAuthStore((s) => s.loadUser);
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] || 'Developer';

  // Dashboard data
  const [tasks, setTasks] = useState([]);
  const [study, setStudy] = useState([]);
  const [projects, setProjects] = useState([]);
  const [actLog, setActLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentChats, setRecentChats] = useState([]);

  // Onboarding tour: shown on first visit until skipped or completed.
  const [showTour, setShowTour] = useState(() => {
    try { return !localStorage.getItem(ONBOARDING_KEY); } catch { return false; }
  });
  const [tourStep, setTourStep] = useState(0);
  const finishTour = (status) => {
    try { localStorage.setItem(ONBOARDING_KEY, status); } catch {}
    setShowTour(false);
    setTourStep(0);
  };

  // Task form
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDeadline, setNewDeadline] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Study log form
  const [studySubject, setStudySubject] = useState('AI');
  const [studyHours, setStudyHours] = useState('');
  const [logStudy, setLogStudy] = useState(false);

  // Fetch dashboard data from server. Silent refreshes (poll/focus) update
  // recent chats, activity and daily usage in place without a spinner, and
  // each source updates independently so one failure keeps the other fresh.
  const fetchAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [dashRes, chatRes] = await Promise.allSettled([
        automationAPI.getDashboard(),
        chatAPI.list(),
      ]);
      if (dashRes.status === 'fulfilled') {
        setTasks(dashRes.value.data.tasks || []);
        setStudy(dashRes.value.data.studyTrack || []);
        setProjects(dashRes.value.data.projects || []);
        setActLog(dashRes.value.data.activities || []);
      }
      if (chatRes.status === 'fulfilled') {
        setRecentChats(chatRes.value.data.chats?.slice(0, 5) || []);
      }
      if (silent) loadUser(); // refresh daily usage shown in the side panel
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const refresh = () => { if (!document.hidden) fetchAll(true); };
    const t = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Task operations
  const handleAddTask = async () => {
    if (!newTitle.trim()) return;
    setAddingTask(true);
    try {
      const { data } = await automationAPI.createTask({
        title: newTitle,
        priority: newPriority,
        deadline: newDeadline || undefined,
      });
      setTasks(prev => [data, ...prev]);
      setNewTitle('');
      setNewDeadline('');
      setNewPriority('medium');
      setShowForm(false);
    } finally {
      setAddingTask(false);
    }
  };

  const handleToggleTask = async (task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: newStatus } : t));
    try {
      await automationAPI.updateTask(task._id, { status: newStatus });
    } catch {
      setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: task.status } : t));
    }
  };

  const handleDeleteTask = async (id) => {
    setTasks(prev => prev.filter(t => t._id !== id));
    try { await automationAPI.deleteTask(id); } catch { fetchAll(); }
  };

  // Study log
  const handleLogStudy = async () => {
    if (!studyHours || isNaN(Number(studyHours))) return;
    setLogStudy(true);
    try {
      await automationAPI.logLearning({ subject: studySubject, hours: Number(studyHours) });
      const { data } = await automationAPI.getLearning();
      setStudy(data);
      setStudyHours('');
    } finally {
      setLogStudy(false);
    }
  };

  // Build Recharts data
  const ALL_SUBJECTS = ['AI', 'Database', 'Software Engineering', 'Assembly Language'];
  const studyChartData = ALL_SUBJECTS.map(subject => ({
    name: subject === 'Software Engineering' ? 'Soft. Eng.' : subject,
    hours: study.find(s => s.subject === subject)?.hours || 0,
  }));

  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;
  const totalStudy = study.reduce((a, s) => a + (s.hours || 0), 0);

  const metricCards = [
    { label: 'Tasks Pending', value: pendingTasks, color: '#FCD34D', glow: 'rgba(255,189,46,0.3)', icon: Target, suffix: '' },
    { label: 'Tasks Completed', value: completedTasks, color: '#6EE7B7', glow: 'rgba(52,211,153,0.3)', icon: CheckCircle2, suffix: '' },
    { label: 'Study Hours', value: totalStudy, color: '#A78BFA', glow: 'rgba(190,92,246,0.3)', icon: BookOpen, suffix: 'h' },
    { label: 'Projects', value: projects.length, color: '#22D3EE', glow: 'rgba(0,240,255,0.3)', icon: FolderKanban, suffix: '' },
  ];

  return (
    <div className="relative min-h-full w-full min-w-0 max-w-full overflow-x-clip space-y-5 sm:space-y-6 pb-10">
      <ParticleBg />

      {/* ── HEADER greeting ── */}
      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <p className="text-xs font-medium text-gray-500">HARVOX workspace</p>
          </div>
          <p className="text-gray-400 text-sm">
            Welcome back, <span className="text-white font-medium">{firstName}</span>
          </p>
          <h1 className="mt-1 text-2xl lg:text-[28px] font-semibold tracking-tight text-white break-words">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1.5">
            Your tasks, study progress and recent activity in one place.
          </p>
          <div className="mt-5 max-w-2xl">
            <PromptBar />
          </div>
        </div>

        {/* Live metric strip */}
        <div className="grid w-full min-w-0 grid-cols-2 gap-2.5 sm:flex sm:flex-wrap lg:w-auto lg:flex-nowrap lg:flex-col lg:gap-2 lg:min-w-[180px] lg:shrink-0">
          {metricCards.map(({ label, value, color, glow, icon: Icon, suffix }) => (
            <div
              key={label}
              className="magic-card spotlight-card flex items-center gap-3 bg-white/[0.025] border border-white/[0.08] rounded-xl px-3.5 py-3 min-w-0"
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${color}14` }}
              >
                <Icon size={13} style={{ color }} />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-semibold leading-none text-white tabular-nums">{value}{suffix}</p>
                <p className="text-[11px] text-gray-500 mt-1 truncate">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>


      {/* ── ONBOARDING TOUR (first visit) ── */}
      {showTour && (
        <div className="relative z-10">
          <GlowCard>
            <div className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center shrink-0">
                    {(() => { const StepIcon = TOUR_STEPS[tourStep].icon; return <StepIcon size={17} className="text-violet-300" />; })()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wide text-gray-500">
                      Getting started · Step {tourStep + 1} of {TOUR_STEPS.length}
                    </p>
                    <h2 className="text-base sm:text-lg font-semibold text-white leading-snug">{TOUR_STEPS[tourStep].title}</h2>
                  </div>
                </div>
                <button
                  onClick={() => finishTour('skipped')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white bg-white/5 border border-white/10 shrink-0"
                >
                  <X size={12} /> Skip tour
                </button>
              </div>

              <p className="text-sm text-gray-400 leading-relaxed mt-3 max-w-2xl">{TOUR_STEPS[tourStep].text}</p>

              <div className="flex flex-wrap items-center gap-3 mt-5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {TOUR_STEPS.map((_, i) => (
                    <span key={i} className={`h-1.5 rounded-full transition-all ${i === tourStep ? 'w-6 bg-violet-400' : 'w-1.5 bg-white/15'}`} />
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  {tourStep > 0 && (
                    <button
                      onClick={() => setTourStep((v) => Math.max(0, v - 1))}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10"
                    >
                      Back
                    </button>
                  )}
                  {tourStep < TOUR_STEPS.length - 1 ? (
                    <button
                      onClick={() => setTourStep((v) => Math.min(TOUR_STEPS.length - 1, v + 1))}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-90"
                    >
                      Next <ArrowRight size={12} />
                    </button>
                  ) : (
                    <button
                      onClick={() => finishTour('done')}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-90"
                    >
                      <Check size={12} /> Done
                    </button>
                  )}
                </div>
              </div>
            </div>
          </GlowCard>
        </div>
      )}

      {/* ── QUICK COMMANDS ROW ── */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-sm font-semibold text-white">Quick actions</h2>
          {!showTour && (
            <button
              onClick={() => { setTourStep(0); setShowTour(true); }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-gray-400 hover:text-white bg-white/5 border border-white/10 shrink-0"
            >
              <Sparkles size={11} /> Replay tour
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {QUICK_COMMANDS.map(({ label, icon: Icon, path, prompt, neon, glow }) => (
            <motion.button
              key={label}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate(path, prompt ? { state: { initialMessage: prompt } } : undefined)}
              className="hover-effect relative bg-white/[0.025] border border-white/[0.08] rounded-xl p-4 text-left group transition-colors duration-200 hover:bg-white/[0.045] hover:border-white/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60"
            >
              <div
                className="w-8 h-8 rounded-xl mb-3 flex items-center justify-center"
                style={{ background: `${neon}14` }}
              >
                <Icon size={15} style={{ color: neon }} />
              </div>
              <p className="text-[13px] font-medium text-gray-200 group-hover:text-white leading-snug transition-colors">
                {label}
              </p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ─── TASK CHECKLIST ─────────────────────────────── */}
        <GlowCard className="lg:col-span-1">
          <div className="p-5 sm:p-6">
            <CardHeader
              icon={Target}
              iconBg="bg-neon-purple/10 border border-neon-purple/25 text-neon-purple"
              label="Tasks"
              title="Today's tasks"
              right={
                <button
                  onClick={() => setShowForm(v => !v)}
                  className="w-7 h-7 rounded-xl bg-neon-purple/10 border border-neon-purple/25 flex items-center justify-center hover:bg-neon-purple/25 transition-all duration-300"
                >
                  <motion.div animate={{ rotate: showForm ? 45 : 0 }} transition={{ duration: 0.2 }}>
                    <Plus size={12} className="text-neon-purple" />
                  </motion.div>
                </button>
              }
            />

            {/* Progress bar */}
            {tasks.length > 0 && (
              <div className="mb-4">
                <div className="flex justify-between text-[11px] text-gray-600 mb-1.5">
                  <span className="tracking-widest">{completedTasks}/{tasks.length} COMPLETED</span>
                  <span className="text-neon-purple font-bold">{tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0}%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden shadow-inner">
                  <motion.div
                    animate={{ width: `${tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="h-full bg-violet-500 rounded-full"
                  />
                </div>
              </div>
            )}

            {/* Add task form */}
            <AnimatePresence>
              {showForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4 space-y-2.5 overflow-hidden"
                >
                  <input
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddTask()}
                    placeholder="Task title..."
                    className="w-full bg-white/5 border border-neon-purple/20 rounded-xl px-3 py-2 text-xs text-white placeholder:text-gray-600 outline-none focus:border-neon-purple/50 focus: transition-all"
                    autoFocus
                  />
                  <div className="flex flex-col xs:flex-row gap-2">
                    <select
                      value={newPriority}
                      onChange={e => setNewPriority(e.target.value)}
                      className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-gray-400 outline-none focus:border-neon-purple/30 transition-all"
                    >
                      <option value="high">High priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="low">Low priority</option>
                    </select>
                    <input
                      type="date"
                      value={newDeadline}
                      onChange={e => setNewDeadline(e.target.value)}
                      className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-gray-400 outline-none focus:border-neon-purple/30 transition-all"
                    />
                  </div>
                  <button
                    onClick={handleAddTask}
                    disabled={!newTitle.trim() || addingTask}
                    className="w-full py-2 bg-neon-purple hover:bg-neon-purple/80 rounded-xl text-xs font-black text-white tracking-widest uppercase transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {addingTask ? <Loader2 size={10} className="animate-spin" /> : <Plus size={10} />}
                    Add task
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Task list */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" />
                ))
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-white/5 rounded-2xl">
                  <Target size={28} className="text-neon-purple/20 mx-auto mb-2" />
                  <p className="text-xs text-gray-600 font-mono">No tasks yet. Add your first task.</p>
                </div>
              ) : (
                tasks.map((task, i) => (
                  <motion.div
                    key={task._id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.35 }}
                    className={`group flex items-start gap-2.5 p-2.5 rounded-xl border transition-all duration-300 ${task.status === 'completed'
                      ? 'bg-emerald-950/10 border-emerald-500/15 opacity-60'
                      : 'bg-white/3 border-white/5 hover:border-neon-purple/25 hover:bg-neon-purple/5'
                      }`}
                  >
                    <button onClick={() => handleToggleTask(task)} className="mt-0.5 shrink-0">
                      {task.status === 'completed'
                        ? <CheckCircle2 size={14} className="text-emerald-400" />
                        : <Circle size={14} className="text-gray-600 hover:text-neon-purple transition-colors" />
                      }
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-semibold leading-tight truncate ${task.status === 'completed' ? 'line-through text-gray-600' : 'text-gray-200'}`}>
                        {task.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <PriorityBadge p={task.priority} />
                        {task.deadline && (
                          <span className="text-[11px] text-gray-600 flex items-center gap-0.5">
                            <Clock size={7} />
                            {new Date(task.deadline).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task._id)}
                      className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1 hover:bg-rose-500/10 rounded-lg text-gray-700 hover:text-rose-400 transition-all shrink-0"
                    >
                      <Trash2 size={10} />
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </GlowCard>

        {/* ─── BSCS STUDY TRACKER ─────────────────────────── */}
        <GlowCard className="lg:col-span-2">
          <div className="p-5 sm:p-6">
            <CardHeader
              icon={BookOpen}
              iconBg="bg-neon-blue/10 border border-neon-blue/25 text-neon-blue"
              label="Study"
              title="BSCS Study Tracker"
              right={
                <span className="text-[11px] font-black text-neon-blue/80 bg-neon-blue/8 border border-neon-blue/20 px-2.5 py-1 rounded-full whitespace-nowrap">
                  {totalStudy}h TOTAL
                </span>
              }
            />

            {/* Quick log row */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2 mb-4">
              <select
                value={studySubject}
                onChange={e => setStudySubject(e.target.value)}
                className="min-w-0 flex-1 basis-32 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-gray-300 outline-none focus:border-neon-blue/40 focus: transition-all"
              >
                {ALL_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input
                type="number"
                value={studyHours}
                onChange={e => setStudyHours(e.target.value)}
                placeholder="hrs"
                className="w-16 shrink-0 bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-gray-300 outline-none text-center focus:border-neon-blue/40 transition-all"
              />
              <button
                onClick={handleLogStudy}
                disabled={logStudy || !studyHours}
                className="shrink-0 px-3.5 py-1.5 bg-neon-blue hover:bg-neon-blue/80 rounded-xl text-xs font-black text-black transition-all disabled:opacity-50 flex items-center gap-1"
              >
                {logStudy ? <Loader2 size={9} className="animate-spin" /> : <Plus size={9} />}
                Log
              </button>
            </div>

            {/* Recharts bar chart */}
            <div className="h-32 sm:h-36 mb-4 -mx-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studyChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={22}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,240,255,0.03)' }} />
                  <Bar dataKey="hours" radius={[6, 6, 0, 0]} fill="url(#studyGrad)" />
                  <defs>
                    <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.75} />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Subject mini-cards */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
              {ALL_SUBJECTS.map(subject => {
                const meta = SUBJECT_META[subject];
                const Icon = meta.icon;
                const hours = study.find(s => s.subject === subject)?.hours || 0;
                const last = study.find(s => s.subject === subject)?.lastStudied;
                const pct = totalStudy > 0 ? Math.round((hours / totalStudy) * 100) : 0;
                return (
                  <div
                    key={subject}
                    className="flex items-center gap-2.5 bg-white/3 border border-white/5 rounded-2xl p-3 hover:border-white/10 transition-all duration-300 group relative overflow-hidden"
                    style={{ '--c': meta.color }}
                  >
                    <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: `linear-gradient(to right, transparent, ${meta.color}50, transparent)` }} />
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: `${meta.color}15`, border: `1px solid ${meta.color}30`, boxShadow: `0 0 10px ${meta.shadow}` }}
                    >
                      <Icon size={13} style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-gray-500 truncate tracking-wider">{subject.toUpperCase()}</p>
                      <div className="flex items-end gap-1.5">
                        <p className="text-sm font-black leading-tight" style={{ color: meta.color }}>{hours}h</p>
                        {totalStudy > 0 && <span className="text-[11px] text-gray-600 mb-0.5 font-mono">{pct}%</span>}
                      </div>
                      <div className="h-0.5 bg-white/5 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: `linear-gradient(to right, ${meta.color}, ${meta.color}80)` }}
                        />
                      </div>
                    </div>
                    {last && (
                      <span className="text-[11px] text-gray-700 shrink-0">
                        {new Date(last).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </GlowCard>
      </div>

      {/* ── SECOND ROW: Projects + Automation Log ── */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* ─── PROJECT PROGRESS PANEL ─────────────────────── */}
        <GlowCard>
          <div className="p-5 sm:p-6">
            <CardHeader
              icon={FolderKanban}
              iconBg="bg-emerald-500/10 border border-emerald-500/25 text-emerald-400"
              label="Projects"
              title="Active Projects"
              right={
                <Link
                  to="/app/workspace/default"
                  className="text-[11px] text-emerald-400/70 flex items-center gap-1 hover:text-emerald-400 transition-colors whitespace-nowrap"
                >
                  Workspace <ChevronRight size={10} />
                </Link>
              }
            />

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 bg-white/5 rounded-2xl animate-pulse" />
                ))
              ) : projects.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-white/5 rounded-2xl">
                  <FolderKanban size={28} className="text-emerald-500/20 mx-auto mb-2" />
                  <p className="text-xs text-gray-600">No projects yet.</p>
                  <button
                    onClick={() => navigate('/app/chat', { state: { initialMessage: 'Create React Project' } })}
                    className="mt-2 text-[11px] text-emerald-400/70 hover:text-emerald-400 transition-colors flex items-center gap-1 mx-auto"
                  >
                    <Sparkles size={9} /> Say "Create React Project"
                  </button>
                </div>
              ) : (
                projects.map((proj, i) => {
                  const progress = Math.min(95, 30 + (i * 20));
                  return (
                    <div key={proj._id || i} className="flex items-center gap-3 p-3 bg-white/3 border border-white/5 rounded-2xl hover:border-emerald-500/20 transition-all duration-300 group">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <Code2 size={13} className="text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <p className="text-xs font-bold text-gray-200 truncate">{proj.name}</p>
                          <span className="text-[11px] text-emerald-400 font-black ml-2 shrink-0">{progress}%</span>
                        </div>
                        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${progress}%`, background: 'linear-gradient(to right, #059669, #34d399)' }}
                          />
                        </div>
                        <p className="text-[11px] text-gray-600 mt-1 tracking-wider truncate">{proj.framework || 'MERN'} · {new Date(proj.updatedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </GlowCard>

        {/* ─── LIVE AUTOMATION LOG ────────────────────────── */}
        <GlowCard>
          <div className="p-5 sm:p-6">
            <CardHeader
              icon={Terminal}
              iconBg="bg-yellow-500/10 border border-yellow-500/25 text-yellow-400"
              label="Activity"
              title="Recent activity"
              right={
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                  <span className="text-[11px] font-bold text-yellow-400/80 tracking-widest">LIVE</span>
                </div>
              }
            />

            {/* Terminal-style log */}
            <div
              className="bg-black/35 border border-white/[0.08] rounded-xl p-4 max-h-72 overflow-y-auto overflow-x-hidden text-[11px] space-y-1.5 relative"
              style={{ scrollbarWidth: 'thin' }}
            >              <div className="flex items-center gap-1.5 text-gray-600 border-b border-white/5 pb-1.5 mb-2">
                <Terminal size={9} />
                <span>Recent automation events</span>
              </div>

              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-4 bg-white/5 rounded animate-pulse" />
                ))
              ) : actLog.length === 0 ? (
                <div className="text-center py-4 text-gray-700">
                  <p>No activity yet.</p>
                  <p className="mt-1 text-yellow-400/50">Create a project or start a chat and it will show up here.</p>
                </div>
              ) : (
                [...actLog].reverse().map((log, i) => {
                  const isError = log.key?.includes('error');
                  const isAction = log.key?.includes('open') || log.key?.includes('run') || log.key?.includes('project');
                  return (
                    <div key={i} className={`leading-relaxed flex gap-1.5 ${isError ? 'text-rose-400' : isAction ? 'text-yellow-300' : 'text-gray-400'}`}>
                      <span className="text-gray-700 shrink-0">
                        [{new Date(log.createdAt || Date.now()).toLocaleTimeString()}]
                      </span>
                      <span className="text-yellow-400/80 shrink-0">›</span>
                      <span className="break-all">{log.value || log.key}</span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick navigate to voice / chat */}
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => navigate('/app/voice')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-yellow-500/8 hover:bg-yellow-500/15 border border-yellow-500/20 hover:border-yellow-500/40 text-yellow-400 rounded-xl text-[11px] font-bold transition-all duration-300"
              >
                <Mic size={10} /> Voice Autopilot
              </button>
              <button
                onClick={() => navigate('/app/chat')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-neon-purple/8 hover:bg-neon-purple/15 border border-neon-purple/20 hover:border-neon-purple/40 text-neon-purple rounded-xl text-[11px] font-bold transition-all duration-300"
              >
                <Bot size={10} /> AI Chat
              </button>
            </div>
          </div>
        </GlowCard>
      </div>

      {/* ── RECENT CHATS ── */}
      <div className="relative z-10">
        <GlowCard>
          <div className="p-5 sm:p-6">
            <CardHeader
              icon={Bot}
              iconBg="bg-neon-pink/10 border border-neon-pink/25 text-neon-pink"
              label="Chats"
              title="Recent chats"
              right={
                <Link to="/app/chat" className="text-[11px] font-bold text-neon-pink/70 flex items-center gap-1 hover:text-neon-pink transition-colors whitespace-nowrap">
                  New Chat <ArrowRight size={9} />
                </Link>
              }
            />

            {recentChats.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-white/5 rounded-2xl">
                <Bot size={28} className="text-neon-pink/15 mx-auto mb-2" />
                <p className="text-xs text-gray-600">No chats yet. Start a conversation!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {recentChats.map((c, i) => (
                  <Link
                    key={c._id}
                    to="/app/chat"
                    state={{ chatId: c._id }}
                    style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }} className="msg-rise flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 transition-colors duration-200 hover:border-white/[0.16] hover:bg-white/[0.04] group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-neon-pink/10 border border-neon-pink/20 flex items-center justify-center shrink-0">
                        <Bot size={10} className="text-neon-pink" />
                      </div>
                      <span className="text-xs text-gray-400 truncate group-hover:text-white transition-colors">{c.title}</span>
                    </div>
                    <span className="text-[11px] text-gray-600 shrink-0 font-mono">
                      {new Date(c.updatedAt).toLocaleDateString()}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </GlowCard>
      </div>
    </div>
  );
}