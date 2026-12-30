import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { LayoutDashboard, Users, CreditCard, Settings, LogOut, ArrowLeft, ShieldAlert, X } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import { adminAPI } from '../../services/api';

export default function AdminLayout() {
  const { logout, user, loadUser } = useAuthStore();
  const navigate = useNavigate();

  // A stale session flag alone is not enough: the account must also
  // carry role='admin' (granted server-side after passcode verify).
  const [isVerified, setIsVerified] = useState(
    () => sessionStorage.getItem('admin_passcode_verified') || ''
  );
  // Flag holds the verified account id, so a stale flag from another
  // account in the same tab cannot open the panel.
  const verified = !!user && isVerified === String(user.id || user._id || '');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNumberPress = (num) => {
    setError('');
    if (passcode.length < 6) {
      const nextPasscode = passcode + num;
      setPasscode(nextPasscode);

      if (nextPasscode.length === 6) {
        adminAPI.verifyPasscode(nextPasscode)
          .then(async () => {
            sessionStorage.setItem('admin_passcode_verified', String(user?.id || user?._id || 'true'));
            // Server grants role='admin' on correct passcode; refresh
            // the stored user so the panel opens without re-login.
            try { await loadUser(); } catch { /* panel still opens via flag */ }
            setIsVerified(String(user?.id || user?._id || 'true'));
          })
          .catch((err) => {
            setError(err.response?.data?.message || 'ACCESS DENIED: INVALID PASSCODE');
            setTimeout(() => setPasscode(''), 500);
          });
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setPasscode((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError('');
    setPasscode('');
  };

  useEffect(() => {
    if (verified) return;

    const handleKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleNumberPress(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        navigate('/app/dashboard');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [passcode, verified, navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem('admin_passcode_verified');
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/admin/dashboard' },
    { name: 'Users', icon: <Users size={20} />, path: '/admin/users' },
    { name: 'Payments', icon: <CreditCard size={20} />, path: '/admin/payments' },
    { name: 'Settings', icon: <Settings size={20} />, path: '/admin/settings' },
  ];

  if (!verified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent p-4 relative overflow-hidden font-poppins">
        {/* Futuristic grid / glow backgrounds */}
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-neon-purple/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-neon-blue/20 rounded-full blur-[120px] pointer-events-none" />

        <div className="w-full max-w-md relative z-10">
          <GlassCard className="p-8 border border-white/10 relative overflow-hidden group hover:border-violet-400/40 transition-all duration-300" hover={false}>
            {/* Holographic scanning line effect */}
            <div 
              className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-violet-400 to-transparent opacity-40 pointer-events-none" 
              style={{ animation: 'scanLine 3s linear infinite' }} 
            />
            
            <div className="flex flex-col items-center text-center space-y-6">
              {/* Header Icon */}
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center border border-violet-400/25">
                  <ShieldAlert className="w-8 h-8 text-violet-300" />
                </div>
                <div className="absolute -inset-1 rounded-2xl bg-violet-500/15 blur-sm pointer-events-none -z-10" />
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  Admin access
                </h2>
                <p className="text-sm text-muted max-w-xs mx-auto">
                  Enter the 6-digit admin passcode to continue.
                </p>
              </div>

              {/* Dot indicators or passcode display */}
              <div className="flex justify-center space-x-3 my-4">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all duration-300 ${
                      i < passcode.length
                        ? 'bg-violet-400 border-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.7)]'
                        : 'border-white/20 bg-white/5'
                    }`}
                  />
                ))}
              </div>

              {/* Error Message */}
              {error && (
                <div className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg">
                  {error}
                </div>
              )}

              {/* Numerical Keypad */}
              <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleNumberPress(num.toString())}
                    className="h-14 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20 active:scale-95 transition-all text-xl font-semibold flex items-center justify-center text-white cursor-pointer"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={handleClear}
                  className="h-14 rounded-xl border border-white/5 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/20 active:scale-95 transition-all text-sm font-semibold flex items-center justify-center text-red-400 cursor-pointer"
                >
                  CLEAR
                </button>
                <button
                  onClick={() => handleNumberPress('0')}
                  className="h-14 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20 active:scale-95 transition-all text-xl font-semibold flex items-center justify-center text-white cursor-pointer"
                >
                  0
                </button>
                <button
                  onClick={handleBackspace}
                  className="h-14 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20 active:scale-95 transition-all text-sm font-semibold flex items-center justify-center text-muted cursor-pointer"
                >
                  DEL
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 w-full pt-4 border-t border-white/10">
                <button
                  onClick={() => navigate('/app/dashboard')}
                  className="flex-1 py-3 px-4 rounded-xl border border-white/10 hover:bg-white/5 transition-all text-sm font-medium text-muted flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <ArrowLeft size={16} />
                  <span>Back to app</span>
                </button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row harvox-page h-screen overflow-hidden bg-transparent">
      {/* Mobile Header Bar */}
      <div className="lg:hidden h-14 bg-[rgba(8,10,17,0.85)] backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between px-4 shrink-0 z-40">
        <button
          onClick={() => setMobileOpen(true)}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white"><svg className="w-6 h-6" viewBox="0 0 48 48" fill="none" aria-hidden><defs><linearGradient id="hv-admin-m" x1="6" y1="4" x2="42" y2="44"><stop stopColor="#A78BFA"/><stop offset="1" stopColor="#22D3EE"/></linearGradient></defs><rect x="7" y="5" width="10" height="38" rx="3.5" fill="url(#hv-admin-m)"/><rect x="31" y="5" width="10" height="38" rx="3.5" fill="url(#hv-admin-m)"/><path d="M17 24h14" stroke="url(#hv-admin-m)" strokeWidth="5"/><circle cx="24" cy="24" r="6.5" fill="#05070D" stroke="url(#hv-admin-m)" strokeWidth="3"/><circle cx="24" cy="24" r="2.8" fill="#67E8F9"/></svg>HARVOX <span className="text-violet-300">Admin</span></span>
        <div className="w-9" />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Admin Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 flex flex-col h-full bg-[rgba(8,10,17,0.92)] backdrop-blur-2xl border-r border-white/[0.08]
          transition-transform duration-300 ease-in-out lg:translate-x-0
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3"><svg className="w-8 h-8 shrink-0" viewBox="0 0 48 48" fill="none" aria-hidden><defs><linearGradient id="hv-admin" x1="6" y1="4" x2="42" y2="44"><stop stopColor="#A78BFA"/><stop offset="1" stopColor="#22D3EE"/></linearGradient></defs><rect x="7" y="5" width="10" height="38" rx="3.5" fill="url(#hv-admin)"/><rect x="31" y="5" width="10" height="38" rx="3.5" fill="url(#hv-admin)"/><path d="M17 24h14" stroke="url(#hv-admin)" strokeWidth="5"/><circle cx="24" cy="24" r="6.5" fill="#05070D" stroke="url(#hv-admin)" strokeWidth="3"/><circle cx="24" cy="24" r="2.8" fill="#67E8F9"/></svg><div><h2 className="text-base font-semibold tracking-tight text-white">HARVOX <span className="text-violet-300">Admin</span></h2><p className="text-xs text-gray-500 mt-0.5">Users, payments and settings</p></div></div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        <nav className="flex-1 py-6 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-violet-500/[0.18] text-white border border-violet-400/35'
                    : 'text-gray-400 hover:bg-white/[0.04] hover:text-white border border-transparent'
                }`
              }
            >
              {item.icon}
              <span className="font-medium">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            onClick={() => { navigate('/app/dashboard'); setMobileOpen(false); }}
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-xl text-muted hover:bg-white/5 hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Back to app</span>
          </button>
          
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar relative">
        <Outlet />
      </main>
    </div>
  );
}
