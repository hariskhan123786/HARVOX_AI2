import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { adminAPI } from '../../services/api';
import {
  Users, CreditCard, Crown, Zap, Code2, Lock, Unlock,
  Eye, EyeOff, Activity, TrendingUp, AlertCircle, Loader2,
} from 'lucide-react';

// ─── Shared panel ────────────────────────────────────────────────────────────
const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
const AdminCard = ({ children, className = '' }) => (
  <section onMouseMove={spot} className={`spotlight-card relative rounded-2xl border border-white/[0.08] bg-white/[0.025] shadow-[0_1px_2px_rgba(0,0,0,0.35)] overflow-hidden ${className}`}>
    {children}
  </section>
);

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ title, value, icon: Icon, color, sub, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5 }}
  >
    <AdminCard className="p-5 relative overflow-hidden group hover:border-white/[0.16] transition-colors duration-200">      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <p className="text-[28px] font-semibold mt-2 text-white tabular-nums tracking-tight">{value ?? '—'}</p>
          {sub && <p className="text-xs text-gray-500 mt-1.5">{sub}</p>}
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${color}14` }}
        >
          <Icon size={16} style={{ color }} />
        </div>
      </div>    </AdminCard>
  </motion.div>
);

const COLORS = ['#7C3AED', '#22D3EE', '#A78BFA', '#67E8F9', '#5B21B6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[rgba(11,15,26,0.60)] border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono">
      <p className="text-gray-500 mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-black">{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

// ── Admin background particles ─────────────────────────────────────────────
const AdminBg = () => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
    <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-violet-600/[0.05] rounded-full blur-3xl" />
    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-cyan-500/[0.04] rounded-full blur-3xl" />
    <svg className="absolute inset-0 w-full h-full opacity-[0.025]">
      <defs>
        <pattern id="adminGrid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#A78BFA" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#adminGrid)" />
    </svg>
  </div>
);

export default function AdminDashboard() {
  const [analytics,       setAnalytics]       = useState(null);
  const [loading,         setLoading]         = useState(false);
  const [fetchError,      setFetchError]      = useState('');
  const [passcode,        setPasscode]        = useState('');
  const [showPass,        setShowPass]        = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError,       setAuthError]       = useState('');

  const ADMIN_PASSCODE = '1234';

  const handleUnlock = () => {
    if (passcode.trim() === ADMIN_PASSCODE) {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError(`Invalid passcode. You entered: "${passcode.trim()}"`);
      setPasscode('');
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    const load = async () => {
      setLoading(true);
      setFetchError('');
      try {
        const { data } = await adminAPI.getAnalytics();
        setAnalytics(data);
      } catch (err) {
        setFetchError(err?.response?.data?.message || err?.message || 'Failed to load analytics data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated]);

  const totalUsers  = analytics?.totalUsers  ?? 0;
  const proUsers    = analytics?.proUsers    ?? 0;
  const revenue     = analytics?.revenue     ?? 0;
  const activeUsers = analytics?.activeUsers ?? 0;
  const growthData  = analytics?.growthData  ?? [];
  const topUsers    = analytics?.topUsers    ?? [];
  const chats       = analytics?.aiUsageStats?.chats    ?? 0;
  const codeGen     = analytics?.aiUsageStats?.codeGen  ?? 0;
  const files       = analytics?.aiUsageStats?.files    ?? 0;
  const projects    = analytics?.aiUsageStats?.projects ?? 0;
  const aiUsagePie  = [
    { name: 'AI Chats',  value: chats },
    { name: 'Code Gen',  value: codeGen },
    { name: 'Files',     value: files },
    { name: 'Projects',  value: projects },
  ];
  const barData = [
    { name: 'Chats',      value: chats },
    { name: 'Code Gen',   value: codeGen },
    { name: 'File Scans', value: files },
    { name: 'Projects',   value: projects },
  ];

  // ── LOCK SCREEN ──────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <AdminBg />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-md"
        >
          <AdminCard className="p-8 sm:p-10 text-center">
            {/* Lock icon */}
            <div className="mx-auto mb-6 w-14 h-14 rounded-2xl bg-violet-500/10 flex items-center justify-center">
              <Lock size={24} className="text-violet-300" />
            </div>
            <p className="text-xs font-medium text-gray-500 mb-2">Admin access</p>
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-2">
              Admin dashboard
            </h2>
            <p className="text-sm text-gray-400 mb-8 leading-relaxed">
              Enter the admin passcode to view platform analytics.
            </p>

            <div className="space-y-3">
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => { setPasscode(e.target.value); setAuthError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                  placeholder="· · · · · · ·"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-12 text-center text-white text-xl tracking-[0.5em] outline-none focus:border-violet-400/60 transition-all"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition-colors"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <AnimatePresence>
                {authError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -6, height: 0 }}
                    className="flex items-center gap-2 bg-rose-500/8 border border-rose-500/25 text-rose-400 px-4 py-2.5 rounded-xl text-xs font-mono"
                  >
                    <AlertCircle size={12} className="shrink-0" />
                    {authError}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                onClick={handleUnlock}
                
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
              >                <Unlock size={15} /> Unlock
              </motion.button>
            </div>
          </AdminCard>
        </motion.div>
      </div>
    );
  }

  // ── LOADING ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center flex-col gap-4">
        <AdminBg />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl border border-violet-400/30 flex items-center justify-center">
            <Loader2 size={20} className="text-violet-300 animate-spin" />
          </div>
          <p className="text-sm text-gray-500">Loading analytics…</p>
        </div>
      </div>
    );
  }

  // ── FETCH ERROR ───────────────────────────────────────────────────────────────
  if (fetchError) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <AdminBg />
        <AdminCard className="p-8 text-center max-w-md relative z-10">
          <AlertCircle size={32} className="text-rose-400 mx-auto mb-4" />
          <p className="text-sm text-rose-300 mb-4">Could not load analytics. {fetchError}</p>
          <button
            onClick={() => { setIsAuthenticated(false); setFetchError(''); }}
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors border border-white/10 rounded-lg px-4 py-2"
          >
            Go back
          </button>
        </AdminCard>
      </div>
    );
  }

  // ── DASHBOARD ─────────────────────────────────────────────────────────────────
  return (
    <div className="relative space-y-6 pb-10">
      <AdminBg />

      {/* Header */}
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <p className="text-xs font-medium text-gray-500">Admin</p>
        </div>
        <h1 className="text-2xl lg:text-[28px] font-semibold tracking-tight text-white">
          Analytics
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">Users, revenue and AI usage across HARVOX.</p>
      </div>

      {/* Stat cards */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total users"  value={totalUsers}                       icon={Users}      color="#7C3AED" sub="Registered accounts"       delay={0.05} />
        <StatCard title="Pro subscribers"  value={proUsers}                         icon={Crown}      color="#FBBF24" sub="Active Pro accounts"        delay={0.1} />
        <StatCard title="PKR Revenue"      value={`Rs. ${revenue.toLocaleString()}`} icon={CreditCard} color="#34D399" sub="Total approved payments"    delay={0.15} />
        <StatCard title="Active users" value={activeUsers}                       icon={Zap}        color="#22D3EE" sub="Accounts not suspended"         delay={0.2} />
      </div>

      {/* Charts Row 1 */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <AdminCard className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <TrendingUp size={12} className="text-cyan-300" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">Growth</p>
              <p className="text-[15px] font-semibold text-white">New users — last 7 days</p>
            </div>
          </div>
          {growthData.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center text-gray-500 text-sm border border-dashed border-white/[0.08] rounded-xl">No growth data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="adminGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="users" stroke="#22D3EE" strokeWidth={2} fill="url(#adminGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </AdminCard>

        <AdminCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Activity size={12} className="text-violet-300" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">Usage</p>
              <p className="text-[15px] font-semibold text-white">Usage by feature</p>
            </div>
          </div>
          {aiUsagePie.every(p => p.value === 0) ? (
            <div className="h-[200px] flex items-center justify-center text-gray-500 text-sm border border-dashed border-white/[0.08] rounded-xl">No usage data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={aiUsagePie} cx="50%" cy="50%" innerRadius={50} outerRadius={78} paddingAngle={4} dataKey="value">
                  {aiUsagePie.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: '12px', color: '#D1D5DB' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </AdminCard>
      </div>

      {/* Charts Row 2 */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AdminCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Code2 size={12} className="text-violet-300" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">Usage</p>
              <p className="text-[15px] font-semibold text-white">Feature usage</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {COLORS.map((color, i) => <Cell key={i} fill={color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AdminCard>

        <AdminCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Crown size={12} className="text-amber-300" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">Users</p>
              <p className="text-[15px] font-semibold text-white">Most active users</p>
            </div>
          </div>
          <div className="space-y-2">
            {topUsers.length > 0 ? topUsers.map((u, i) => (
              <div key={u.email} className="flex items-center gap-3 py-2.5 px-3 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                <span className="text-xs font-semibold text-gray-500 w-4 shrink-0 tabular-nums">{i + 1}</span>
                <div className="w-9 h-9 rounded-xl bg-violet-600/80 flex items-center justify-center font-semibold text-xs text-white shrink-0">
                  {u.name?.charAt(0) ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{u.name}</p>
                  <p className="text-xs text-gray-500 truncate">{u.email}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold capitalize ${u.subscription === 'pro' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' : 'bg-white/[0.04] text-gray-400 border border-white/10'}`}>
                    {u.subscription}
                  </span>
                  <p className="text-xs text-cyan-300 mt-1 tabular-nums">{u.chats} chats</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 border border-dashed border-white/[0.08] rounded-xl">
                <p className="text-sm text-gray-500">No user data yet.</p>
              </div>
            )}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
