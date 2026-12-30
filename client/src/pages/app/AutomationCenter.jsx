import React, { useState, useEffect } from 'react';
import { automationAPI, devicesAPI } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Music, Globe, MessageCircle, Mail, FolderOpen, Code2, Target,
  AppWindow, Workflow, Zap, Play, Check, XCircle, Plus, Trash2,
  Settings, History, Terminal, Loader2, ShieldAlert, Volume2,
  VolumeX, Maximize, SkipForward, Subtitles, ThumbsUp, Clock,
  Activity, User, PlusCircle, Sparkles, Send, Keyboard, Cpu,
  Laptop, Smartphone, Monitor, MonitorSmartphone, Square, KeyRound,
  Copy, RefreshCw, Wifi, WifiOff, Image as ImageIcon, BatteryMedium
} from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import NeonButton from '../../components/ui/NeonButton';

// Map icon string names to Lucide icons
const ICON_MAP = {
  Music,
  Globe,
  MessageCircle,
  Mail,
  FolderOpen,
  Code2,
  Target,
  AppWindow,
  Workflow
};

/**
 * Calls the desktop agent running on the user's local machine (localhost:8765).
 * This is needed in production where the server can't run PowerShell/exec.
 */
async function callDesktopAgent(action, args, token, agentPort = 8765) {
  const url = `http://127.0.0.1:${agentPort}/execute`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ step: { action, args } }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Agent returned an error');
    return { success: true, message: data.message || 'Executed on your PC.' };
  } catch (err) {
    if (err.message?.includes('fetch') || err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
      throw new Error(
        '🖥️ Desktop Agent not running!\n\nTo use OS automation, start the agent on your PC:\n' +
        '  cd desktop-agent\n  node agent.mjs'
      );
    }
    throw err;
  }
}

