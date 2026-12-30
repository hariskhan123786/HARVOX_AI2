import { Component, lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from './store/authStore';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import AdminLayout from './components/layout/AdminLayout';

// Dynamic route split loading for public modules
const Landing = lazy(() => import('./pages/public/Landing'));
const About = lazy(() => import('./pages/public/About'));
const Pricing = lazy(() => import('./pages/public/Pricing'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

// Dynamic route split loading for app workspace modules
const Dashboard = lazy(() => import('./pages/app/Dashboard'));
const Chat = lazy(() => import('./pages/app/Chat'));
const CodeGenerator = lazy(() => import('./pages/app/CodeGenerator'));
const DebugAssistant = lazy(() => import('./pages/app/DebugAssistant'));
const Notes = lazy(() => import('./pages/app/Notes'));
const Profile = lazy(() => import('./pages/app/Profile'));
const Settings = lazy(() => import('./pages/app/Settings'));
const Billing = lazy(() => import('./pages/app/Billing'));
const VoiceAssistant = lazy(() => import('./pages/app/VoiceAssistant'));
const FileAnalyzer = lazy(() => import('./pages/app/FileAnalyzer'));
const ProjectGenerator = lazy(() => import('./pages/app/ProjectGenerator'));
const WorkspaceOS = lazy(() => import('./pages/app/WorkspaceOS'));
const BrainCore = lazy(() => import('./pages/app/BrainCore'));
const AutomationCenter = lazy(() => import('./pages/app/AutomationCenter'));
// Devices page lives in AutomationCenter.jsx (existing-files-only constraint).
const Devices = lazy(() => import('./pages/app/AutomationCenter').then((m) => ({ default: m.DevicesPage })));

// Dynamic route split loading for administration modules
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

import CustomCursor from './components/ui/CustomCursor';
import BackgroundEffects from './components/background/BackgroundEffects';
import CommandPalette from './components/ui/CommandPalette';
import { PerformanceProvider, usePerformanceMode } from './components/performance/PerformanceProvider';

import { useThemeStore } from './store/themeStore';

// Opening counter splash: 1 2 3 4 5 (replaces the old purple spinning ring).
function CounterSplash({ onDone }) {
  const [n, setN] = useState(1);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onDone?.(); return; }
    const t = setInterval(() => setN((v) => {
      if (v >= 5) { clearInterval(t); setTimeout(() => onDone?.(), 260); return 5; }
      return v + 1;
    }), 230);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-[90] flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#05070D]" role="status" aria-label="HARVOX is loading">
      <div aria-hidden className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-[#7C3AED]/25 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/20 blur-[110px]" />
      <p className="relative font-mono text-xs uppercase tracking-[0.35em] text-cyan-300">HARVOX</p>
      <AnimatePresence mode="wait">
        <motion.span key={n} initial={{ opacity: 0, y: 34, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -34, scale: 0.96 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative bg-gradient-to-br from-[#A78BFA] via-white to-[#22D3EE] bg-clip-text font-hero text-[9rem] font-bold leading-none text-transparent drop-shadow-[0_0_45px_rgba(124,58,237,0.45)]">{n}</motion.span>
      </AnimatePresence>
      <div className="relative mt-8 flex gap-2.5">{[1,2,3,4,5].map((i)=>(<span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i<=n?'w-10 bg-gradient-to-r from-[#7C3AED] to-[#22D3EE]':'w-4 bg-white/15'}`} />))}</div>
      <p className="relative mt-6 text-sm text-slate-400">Opening your AI workspace…</p>
    </div>
  );
}

// Crash fallback: a render/lazy-chunk error shows a clean recovery screen
// instead of a blank page. Reload also picks up a fresh deploy's chunks.
class AppErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error('[HARVOX] UI crash:', error, info?.componentStack); }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="fixed inset-0 z-[95] flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#05070D] px-6 text-center" role="alert">
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-cyan-300">HARVOX</p>
        <h1 className="mt-4 text-2xl font-semibold text-white">Something went wrong</h1>
        <p className="mt-2 max-w-sm text-sm text-slate-400">The workspace hit an unexpected error. Reloading usually fixes it — your account and data are safe.</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-white">Reload</button>
          <button type="button" onClick={() => { this.setState({ hasError: false }); window.location.assign('/'); }} className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200">Go home</button>
        </div>
      </div>
    );
  }
}

function PageTransition({ children }) {
  // Osmo-style double wipe: violet then cyan panels sweep away on page enter.
  return (
    <>
      <motion.div aria-hidden initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} exit={{ scaleX: 1, originX: 0 }} transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }} style={{ originX: 1 }} className="pointer-events-none fixed inset-0 z-[70] bg-[#7C3AED]" />
      <motion.div aria-hidden initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} exit={{ scaleX: 1, originX: 0 }} transition={{ duration: 0.55, delay: 0.09, ease: [0.76, 0, 0.24, 1] }} style={{ originX: 1 }} className="pointer-events-none fixed inset-0 z-[69] bg-[#22D3EE]" />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}

function AdaptiveCustomCursor() {
  const { mode } = usePerformanceMode();
  return mode === 'lite' ? null : <CustomCursor />;
}

export default function App() {
  const { token, loadUser } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const themeStore = useThemeStore();
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    themeStore.applyTheme();
  }, []);

  useEffect(() => {
    const handleGlobalShortcuts = (e) => {
      if (e.ctrlKey && e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'h') {
          e.preventDefault();
          navigate('/app/dashboard');
        } else if (key === 'c') {
          e.preventDefault();
          navigate('/app/chat');
        } else if (key === 'b') {
          e.preventDefault();
          navigate('/app/brain');
        } else if (key === 'v') {
          e.preventDefault();
          navigate('/app/voice');
        } else if (key === 's') {
          e.preventDefault();
          navigate('/app/settings');
        }
      }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [navigate]);

  useEffect(() => {
    if (token) {
      loadUser();
      import('./services/api').then(({ settingsAPI }) => {
        settingsAPI.get().then(({ data }) => {
          if (data?.settings?.appearance) {
            const app = data.settings.appearance;
            if (app.theme) {
              const t = app.theme === 'Hologram Blue' ? 'hologram' : 'cyberpunk';
              document.body.className = t;
              themeStore.setMode(app.themeMode || (t === 'hologram' ? 'system' : 'dark'));
            }
            if (app.accentColor) {
              themeStore.setAccentColor(app.accentColor);
            }
          }
        }).catch(() => {});
      });
    }
  }, [token, loadUser]);

  return (
    <AppErrorBoundary>
    <PerformanceProvider>
      {booting && <CounterSplash onDone={() => setBooting(false)} />}
      <AdaptiveCustomCursor />
      <BackgroundEffects />
      <CommandPalette />
      <Suspense fallback={<CounterSplash />}>
        <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Landing /></PageTransition>} />
          <Route path="/about" element={<PageTransition><About /></PageTransition>} />
          <Route path="/pricing" element={<PageTransition><Pricing /></PageTransition>} />
          <Route path="/shared/:token" element={<PageTransition><Notes shared /></PageTransition>} />
          <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
          <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
          <Route path="/forgot-password" element={<PageTransition><ForgotPassword /></PageTransition>} />
          <Route path="/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="chat" element={<Chat />} />
            <Route path="code-generator" element={<CodeGenerator />} />
            <Route path="debug" element={<DebugAssistant />} />
            <Route path="project-generator" element={<ProjectGenerator />} />
            <Route path="file-analyzer" element={<FileAnalyzer />} />
            <Route path="notes" element={<Notes />} />
            <Route path="study" element={<Notes study />} />
            <Route path="voice" element={<VoiceAssistant />} />
            <Route path="brain" element={<BrainCore />} />
            <Route path="profile" element={<Profile />} />
            <Route path="billing" element={<Billing />} />
            <Route path="settings" element={<Settings />} />
            <Route path="automation" element={<AutomationCenter />} />
            <Route path="devices" element={<Devices />} />
            <Route path="workspace/:workspaceId" element={<WorkspaceOS />} />
          </Route>

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AnimatePresence>
      </Suspense>
    </PerformanceProvider>
    </AppErrorBoundary>
  );
}
