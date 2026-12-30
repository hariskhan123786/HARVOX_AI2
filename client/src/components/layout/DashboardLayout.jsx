import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Code2, LayoutDashboard, MessageSquare, Mic, MonitorPlay, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import RightPanel from './RightPanel';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { cn } from '../../utils/cn';


const DOCK_ITEMS = [
  { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/app/chat', icon: MessageSquare, label: 'AI Chat' },
  { to: '/app/code-generator', icon: Code2, label: 'Code' },
  { to: '/app/voice', icon: Mic, label: 'Voice' },
  { to: '/app/workspace/1', icon: MonitorPlay, label: 'Workspace' },
  { to: '/app/settings', icon: Settings, label: 'Settings' },
];

// Aceternity FloatingDock / Magic UI Dock style, in existing layout file
function AppDock() {
  return (
    <nav aria-label="Quick navigation" className="app-dock">
      {DOCK_ITEMS.map(({ to, icon: Icon, label }) => (
        <NavLink key={to} to={to} aria-label={label} className={({ isActive }) => `app-dock-item${isActive ? ' is-active' : ''}`}>
          <Icon size={19} />
          <span className="app-dock-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default function DashboardLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const loadUser = useAuthStore((s) => s.loadUser);
  const { isCollapsed } = useSidebarStore();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const isChatPage = location.pathname === '/app/chat';

  if (isChatPage) {
    return (
      <div className="harvox-page flex h-[100dvh] w-full max-w-full bg-transparent overflow-hidden">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="harvox-page flex min-h-[100dvh] w-full max-w-full overflow-x-clip bg-transparent">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className={cn(
        "flex min-w-0 w-full max-w-full flex-1 flex-col transition-all duration-300",
        isCollapsed ? "lg:ml-[72px]" : "lg:ml-64"
      )}>
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <div className="flex min-w-0 flex-1 overflow-hidden">
          <main className="min-w-0 max-w-full flex-1 overflow-x-clip overflow-y-auto px-3 pb-28 pt-4 sm:p-4 sm:pb-28 lg:p-6 lg:pb-28">
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 20, scale: 0.95, rotateX: -10 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                  exit={{ opacity: 0, y: -20, scale: 0.95, rotateX: 10 }}
                  transition={{ duration: 0.4, type: 'spring', bounce: 0.3 }}
                  style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
                  className="h-full w-full min-w-0 max-w-full"
                >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
          <RightPanel />
        </div>
        <AppDock />
      </div>
    </div>
  );
}