export default function AutomationCenter() {
  const { token } = useAuthStore();
  const [modules, setModules] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [myDevices, setMyDevices] = useState([]);
  const [recipeDevice, setRecipeDevice] = useState('');
  const [recipeMsg, setRecipeMsg] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [schedTime, setSchedTime] = useState('09:00');
  useEffect(() => { (async () => {
    try { const r = await automationAPI.getRecipes(); setRecipes(r.data.recipes || []); } catch {}
    try { const d = await devicesAPI.list(); const list = d.data.devices || []; setMyDevices(list); if (list[0]) setRecipeDevice(list[0].id); } catch {}
    try { await automationAPI.runDueSchedules(); const sc = await automationAPI.listSchedules(); setSchedules(sc.data.schedules || []); } catch {}
  })(); }, []);
  const [selectedModule, setSelectedModule] = useState(null);
  const [history, setHistory] = useState([]);
  const [preferences, setPreferences] = useState(null);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modulesError, setModulesError] = useState(null);
  const [activeTab, setActiveTab] = useState('skills'); // skills | history | workflows | preferences
  
  // Execution State
  const [command, setCommand] = useState('');
  const [executionPlan, setExecutionPlan] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [showPlanModal, setShowPlanModal] = useState(false);

  // Settings State
  const [musicPref, setMusicPref] = useState('auto');
  const [pomoMin, setPomoMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [waPerm, setWaPerm] = useState(false);
  const [delPerm, setDelPerm] = useState(false);
  const [gitPerm, setGitPerm] = useState(false);

  // Load Initial Data
  const loadData = async () => {
    try {
      setLoading(true);
      setModulesError(null);
      // allSettled: one failing endpoint (history/preferences/workflows)
      // must not blank the skills list, and vice versa.
      const [modulesRes, historyRes, prefsRes, workflowsRes] = await Promise.allSettled([
        automationAPI.getModules(),
        automationAPI.getHistory({ limit: 15 }),
        automationAPI.getPreferences(),
        automationAPI.getWorkflows()
      ]);

      if (modulesRes.status === 'fulfilled') {
        const loaded = modulesRes.value.data?.modules || [];
        setModules(loaded);
        // Show skills right away instead of an unselected module grid.
        setSelectedModule((prev) => prev || loaded[0] || null);
        if (loaded.length === 0) {
          setModulesError('The server returned no automation modules. The engine registry may not be loaded on the backend yet.');
        }
      } else {
        const err = modulesRes.reason;
        console.error('Failed to load automation modules:', err);
        setModulesError(
          err?.code === 'ECONNABORTED'
            ? 'Loading engine skills timed out. Check your connection and try again.'
            : (err?.response?.data?.message || 'Could not load engine skills from the server. Please try again.')
        );
      }
      if (historyRes.status === 'fulfilled') setHistory(historyRes.value.data?.activities || []);
      if (prefsRes.status === 'fulfilled') setPreferences(prefsRes.value.data?.preferences || null);
      if (workflowsRes.status === 'fulfilled') setWorkflows(workflowsRes.value.data?.workflows || []);

      // Prepopulate form preferences
      if (prefsRes.status === 'fulfilled' && prefsRes.value.data?.preferences) {
        const p = prefsRes.value.data.preferences;
        setMusicPref(p.preferredMusicService || 'auto');
        setPomoMin(p.pomodoroMinutes || 25);
        setBreakMin(p.breakMinutes || 5);
        setWaPerm(p.permissions?.allowWhatsAppSend || false);
        setDelPerm(p.permissions?.allowFileDeletion || false);
        setGitPerm(p.permissions?.allowGitPush || false);
      }
    } catch (err) {
      console.error('Failed to load Automation Engine data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addLog = (text, type = 'info') => {
    setConsoleLogs(prev => [...prev, { text, type, time: new Date().toLocaleTimeString() }]);
  };

  // Quick Action execution (directly execute one step)
  const handleQuickAction = async (action, label, defaultArgs = []) => {
    try {
      addLog(`Initiating quick action: ${label || action}...`, 'info');
      const { data } = await automationAPI.quickAction(action, defaultArgs);

      // ── Production: server returned a desktop-agent proxy instruction ──
      if (data.requiresDesktopAgent) {
        addLog('⚡ Forwarding to your Desktop Agent...', 'info');
        const agentResult = await callDesktopAgent(data.action, data.args, token, data.agentPort);
        addLog(`[Agent] ${agentResult.message}`, 'success');
      } else {
        addLog(`[Success] ${data.message || 'Action executed successfully.'}`, 'success');
        if (data.output) addLog(`[Output] ${data.output}`, 'stdout');
      }

      // Reload history logs
      const historyRes = await automationAPI.getHistory({ limit: 15 });
      setHistory(historyRes.data?.activities || []);
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      addLog(`[Error] Action failed: ${errMsg}`, 'error');
    }
  };

  // Smart natural language parser to generate a client-side execution plan
  const handleGeneratePlan = () => {
    if (!command.trim()) return;

    const lowerCmd = command.toLowerCase().trim();
    let title = 'Custom Automation Sequence';
    let steps = [];

    // Rule-based parsing to construct a visual execution plan
    if (lowerCmd.includes('play') && (lowerCmd.includes('spotify') || lowerCmd.includes('playlist'))) {
      const query = command.replace(/play/i, '').replace(/on spotify/i, '').replace(/playlist/i, '').trim();
      title = `Spotify Stream: ${query || 'Music'}`;
      steps = [
        {
          action: 'spotify_play',
          description: `Open Spotify and search for "${query || 'relaxing music'}"`,
          args: [query || 'relaxing music'],
          agent: 'media',
          estimatedMs: 6000
        }
      ];
    } else if (lowerCmd.includes('play') && lowerCmd.includes('youtube')) {
      const query = command.replace(/play/i, '').replace(/on youtube/i, '').replace(/youtube/i, '').trim();
      title = `YouTube: ${query || 'Music'}`;
      steps = [
        {
          action: 'youtube_play',
          description: `Open browser and play "${query || 'lofi hip hop'}" on YouTube`,
          args: [query || 'lofi hip hop'],
          agent: 'media',
          estimatedMs: 8000
        }
      ];
    } else if (lowerCmd.startsWith('play ') || (lowerCmd.includes('play') && (lowerCmd.includes('song') || lowerCmd.includes('music') || lowerCmd.includes('beat') || lowerCmd.includes('mix') || lowerCmd.includes('track')))) {
      // Generic "play [song name]" → YouTube
      const query = command
        .replace(/^play\s+/i, '')
        .replace(/\bsong\b|\bmusic\b|\bfor me\b|\bplease\b/gi, '')
        .trim();
      title = `▶ Playing: ${query || 'Lofi Beats'}`;
      steps = [
        {
          action: 'youtube_play',
          description: `Search YouTube and auto-play "${query || 'lofi hip hop'}"`,
          args: [query || 'lofi hip hop'],
          agent: 'media',
          estimatedMs: 8000
        }
      ];
    } else if (lowerCmd.includes('search') && lowerCmd.includes('google')) {
      const query = lowerCmd.replace(/search google for/i, '').replace(/search/i, '').replace(/on google/i, '').trim();
      title = `Web Search: ${query}`;
      steps = [
        {
          action: 'search_google',
          description: `Search Google for "${query}"`,
          args: [query],
          agent: 'browser',
          estimatedMs: 2000
        }
      ];
    } else if (lowerCmd.includes('whatsapp') || lowerCmd.includes('message')) {
      // Send WhatsApp message: Ali: message text
      let contact = 'Contact';
      let msg = 'Hello!';
      if (lowerCmd.includes('to')) {
        const parts = command.split(/to/i);
        const contactPart = parts[1]?.trim().split(/[:\s]/);
        contact = contactPart ? contactPart[0] : 'Contact';
        msg = command.substring(command.toLowerCase().indexOf(contact.toLowerCase()) + contact.length).trim().replace(/^:/, '').trim();
      }
      title = `Send WhatsApp to ${contact}`;
      steps = [
        {
          action: 'whatsapp_open_chat',
          description: `Locate contact and open chat window with "${contact}"`,
          args: [contact],
          agent: 'whatsapp',
          estimatedMs: 3000
        },
        {
          action: 'whatsapp_send_message',
          description: `Preview and send message: "${msg}"`,
          args: [contact, msg],
          agent: 'whatsapp',
          sensitive: true,
          estimatedMs: 8000
        }
      ];
    } else if (lowerCmd.includes('folder') || lowerCmd.includes('mkdir') || lowerCmd.includes('directory')) {
      const folderName = lowerCmd.replace(/create folder/i, '').replace(/mkdir/i, '').replace(/create directory/i, '').trim() || 'new-folder';
      title = `Workspace Scaffolding: Create "${folderName}"`;
      steps = [
        {
          action: 'file_create_folder',
          description: `Create directory "${folderName}" in active workspace`,
          args: [folderName],
          agent: 'file',
          estimatedMs: 1000
        }
      ];
    } else if (lowerCmd.includes('pomodoro') || lowerCmd.includes('timer')) {
      const mins = lowerCmd.match(/\d+/) ? lowerCmd.match(/\d+/)[0] : '25';
      title = `Start Focus Timer: ${mins} minutes`;
      steps = [
        {
          action: 'pomodoro_start',
          description: `Activate Pomodoro timer for ${mins} minutes`,
          args: [mins],
          agent: 'productivity',
          estimatedMs: 2000
        }
      ];
    } else if (lowerCmd.includes('focus')) {
      title = 'DND Focus Mode';
      steps = [
        {
          action: 'focus_mode_enable',
          description: 'Close all distracting applications and silent workspace',
          args: [],
          agent: 'productivity',
          estimatedMs: 3000
        }
      ];
    } else if (lowerCmd.includes('study')) {
      title = 'Study Mode Activation';
      steps = [
        {
          action: 'study_mode_enable',
          description: 'Activate study mode (VS Code, close social apps)',
          args: [],
          agent: 'productivity',
          estimatedMs: 5000
        }
      ];
    } else if (lowerCmd.includes('clean') || lowerCmd.includes('organize') || lowerCmd.includes('downloads')) {
      title = 'System Hygiene: Organize Downloads';
      steps = [
        {
          action: 'file_organize_downloads',
          description: 'Organize Windows Downloads folder by file category',
          args: [],
          agent: 'file',
          estimatedMs: 5000
        }
      ];
    } else if (lowerCmd.includes('readme')) {
      title = 'Generate Documentation';
      steps = [
        {
          action: 'dev_generate_readme',
          description: 'Generate README.md and write to workspace root',
          args: ['my-app', 'AI-powered project developed with HARVOX'],
          agent: 'developer',
          estimatedMs: 2000
        }
      ];
    } else {
      // Generic Web search or open app fallback
      title = `Launch Workflow: ${command}`;
      steps = [
        {
          action: 'search_google',
          description: `Search Google for "${command}"`,
          args: [command],
          agent: 'browser',
          estimatedMs: 2000
        }
      ];
    }

    setExecutionPlan({ title, steps });
    setConsoleLogs([]);
    setShowPlanModal(true);
  };

  const handleRunPlan = async () => {
    if (!executionPlan) return;
    setIsExecuting(true);
    setShowPlanModal(false);
    setActiveTab('skills');
    setConsoleLogs([]);
    
    addLog(`Uplinking planned sequence: "${executionPlan.title}"...`, 'info');

    for (let i = 0; i < executionPlan.steps.length; i++) {
      setCurrentStepIdx(i);
      const step = executionPlan.steps[i];
      addLog(`Running step ${i + 1}/${executionPlan.steps.length}: ${step.description}`, 'info');

      try {
        const { data } = await automationAPI.executeStep(step);

        // ── Production: server returned a desktop-agent proxy instruction ──
        if (data.requiresDesktopAgent) {
          addLog('⚡ Forwarding to your Desktop Agent...', 'info');
          const agentResult = await callDesktopAgent(data.action, data.args, token, data.agentPort);
          addLog(`Step ${i + 1} completed via agent: ${agentResult.message}`, 'success');
        } else {
          addLog(`Step ${i + 1} completed: ${data.message || 'Done'}`, 'success');
          if (data.output) addLog(`[Output] ${data.output}`, 'stdout');
        }
      } catch (err) {
        const errMsg = err.response?.data?.error || err.response?.data?.message || err.message;
        addLog(`[Fault] Step ${i + 1} failed: ${errMsg}`, 'error');
        setIsExecuting(false);
        setCurrentStepIdx(-1);
        return;
      }
    }

    setIsExecuting(false);
    setCurrentStepIdx(-1);
    addLog('All steps in sequence executed successfully.', 'success');
    
    // Refresh history
    const historyRes = await automationAPI.getHistory({ limit: 15 });
    setHistory(historyRes.data?.activities || []);
  };

  // Settings Save
  const handleSaveSettings = async () => {
    try {
      addLog('Saving automation preferences...', 'info');
      await automationAPI.savePreferences({
        preferredMusicService: musicPref,
        pomodoroMinutes: pomoMin,
        breakMinutes: breakMin,
        permissions: {
          allowWhatsAppSend: waPerm,
          allowFileDeletion: delPerm,
          allowGitPush: gitPerm
        }
      });
      addLog('Automation preferences saved successfully.', 'success');
      loadData();
    } catch (err) {
      addLog(`Failed to save preferences: ${err.message}`, 'error');
    }
  };

  return (
    <div className="harvox-page min-h-screen bg-transparent text-[#F8FAFC] p-6 space-y-6 select-none font-sans relative overflow-hidden pb-16">
      
      {/* Background Neural Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-950/10 via-[#020617] to-[#020617] pointer-events-none" />
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4 relative z-10">
        <div>
          <span className="text-[10px] font-orbitron font-bold tracking-[0.25em] text-[#A78BFA] uppercase block">
            AI Operating System
          </span>
          <h1 className="text-2xl font-orbitron font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#22D3EE] via-[#A78BFA] to-[#A78BFA]">
            HARVOX Automation Engine
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-black/40 border border-white/5 px-3 py-1.5 rounded-xl text-[10px] font-mono">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]" />
            <span>ENGINE STATUS: ACTIVE</span>
          </div>
          <button 
            onClick={loadData}
            className="p-2 border border-white/5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all"
            title="Reload Data"
          >
            <Activity size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Main Console Box (Command Input) */}
      <div className="grid grid-cols-1 gap-6 relative z-10">
        <GlassCard hover={false} className="border-[#A78BFA]/20 bg-[#0B0F1A]/40">
          <div className="flex flex-col md:flex-row items-stretch gap-3">
            <div className="relative flex-1">
              <Keyboard size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Enter automation command (e.g. 'Play relaxing music on Spotify', 'Start 25 min Pomodoro', 'Organize downloads')..."
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGeneratePlan()}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs font-mono placeholder-gray-700 text-white focus:outline-none focus:border-[#A78BFA]/50 focus:shadow-[0_0_15px_rgba(190,92,246,0.1)] transition-all"
              />
            </div>
            <NeonButton variant="primary" onClick={handleGeneratePlan} className="font-orbitron font-bold text-[11px] tracking-wider py-3">
              <Sparkles size={13} />
              COMPILE PLAN
            </NeonButton>
          </div>
        </GlassCard>
      </div>


      {/* ── One-Click Recipes (your paired device) ── */}
      <div className="relative z-10 bg-black/40 border border-violet-500/20 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-orbitron font-bold text-xs tracking-widest text-white uppercase">One-Click Recipes</h3>
          <select value={recipeDevice} onChange={(e) => setRecipeDevice(e.target.value)} className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white">
            <option value="">Choose your device</option>
            {myDevices.map(d => <option key={d.id} value={d.id}>{d.name} {d.online ? '(online)' : '(offline - will queue)'}</option>)}
          </select>
        </div>
        {myDevices.length === 0 && <p className="text-[11px] text-amber-300">No paired device yet. Pair your laptop or phone from the Devices page first, then recipes run on it.</p>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {recipes.map(r => (
            <button key={r.id} disabled={!recipeDevice} onClick={async () => { try { const res = await automationAPI.runRecipe(r.id, recipeDevice); setRecipeMsg(res.data.message); } catch (e) { setRecipeMsg(e.response?.data?.message || 'Recipe failed.'); } }}
              className="text-left bg-white/5 hover:bg-violet-500/10 border border-white/10 hover:border-violet-400/40 rounded-2xl p-3 disabled:opacity-40 cursor-pointer transition">
              <span className="block text-xs font-bold text-white">{r.title}</span>
              <span className="block text-[10px] text-gray-400 mt-1 leading-relaxed">{r.description}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-gray-400">Daily schedule (Asia/Karachi):</span>
          <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)} className="bg-black/60 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-white" />
          <select id="sched-recipe" className="bg-black/60 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-white">
            {recipes.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
          <button disabled={!recipeDevice} onClick={async () => { try { await automationAPI.createSchedule({ recipeId: document.getElementById('sched-recipe').value, deviceId: recipeDevice, time: schedTime }); const sc = await automationAPI.listSchedules(); setSchedules(sc.data.schedules || []); setRecipeMsg('Schedule saved. It fires when due and queues if your device is offline.'); } catch (e) { setRecipeMsg(e.response?.data?.message || 'Schedule failed.'); } }}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer">Save Schedule</button>
        </div>
        {schedules.length > 0 && <div className="space-y-1">{schedules.map(sc => (
          <div key={sc.id} className="flex items-center justify-between text-[11px] text-gray-300 bg-white/5 rounded-xl px-3 py-2">
            <span>{sc.title} · daily {sc.run_time} PKT</span>
            <button onClick={async () => { await automationAPI.deleteSchedule(sc.id); setSchedules(schedules.filter(x => x.id !== sc.id)); }} className="text-red-300 cursor-pointer">Delete</button>
          </div>))}</div>}
        {recipeMsg && <p className="text-[11px] text-emerald-300 font-mono">{recipeMsg}</p>}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-white/5 pb-2 relative z-10">
        {[
          { id: 'skills', label: 'Engine Skills', icon: Zap },
          { id: 'history', label: 'Telemetry Logs', icon: History },
          { id: 'workflows', label: 'Saved Workflows', icon: Workflow },
          { id: 'preferences', label: 'Guard Policies', icon: Settings },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 text-[10px] font-orbitron font-bold tracking-wider rounded-xl transition-all ${
              activeTab === t.id
                ? 'bg-[#A78BFA]/10 text-[#A78BFA] border border-[#A78BFA]/25'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent'
            }`}
          >
            <t.icon size={12} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Main View Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10 items-start">
        
        {/* Left 2 Columns: Tabs Content */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            
            {/* 1. SKILLS TAB */}
            {activeTab === 'skills' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Loading / error / empty state — never a blank skills tab */}
                {loading && modules.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-[11px] font-mono text-gray-500">
                    <Loader2 size={14} className="animate-spin" /> Loading engine skills…
                  </div>
                ) : modules.length === 0 ? (
                  <GlassCard hover={false} className="border-white/10">
                    <div className="flex flex-col items-center gap-3 py-8 px-6 text-center">
                      <ShieldAlert size={22} className="text-amber-400" />
                      <p className="text-xs font-mono text-gray-400 max-w-md">
                        {modulesError || 'No automation skills are registered yet.'}
                      </p>
                      <button
                        onClick={loadData}
                        className="text-[11px] font-mono text-[#A78BFA] border border-[#A78BFA]/30 hover:border-[#A78BFA]/60 rounded-lg px-3 py-1.5 transition"
                      >
                        Retry
                      </button>
                    </div>
                  </GlassCard>
                ) : null}

                {/* Module Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {modules.map(mod => {
                    const Icon = ICON_MAP[mod.icon] || Zap;
                    const isSelected = selectedModule?.moduleName === mod.moduleName;
                    
                    return (
                      <div 
                        key={mod.moduleName}
                        onClick={() => setSelectedModule(isSelected ? null : mod)}
                      >
                        <GlassCard 
                          hover 
                          className={`border-white/5 transition-all ${
                            isSelected ? 'border-[#A78BFA]/40 shadow-[0_0_15px_rgba(190,92,246,0.1)]' : ''
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <div 
                              className="p-3 rounded-xl border shrink-0" 
                              style={{ 
                                backgroundColor: `${mod.color || '#A78BFA'}0d`, 
                                borderColor: `${mod.color || '#A78BFA'}25`,
                                color: mod.color || '#A78BFA'
                              }}
                            >
                              <Icon size={18} />
                            </div>
                            <div className="space-y-1">
                              <h3 className="font-orbitron font-black text-xs text-white tracking-wide">
                                {mod.name}
                              </h3>
                              <p className="text-[10px] text-gray-500 leading-normal">
                                {mod.description}
                              </p>
                              <span className="text-[11px] font-mono text-gray-600 block uppercase pt-1">
                                {(mod.skills || []).length} skills registered
                              </span>
                            </div>
                          </div>
                        </GlassCard>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Module Detail Panel */}
                {selectedModule && (
                  <GlassCard hover={false} className="border-white/10 bg-[#0B0F1A]/20">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                      <div>
                        <span className="text-[11px] font-mono text-[#A78BFA] block uppercase font-bold">ACTIVE REGISTRY MODULE</span>
                        <h2 className="font-orbitron font-black text-sm text-white">{selectedModule.name} Skills</h2>
                      </div>
                      <button 
                        onClick={() => setSelectedModule(null)} 
                        className="text-xs text-gray-500 hover:text-white"
                      >
                        Close [x]
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(selectedModule.skills || []).map(skill => (
                        <div 
                          key={skill.action}
                          className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5 hover:border-[#A78BFA]/20 transition-all group"
                        >
                          <div>
                            <p className="text-[11px] font-bold text-gray-300">{skill.label}</p>
                            <span className="text-[11px] font-mono text-gray-600 block uppercase">
                              Action: {skill.action}
                            </span>
                            {skill.sensitive && (
                              <span className="inline-block text-[11px] font-orbitron font-bold text-red-400 bg-red-400/10 border border-red-400/20 px-1 py-0.5 rounded mt-1">
                                ⚠️ GUARD CONFIRMATION
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleQuickAction(skill.action, skill.label)}
                            className="p-2 bg-[#A78BFA]/10 text-[#A78BFA] border border-[#A78BFA]/20 hover:bg-[#A78BFA] hover:text-black rounded-lg transition-all"
                            title="Execute Action Directly"
                          >
                            <Play size={10} fill="currentColor" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                )}
              </motion.div>
            )}

            {/* 2. HISTORY TAB */}
            {activeTab === 'history' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <GlassCard hover={false}>
                  <h3 className="font-orbitron font-bold text-xs text-white mb-4">Telemetry Logs & Activities</h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-thin pr-2">
                    {history.map(item => (
                      <div 
                        key={item._id}
                        className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5 hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white/5 rounded-lg border border-white/5">
                            <Activity size={12} className="text-gray-400" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-gray-300">{item.summary}</p>
                            <span className="text-[11px] font-mono text-gray-600 uppercase block">
                              Action: {item.action} • {new Date(item.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {history.length === 0 && (
                      <p className="text-[10px] text-gray-600 text-center py-8">No automation telemetry logged yet.</p>
                    )}
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {/* 3. WORKFLOWS TAB */}
            {activeTab === 'workflows' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <GlassCard hover={false}>
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                    <h3 className="font-orbitron font-bold text-xs text-white">Saved Multi-Step Workflows</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {workflows.map(flow => (
                      <GlassCard key={flow._id} className="border-white/10 bg-[#0B0F1A]/10">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-orbitron font-bold text-xs text-[#A78BFA]">{flow.name}</h4>
                            <p className="text-[10px] text-gray-500 leading-normal">{flow.description}</p>
                          </div>
                        </div>
                        <div className="space-y-1 mb-4 border-t border-white/5 pt-2">
                          {flow.steps.map((st, sIdx) => (
                            <div key={sIdx} className="text-[9px] font-mono text-gray-500 flex items-center gap-1.5">
                              <span className="text-[#22D3EE]">0{sIdx + 1}</span>
                              <span className="truncate">{st.description}</span>
                            </div>
                          ))}
                        </div>
                        <NeonButton
                          variant="secondary"
                          onClick={() => {
                            setExecutionPlan({ title: flow.name, steps: flow.steps });
                            setConsoleLogs([]);
                            setShowPlanModal(true);
                          }}
                          className="w-full text-[9px] font-orbitron tracking-wider py-1.5"
                        >
                          <Play size={10} fill="currentColor" />
                          RUN WORKFLOW
                        </NeonButton>
                      </GlassCard>
                    ))}
                    
                    {/* Add Custom Workflow Placeholder */}
                    <GlassCard hover className="border-dashed border-white/10 flex flex-col items-center justify-center py-10">
                      <PlusCircle size={24} className="text-gray-600 mb-2" />
                      <span className="text-[10px] font-orbitron text-gray-500">Record Custom Workflow</span>
                      <p className="text-[11px] text-gray-600 text-center max-w-[160px] leading-normal mt-1">
                        Use chat voice commands to automatically record custom tasks
                      </p>
                    </GlassCard>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {/* 4. PREFERENCES TAB */}
            {activeTab === 'preferences' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <GlassCard hover={false}>
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-6">
                    <h3 className="font-orbitron font-bold text-xs text-white">System Guard & Safety Policies</h3>
                  </div>

                  <div className="space-y-6">
                    {/* Guard Policies */}
                    <div className="space-y-3">
                      <h4 className="text-[9px] font-orbitron font-bold tracking-wider text-[#A78BFA] uppercase">Execution Guards</h4>
                      
                      <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5">
                        <div>
                          <p className="text-[11px] font-bold text-gray-300">WhatsApp Dispatch Guard</p>
                          <p className="text-[9px] text-gray-500">Require operator verification before transmitting WhatsApp payloads.</p>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={!waPerm} 
                          onChange={(e) => setWaPerm(!e.target.checked)} 
                          className="w-4 h-4 accent-[#A78BFA]"
                        />
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5">
                        <div>
                          <p className="text-[11px] font-bold text-gray-300">Destructive File Operations Guard</p>
                          <p className="text-[9px] text-gray-500">Block or request confirmation for directory delete / unlink actions.</p>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={!delPerm} 
                          onChange={(e) => setDelPerm(!e.target.checked)}
                          className="w-4 h-4 accent-[#A78BFA]"
                        />
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5">
                        <div>
                          <p className="text-[11px] font-bold text-gray-300">GitHub Remote Sync Guard</p>
                          <p className="text-[9px] text-gray-500">Force operator validation before pushing repository trees upstream.</p>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={!gitPerm} 
                          onChange={(e) => setGitPerm(!e.target.checked)}
                          className="w-4 h-4 accent-[#A78BFA]"
                        />
                      </div>
                    </div>

                    {/* App Config */}
                    <div className="space-y-3">
                      <h4 className="text-[9px] font-orbitron font-bold tracking-wider text-[#A78BFA] uppercase">Preference Defaults</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-orbitron uppercase text-gray-500 block">Default Streaming Platform</label>
                          <select 
                            value={musicPref} 
                            onChange={(e) => setMusicPref(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-[#A78BFA]/50"
                          >
                            <option value="auto">Auto-detect Spotify/YouTube</option>
                            <option value="spotify">Spotify Client</option>
                            <option value="youtube">YouTube Web</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] font-orbitron uppercase text-gray-500 block">Focus Period (Min)</label>
                            <input 
                              type="number" 
                              value={pomoMin} 
                              onChange={(e) => setPomoMin(Number(e.target.value))}
                              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-[#A78BFA]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] font-orbitron uppercase text-gray-500 block">Break Period (Min)</label>
                            <input 
                              type="number" 
                              value={breakMin} 
                              onChange={(e) => setBreakMin(Number(e.target.value))}
                              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-[#A78BFA]/50"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-white/5 pt-4">
                      <NeonButton variant="primary" onClick={handleSaveSettings} className="font-orbitron font-bold text-[10px] tracking-wider">
                        SAVE CONFIG POLICIES
                      </NeonButton>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Execution Output Console */}
        <div className="space-y-6">
          <GlassCard hover={false} className="border-white/5 bg-black/30">
            <div className="flex items-center justify-between border-b border-white/5 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Terminal size={14} className="text-[#A78BFA]" />
                <span className="font-orbitron font-bold text-[10px] tracking-wider text-white">Execution Console</span>
              </div>
              {consoleLogs.length > 0 && (
                <button 
                  onClick={() => setConsoleLogs([])} 
                  className="text-[9px] font-mono text-gray-500 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Console Log Area */}
            <div className="h-96 bg-black/60 border border-white/5 rounded-xl p-3 overflow-y-auto font-mono text-[9px] space-y-1 scrollbar-thin select-text">
              {consoleLogs.map((log, i) => (
                <div 
                  key={i} 
                  className={`leading-relaxed whitespace-pre-wrap ${
                    log.type === 'success' 
                      ? 'text-green-400' 
                      : log.type === 'error'
                      ? 'text-rose-400 font-bold'
                      : log.type === 'stdout'
                      ? 'text-cyan-400 pl-2 border-l border-cyan-500/25'
                      : 'text-gray-400'
                  }`}
                >
                  <span className="text-gray-700 mr-1.5">[{log.time}]</span>
                  {log.text}
                </div>
              ))}

              {isExecuting && (
                <div className="flex items-center gap-1.5 text-cyan-400 animate-pulse mt-2">
                  <Loader2 size={10} className="animate-spin" />
                  <span>Processing neural pipeline step...</span>
                </div>
              )}

              {consoleLogs.length === 0 && (
                <div className="text-gray-700 text-center py-20">
                  <Terminal size={18} className="mx-auto opacity-30 mb-2" />
                  <span>Console idle. Submit command or action above.</span>
                </div>
              )}
            </div>

            {/* Running Step Details */}
            {isExecuting && currentStepIdx !== -1 && executionPlan && (
              <div className="mt-4 p-3 rounded-xl bg-[#A78BFA]/5 border border-[#A78BFA]/20">
                <span className="text-[11px] font-orbitron font-bold tracking-wider text-[#A78BFA] uppercase block">
                  EXECUTING STEP {currentStepIdx + 1} OF {executionPlan.steps.length}
                </span>
                <p className="text-xs font-semibold text-white mt-1">
                  {executionPlan.steps[currentStepIdx].description}
                </p>
                <div className="mt-2 bg-white/5 h-1.5 w-full rounded-full overflow-hidden">
                  <div 
                    className="bg-[#A78BFA] h-full transition-all duration-300"
                    style={{ width: `${((currentStepIdx + 1) / executionPlan.steps.length) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* Plan Preview Approval Modal */}
      {showPlanModal && executionPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#0b0816] border border-[#A78BFA]/35 rounded-2xl p-6 max-w-md w-full shadow-[0_0_50px_rgba(190,92,246,0.15)] relative overflow-hidden">
            
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#A78BFA] to-transparent" />
            
            <div className="flex items-center gap-2 text-yellow-400 mb-2">
              <ShieldAlert size={16} />
              <span className="text-[9px] font-orbitron font-bold tracking-widest uppercase">Operator Auth Required</span>
            </div>

            <h3 className="font-orbitron font-black text-sm text-white tracking-wide mb-3">
              {executionPlan.title}
            </h3>

            {/* Steps list */}
            <div className="space-y-2 mb-6">
              {executionPlan.steps.map((st, i) => (
                <div key={i} className="flex gap-3 p-3 rounded-xl bg-black/40 border border-white/5 text-left items-start">
                  <span className="text-[10px] font-mono text-gray-500 mt-0.5">0{i + 1}</span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[11px] font-semibold text-gray-300">{st.description}</p>
                      {st.sensitive && (
                        <span className="text-[11px] font-orbitron font-bold text-red-400 border border-red-400/25 px-1 py-0.2 rounded bg-red-400/5">
                          SENSITIVE
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-gray-600 block uppercase mt-0.5">
                      Action: {st.action} ({st.args.join(', ') || 'no arguments'})
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 border-t border-white/5 pt-4">
              <button
                onClick={() => setShowPlanModal(false)}
                className="px-4 py-2 border border-white/10 hover:bg-white/5 rounded-xl text-[10px] font-orbitron font-bold tracking-wider text-gray-400 hover:text-white transition-all"
              >
                ABORT PLAN
              </button>
              <button
                onClick={handleRunPlan}
                className="flex items-center gap-1.5 px-5 py-2 bg-[#A78BFA] hover:bg-[#a844de] text-black font-orbitron font-black text-[10px] tracking-wider rounded-xl shadow-lg shadow-[#A78BFA]/10 transition-all hover:scale-102"
              >
                <Play size={10} fill="currentColor" />
                ALLOW UPLINK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DEVICES PAGE — paired laptop/mobile companion (route: /app/devices)
// Lives in this existing file by design (no new files). Data comes from
// /api/devices (see server/server.js): online status from companion
// heartbeats, one-time account-bound pairing codes, task queue + history,
// stop requests, and latest screenshots sent by the companion.
// ─────────────────────────────────────────────────────────────────────────────

const DEVICE_STATUS_META = {
  queued: { label: 'Queued', cls: 'text-amber-300 border-amber-400/30 bg-amber-400/10' },
  running: { label: 'Running', cls: 'text-cyan-300 border-cyan-400/30 bg-cyan-400/10' },
  stop_requested: { label: 'Stopping…', cls: 'text-orange-300 border-orange-400/30 bg-orange-400/10' },
  completed: { label: 'Completed', cls: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10' },
  failed: { label: 'Failed', cls: 'text-red-300 border-red-400/30 bg-red-400/10' },
  stopped: { label: 'Stopped', cls: 'text-gray-300 border-white/15 bg-white/5' },
};

function deviceTimeAgo(iso) {
  if (!iso) return 'never';
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 10) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}

function DeviceTypeIcon({ type, size = 20 }) {
  if (type === 'mobile') return <Smartphone size={size} />;
  if (type === 'desktop') return <Monitor size={size} />;
  return <Laptop size={size} />;
}

export function DevicesPage() {
  const [devices, setDevices] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pairing, setPairing] = useState(null); // { code, expiresAt }
  const [pairingBusy, setPairingBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const [taskDeviceId, setTaskDeviceId] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInstruction, setTaskInstruction] = useState('');
  const [sendingTask, setSendingTask] = useState(false);
  const [stoppingId, setStoppingId] = useState('');
  const [unpairConfirmId, setUnpairConfirmId] = useState('');
  const [screenshot, setScreenshot] = useState(null); // { src, deviceName, receivedAt }
  const [screenshotBusyId, setScreenshotBusyId] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const { data } = await devicesAPI.list();
      setDevices(data.devices || []);
      setTasks(data.tasks || []);
      setError('');
      setTaskDeviceId((prev) => prev || (data.devices?.find((d) => d.online)?.id || data.devices?.[0]?.id || ''));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your devices. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(true);
    // One combined poll every 10s; paused while the tab is hidden.
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') load(false);
    }, 10000);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    if (!pairing) return undefined;
    const tick = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [pairing]);

  const pairingSecondsLeft = pairing
    ? Math.max(0, Math.round((new Date(pairing.expiresAt).getTime() - nowTick) / 1000))
    : 0;

  const generateCode = async () => {
    setPairingBusy(true);
    setNotice('');
    try {
      const { data } = await devicesAPI.createPairingCode();
      setNowTick(Date.now());
      setPairing({ code: data.code, expiresAt: data.expiresAt });
      setCopied(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate a pairing code. Please try again.');
    } finally {
      setPairingBusy(false);
    }
  };

  const copyCode = async () => {
    if (!pairing) return;
    try {
      await navigator.clipboard.writeText(pairing.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable; code stays visible to type manually */ }
  };

  const sendTask = async () => {
    if (!taskDeviceId || (!taskTitle.trim() && !taskInstruction.trim())) return;
    setSendingTask(true);
    setNotice('');
    try {
      await devicesAPI.createTask({
        deviceId: taskDeviceId,
        title: taskTitle.trim(),
        instruction: taskInstruction.trim(),
      });
      setTaskTitle('');
      setTaskInstruction('');
      setNotice('Task sent. It will start when the device picks it up.');
      await load(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send the task. Please try again.');
    } finally {
      setSendingTask(false);
    }
  };

  const stopTask = async (taskId) => {
    setStoppingId(taskId);
    try {
      await devicesAPI.stopTask(taskId);
      await load(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not stop the task.');
    } finally {
      setStoppingId('');
    }
  };

  const unpair = async (deviceId) => {
    try {
      await devicesAPI.unpair(deviceId);
      setUnpairConfirmId('');
      setNotice('Device unpaired. Its access token no longer works.');
      await load(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not unpair the device.');
    }
  };

  const viewScreenshot = async (device) => {
    setScreenshotBusyId(device.id);
    try {
      const { data } = await devicesAPI.getScreenshot(device.id);
      setScreenshot({ src: data.screenshot, deviceName: device.name, receivedAt: data.receivedAt });
    } catch (err) {
      setError(err.response?.data?.message || 'No screenshot available from this device yet.');
    } finally {
      setScreenshotBusyId('');
    }
  };

  const onlineCount = devices.filter((d) => d.online).length;
  const activeTasks = tasks.filter((t) => ['queued', 'running', 'stop_requested'].includes(t.status));

  return (
    <div className="harvox-page min-h-screen bg-transparent text-[#F8FAFC] p-4 sm:p-6 space-y-6 font-sans relative overflow-hidden pb-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/10 via-[#020617] to-[#020617] pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4 relative z-10">
        <div>
          <span className="text-[10px] font-orbitron font-bold tracking-[0.25em] text-[#22D3EE] uppercase block">
            Companion Devices
          </span>
          <h1 className="text-2xl font-orbitron font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#22D3EE] via-[#A78BFA] to-[#A78BFA]">
            Devices
          </h1>
          <p className="text-xs text-gray-400 mt-1 max-w-xl">
            Pair your laptop or mobile with HARVOX, see live online status, send tasks, and stop anything that is running.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-black/40 border border-white/5 px-3 py-1.5 rounded-xl text-[10px] font-mono">
            <span className={`w-2 h-2 rounded-full ${onlineCount ? 'bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]' : 'bg-gray-600'}`} />
            <span>{onlineCount} OF {devices.length} ONLINE</span>
          </div>
          <button
            onClick={() => load(true)}
            className="p-2.5 border border-white/5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all"
            title="Refresh devices"
            aria-label="Refresh devices"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="relative z-10 flex items-start gap-3 rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs text-red-200">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => load(true)} className="font-bold underline underline-offset-2 hover:text-white">Retry</button>
        </div>
      )}
      {notice && (
        <div className="relative z-10 flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200">
          <Check size={16} className="shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Pair a device */}
      <GlassCard hover={false} className="border-[#22D3EE]/20 bg-[#0B0F1A]/40 relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-center gap-5">
          <div className="flex-1 space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-orbitron font-bold tracking-wide text-white">
              <KeyRound size={16} className="text-[#22D3EE]" /> Pair a new device
            </h2>
            <ol className="text-xs text-gray-400 space-y-1 list-decimal list-inside">
              <li>Generate a pairing code below.</li>
              <li>Open the HARVOX companion on your laptop or mobile and enter the code.</li>
              <li>The device appears here and stays linked to your account.</li>
            </ol>
            <p className="text-[11px] text-gray-500">
              Codes are bound to your account, expire in 10 minutes, and work only once. Generating a new code cancels the previous one.
            </p>
          </div>
          <div className="shrink-0 w-full lg:w-auto">
            {pairing && pairingSecondsLeft > 0 ? (
              <div className="rounded-2xl border border-[#22D3EE]/30 bg-black/50 px-5 py-4 text-center">
                <div className="font-mono text-3xl sm:text-4xl font-black tracking-[0.2em] text-white">{pairing.code}</div>
                <div className="mt-2 flex items-center justify-center gap-3 text-[11px] text-gray-400">
                  <span className="inline-flex items-center gap-1"><Clock size={12} /> Expires in {Math.floor(pairingSecondsLeft / 60)}:{String(pairingSecondsLeft % 60).padStart(2, '0')}</span>
                  <button onClick={copyCode} className="inline-flex items-center gap-1 font-semibold text-[#22D3EE] hover:text-white">
                    {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button onClick={generateCode} disabled={pairingBusy} className="font-semibold text-gray-300 hover:text-white disabled:opacity-50">
                    New code
                  </button>
                </div>
              </div>
            ) : (
              <NeonButton variant="primary" onClick={generateCode} disabled={pairingBusy} className="font-orbitron font-bold text-[11px] tracking-wider py-3 w-full lg:w-auto justify-center">
                {pairingBusy ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                {pairing ? 'CODE EXPIRED — GENERATE NEW' : 'GENERATE PAIRING CODE'}
              </NeonButton>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Device cards */}
      <section className="relative z-10 space-y-3">
        <h2 className="text-sm font-orbitron font-bold tracking-wide text-white flex items-center gap-2">
          <MonitorSmartphone size={16} className="text-[#A78BFA]" /> Paired devices
        </h2>
        {loading && devices.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 rounded-2xl border border-white/5 bg-white/[0.03] animate-pulse" />
            ))}
          </div>
        ) : devices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-black/30 px-5 py-10 text-center">
            <MonitorSmartphone size={32} className="mx-auto text-gray-600" />
            <p className="mt-3 text-sm font-semibold text-gray-300">No devices paired yet</p>
            <p className="mt-1 text-xs text-gray-500">Generate a pairing code above and enter it in the HARVOX companion on your laptop or mobile.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {devices.map((device) => (
              <GlassCard key={device.id} hover={false} className={`bg-[#0B0F1A]/40 ${device.online ? 'border-emerald-400/20' : 'border-white/5'}`}>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl border ${device.online ? 'text-emerald-300 border-emerald-400/25 bg-emerald-400/10' : 'text-gray-500 border-white/10 bg-white/5'}`}>
                      <DeviceTypeIcon type={device.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white leading-tight break-words">{device.name}</p>
                      <p className="text-[11px] text-gray-500 capitalize">
                        {device.type}{device.platform ? ` · ${device.platform}` : ''}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${device.online ? 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10' : 'text-gray-400 border-white/10 bg-white/5'}`}>
                      {device.online ? <Wifi size={11} /> : <WifiOff size={11} />}
                      {device.online ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
                    <span>Last seen {deviceTimeAgo(device.lastSeenAt)}</span>
                    <span>Paired {deviceTimeAgo(device.pairedAt)}</span>
                    {device.battery !== null && device.battery !== undefined && (
                      <span className="inline-flex items-center gap-1"><BatteryMedium size={12} /> {device.battery}%</span>
                    )}
                  </div>

                  {device.runningTask ? (
                    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-3 py-2.5">
                      <p className="text-[10px] font-orbitron font-bold tracking-wider text-cyan-300">RUNNING NOW</p>
                      <p className="mt-0.5 text-xs font-semibold text-white break-words">{device.runningTask.title}</p>
                      <button
                        onClick={() => stopTask(device.runningTask.id)}
                        disabled={stoppingId === device.runningTask.id || device.runningTask.status === 'stop_requested'}
                        className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-400/20 disabled:opacity-50"
                      >
                        {stoppingId === device.runningTask.id ? <Loader2 size={12} className="animate-spin" /> : <Square size={12} fill="currentColor" />}
                        {device.runningTask.status === 'stop_requested' ? 'Stopping…' : 'Stop task'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-600">{device.online ? 'Idle — ready for a task.' : 'Offline — tasks will queue until it reconnects.'}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => viewScreenshot(device)}
                      disabled={!device.lastScreenshotAt || screenshotBusyId === device.id}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-gray-200 hover:bg-white/10 disabled:opacity-40"
                      title={device.lastScreenshotAt ? `Latest screenshot ${deviceTimeAgo(device.lastScreenshotAt)}` : 'No screenshot received yet'}
                    >
                      {screenshotBusyId === device.id ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />}
                      Latest screenshot
                    </button>
                    {unpairConfirmId === device.id ? (
                      <>
                        <button onClick={() => unpair(device.id)} className="inline-flex min-h-[36px] items-center rounded-lg border border-red-400/40 bg-red-400/15 px-3 py-1.5 text-[11px] font-bold text-red-200">
                          Confirm unpair
                        </button>
                        <button onClick={() => setUnpairConfirmId('')} className="inline-flex min-h-[36px] items-center rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-gray-300">
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setUnpairConfirmId(device.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-gray-400 hover:text-red-200 hover:border-red-400/30"
                      >
                        <Trash2 size={12} /> Unpair
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </section>

      {/* Send a task */}
      <GlassCard hover={false} className="border-[#A78BFA]/20 bg-[#0B0F1A]/40 relative z-10">
        <h2 className="flex items-center gap-2 text-sm font-orbitron font-bold tracking-wide text-white">
          <Send size={15} className="text-[#A78BFA]" /> Send a task to a device
        </h2>
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-3">
          <select
            value={taskDeviceId}
            onChange={(e) => setTaskDeviceId(e.target.value)}
            disabled={devices.length === 0}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#A78BFA]/50 disabled:opacity-50"
            aria-label="Choose device"
          >
            {devices.length === 0 && <option value="">No paired device</option>}
            {devices.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.online ? 'online' : 'offline'})</option>
            ))}
          </select>
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task title (e.g. Open my project folder)"
            maxLength={140}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#A78BFA]/50"
          />
        </div>
        <textarea
          value={taskInstruction}
          onChange={(e) => setTaskInstruction(e.target.value)}
          placeholder="Describe exactly what the device should do…"
          rows={3}
          maxLength={4000}
          className="mt-3 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#A78BFA]/50 resize-y"
        />
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <NeonButton
            variant="primary"
            onClick={sendTask}
            disabled={sendingTask || !taskDeviceId || (!taskTitle.trim() && !taskInstruction.trim())}
            className="font-orbitron font-bold text-[11px] tracking-wider py-3 justify-center disabled:opacity-50"
          >
            {sendingTask ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
            SEND TASK
          </NeonButton>
          <p className="text-[11px] text-gray-500">
            {activeTasks.length > 0
              ? `${activeTasks.length} task${activeTasks.length === 1 ? '' : 's'} queued or running. Offline devices pick tasks up when they reconnect.`
              : 'Offline devices pick tasks up automatically when they reconnect.'}
          </p>
        </div>
      </GlassCard>

      {/* Task history */}
      <section className="relative z-10 space-y-3">
        <h2 className="text-sm font-orbitron font-bold tracking-wide text-white flex items-center gap-2">
          <History size={16} className="text-[#22D3EE]" /> Task history
        </h2>
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-black/30 px-5 py-8 text-center text-xs text-gray-500">
            No tasks yet. Send your first task above and its progress and result will appear here.
          </div>
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task) => {
              const meta = DEVICE_STATUS_META[task.status] || DEVICE_STATUS_META.queued;
              const canStop = task.status === 'queued' || task.status === 'running';
              return (
                <div key={task.id} className="rounded-2xl border border-white/5 bg-[#0B0F1A]/50 px-4 py-3.5">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <p className="text-xs font-bold text-white break-words">{task.title}</p>
                      {task.instruction && task.instruction !== task.title && (
                        <p className="mt-0.5 text-[11px] text-gray-400 break-words">{task.instruction}</p>
                      )}
                      <p className="mt-1.5 text-[11px] text-gray-500">
                        {task.deviceName} · sent {deviceTimeAgo(task.createdAt)}
                        {task.finishedAt ? ` · finished ${deviceTimeAgo(task.finishedAt)}` : ''}
                        {task.hasScreenshot ? ' · screenshot attached' : ''}
                      </p>
                      {task.result && <p className="mt-1.5 text-[11px] text-emerald-200/90 break-words">{task.result}</p>}
                      {task.error && <p className="mt-1.5 text-[11px] text-red-300 break-words">{task.error}</p>}
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.cls}`}>{meta.label}</span>
                    {canStop && (
                      <button
                        onClick={() => stopTask(task.id)}
                        disabled={stoppingId === task.id}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-400/20 disabled:opacity-50"
                      >
                        {stoppingId === task.id ? <Loader2 size={12} className="animate-spin" /> : <Square size={12} fill="currentColor" />}
                        Stop
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Screenshot viewer */}
      <AnimatePresence>
        {screenshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
            onClick={() => setScreenshot(null)}
            role="dialog"
            aria-label={`Latest screenshot from ${screenshot.deviceName}`}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-4xl rounded-2xl border border-white/10 bg-[#0B0F1A] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{screenshot.deviceName}</p>
                  <p className="text-[11px] text-gray-500">Screenshot received {deviceTimeAgo(screenshot.receivedAt)}</p>
                </div>
                <button
                  onClick={() => setScreenshot(null)}
                  className="p-2 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5"
                  aria-label="Close screenshot"
                >
                  <XCircle size={16} />
                </button>
              </div>
              <img src={screenshot.src} alt={`Screen of ${screenshot.deviceName}`} className="w-full max-h-[75vh] object-contain rounded-xl bg-black" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
