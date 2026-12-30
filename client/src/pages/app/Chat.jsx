import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home, MessageSquare, Mic, Cpu, FolderKanban, Brain, Terminal, Image as ImageIcon,
  Sparkles, Paperclip, ArrowUp, ChevronDown, Clock, X, Bell,
  Download, Cpu as CpuIcon, HardDrive, Wifi, Plus, Crown, ArrowRight,
  FileText, Lightbulb, Briefcase, Bot, User, Menu, ChevronLeft, ChevronRight,
  Search, Trash2, LogOut, RotateCcw, History, Zap, AlertTriangle,
  BookOpen, Code2, PenLine, Folder, Tag, Pencil, Check
} from 'lucide-react';
import { aiAPI, chatAPI, compareAPI, webSearchAPI, imageAPI, devicesAPI } from '../../services/api';
import Sidebar from '../../components/layout/Sidebar';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { cn } from '../../utils/cn';
import {
  AI_PROVIDERS, getDefaultModelForProvider, getModelById,
} from '../../config/aiModels';
import ModelSelector from '../../components/chat/ModelSelector';
import ModeSelector from '../../components/chat/ModeSelector';
import ChatMessage from '../../components/chat/ChatMessage';
import ChatErrorBoundary from '../../components/chat/ChatErrorBoundary';
import { saveAs } from 'file-saver';

// ============================================================
// 🔧 PARTICLE BACKGROUND
// ============================================================
const ParticleBackground = () => {
  const chars = ['0', '1', '<', '>', '{', '}', '[', ']', '+', '_', '/', '\\'];
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id:    i,
    char:  chars[Math.floor(Math.random() * chars.length)],
    size:  Math.random() * 8 + 8,
    x:     Math.random() * 100,
    y:     Math.random() * 100,
    delay: Math.random() * 5,
    dur:   Math.random() * 15 + 15,
    opacity: Math.random() * 0.15 + 0.05
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 select-none font-mono">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute text-neon-blue/30 animate-pulse"
          style={{
            fontSize:         `${p.size}px`,
            left:             `${p.x}%`,
            top:              `${p.y}%`,
            opacity:          p.opacity,
            animationDelay:   `${p.delay}s`,
            animationDuration:`${p.dur}s`,
          }}
        >
          {p.char}
        </div>
      ))}
      <div className="absolute top-1/4 left-1/3 w-64 h-64 bg-neon-purple/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-neon-blue/5 rounded-full blur-3xl" />
    </div>
  );
};

// ============================================================
// 🔮 DYNAMIC PURPLE GLASS ORB
// ============================================================
const PurpleGlassOrb = ({ isCompact }) => {
  return (
    <div className={`absolute pointer-events-none transition-all duration-[1200ms] ease-expo ${
      isCompact
        ? 'top-4 right-28 w-36 h-36 opacity-20 blur-2xl scale-50'
        : 'top-[10%] left-1/2 -translate-x-1/2 w-80 h-80 sm:w-[500px] sm:h-[500px] opacity-75 z-0'
    }`}>
      {/* Background Glow Layer */}
      <motion.div
        animate={{
          borderRadius: [
            "45% 55% 70% 30% / 45% 45% 55% 55%",
            "70% 30% 55% 45% / 60% 40% 60% 40%",
            "45% 55% 70% 30% / 45% 45% 55% 55%"
          ],
          rotate: [0, 180, 360],
          scale: [1, 1.05, 0.95, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute inset-0 bg-gradient-to-tr from-neon-purple/20 via-neon-blue/15 to-transparent blur-3xl"
      />

      {/* Glass Body with Specular Highlights */}
      {!isCompact && (
        <motion.div
          animate={{
            borderRadius: [
              "50% 50% 48% 52% / 52% 48% 52% 48%",
              "48% 52% 50% 50% / 50% 50% 48% 52%",
              "50% 50% 48% 52% / 52% 48% 52% 48%"
            ],
            rotate: [360, 180, 0],
            y: [0, -15, 10, 0],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute inset-8 bg-gradient-to-br from-white/5 via-neon-purple/10 to-neon-blue/5 rounded-full border border-neon-purple/20 backdrop-blur-[6px] shadow-[inset_0_4px_20px_rgba(255,255,255,0.1),0_20px_60px_rgba(138,43,226,0.15)] flex items-center justify-center overflow-hidden"
        >
          {/* Specular glass reflection streak */}
          <div className="absolute top-6 left-12 w-64 h-32 bg-gradient-to-b from-white/10 to-transparent rounded-full transform -rotate-12 blur-[2px]" />
          
          {/* Internal Energy core */}
          <div className="absolute w-40 h-40 bg-gradient-to-tr from-neon-purple/20 to-neon-blue/20 rounded-full filter blur-2xl animate-pulse" />
        </motion.div>
      )}
    </div>
  );
};

// ============================================================
// 🔧 SYSTEM STATUS PANEL
// ============================================================
const SystemStatusPanel = ({ provider, model, messageCount, measuredMs }) => {
  // Only a real measured response time is shown; never a simulated value.
  const latency = Number.isFinite(measuredMs) && measuredMs > 0 ? Math.round(measuredMs) : null;

  const storagePercent = 45;
  const dailyMax       = 500;
  const dailyPercent   = Math.min((messageCount / dailyMax) * 100, 100);

  const modelDisplay = model?.includes('gemini')
    ? 'Gemini Flash'
    : 'Llama 3.3 70B';

  return (
    <div className="flex flex-col gap-4 w-full text-white">
      <p className="text-[9px] font-orbitron font-black tracking-[0.25em] text-neon-blue/60 uppercase px-1">
        System Status
      </p>

      {/* AI Engine */}
      <div className="relative bg-[rgba(11,15,26,0.55)] border border-white/5 rounded-2xl p-4 overflow-hidden">
        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-neon-blue/10 to-transparent pointer-events-none" />
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-xl bg-neon-blue/10 border border-neon-blue/20 flex items-center justify-center flex-shrink-0">
            <CpuIcon size={14} className="text-neon-blue" />
          </div>
          <p className="text-[11px] font-orbitron font-black text-white uppercase tracking-wider">AI Engine</p>
          <div className="ml-auto flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[9px] text-emerald-400 font-bold font-mono">UPLINK_OK</span>
          </div>
        </div>
        <p className="text-[12px] text-gray-300 font-mono font-semibold mb-2">{modelDisplay}</p>
        <div className="space-y-1.5 pt-2 border-t border-white/5 font-mono text-[9px]">
          <div className="flex justify-between">
            <span className="text-gray-500">PROVIDER</span>
            <span className="text-neon-blue font-bold uppercase">
              {provider === AI_PROVIDERS.GEMINI ? 'Gemini' : 'Groq'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">LAST MEASURED</span>
            <span className="text-neon-blue font-bold">{latency ? `${latency}ms` : '—'}</span>
          </div>
        </div>
      </div>

      {/* Storage */}
      <div className="relative bg-[rgba(11,15,26,0.55)] border border-white/5 rounded-2xl p-4 overflow-hidden">
        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-neon-purple/10 to-transparent pointer-events-none" />
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-xl bg-neon-purple/10 border border-neon-purple/20 flex items-center justify-center flex-shrink-0">
            <HardDrive size={14} className="text-neon-purple" />
          </div>
          <p className="text-[11px] font-orbitron font-black text-white uppercase tracking-wider">Workspace Storage</p>
        </div>
        <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-2 relative shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-blue transition-all duration-700 shadow-[0_0_10px_rgba(0,240,255,0.4)]"
            style={{ width: `${storagePercent}%` }}
          />
        </div>
        <div className="flex justify-between font-mono text-[9px]">
          <span className="text-neon-purple font-bold">{storagePercent}% USED</span>
          <span className="text-gray-500">1.0 GB MAX</span>
        </div>
      </div>

      {/* Daily Usage */}
      <div className="relative bg-[rgba(11,15,26,0.55)] border border-white/5 rounded-2xl p-4 overflow-hidden">
        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-neon-pink/10 to-transparent pointer-events-none" />
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-xl bg-neon-pink/10 border border-neon-pink/20 flex items-center justify-center flex-shrink-0">
            <CpuIcon size={14} className="text-neon-pink" />
          </div>
          <p className="text-[11px] font-orbitron font-black text-white uppercase tracking-wider">Daily Usage</p>
        </div>
        <div className="flex items-end gap-1 mb-0.5 font-mono">
          <span className="text-3xl font-black text-white leading-none tracking-tighter">{messageCount}</span>
          <span className="text-xs text-gray-500 mb-1">/ {dailyMax}</span>
        </div>
        <p className="text-[9px] text-gray-500 tracking-widest font-orbitron mb-2.5">Symbols</p>
        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden relative shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-pink to-neon-purple transition-all duration-700 shadow-[0_0_10px_rgba(255,0,200,0.4)]"
            style={{ width: `${dailyPercent}%` }}
          />
        </div>
      </div>

      {/* Connection */}
      <div className="bg-[rgba(11,15,26,0.55)] border border-white/5 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <Wifi size={14} className="text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-orbitron font-bold text-white uppercase tracking-wider">Connected</p>
            <p className="text-[9px] text-emerald-400 font-mono font-semibold">STREAM_READY</p>
          </div>
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0 shadow-[0_0_8px_#34d399]" />
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 🔧 CHAT HISTORY ITEM
// ============================================================
const ChatHistoryItem = ({ chat, isActive, onClick, onDelete, folderName, tags = [], displayTitle, onOrganize }) => {
  const modelTag = chat.model?.toLowerCase()?.includes('gemini') ? 'GEMINI' : 'GROQ';

  return (
    <div
      onClick={onClick}
      className={`
        group relative flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5
        cursor-pointer transition-all duration-200 border
        ${isActive
          ? 'bg-neon-purple/10 border-neon-purple/30 text-white shadow-[inset_0_0_10px_rgba(138,43,226,0.1)]'
          : 'text-gray-400 hover:bg-white/5 hover:text-gray-300 border-transparent'
        }
      `}
    >
      <MessageSquare
        size={13}
        className={`flex-shrink-0 ${isActive ? 'text-neon-purple' : 'text-gray-500'}`}
      />
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[11px] font-medium truncate">
          {displayTitle || chat.title}
        </span>
        {(folderName || tags.length > 0) && (
          <span className="flex flex-wrap gap-1 mt-1">
            {folderName && (
              <span className="inline-flex items-center gap-0.5 text-[8px] font-semibold px-1.5 py-0.5 rounded-full bg-neon-purple/15 text-neon-purple border border-neon-purple/25">
                <Folder size={8} />{folderName}
              </span>
            )}
            {tags.map((t) => (
              <span key={t} className="inline-flex items-center gap-0.5 text-[8px] font-semibold px-1.5 py-0.5 rounded-full bg-neon-blue/10 text-neon-blue border border-neon-blue/20">
                <Tag size={8} />{t}
              </span>
            ))}
          </span>
        )}
        <span className={`text-[7.5px] font-orbitron font-bold tracking-wider mt-0.5 ${isActive ? 'text-neon-blue' : 'text-gray-600'}`}>
          [{modelTag}]
        </span>
      </div>
      {isActive && (
        <div className="w-1.5 h-1.5 rounded-full bg-neon-purple flex-shrink-0 shadow-[0_0_6px_#7C3AED]" />
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onOrganize?.(chat); }}
        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1 rounded hover:bg-neon-purple/20 hover:text-neon-purple flex-shrink-0 transition-all"
        title="Organize: folder, tags and display name"
        aria-label="Organize chat"
      >
        <Tag size={12} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete?.(chat._id); }}
        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 hover:text-rose-400 flex-shrink-0 transition-all"
        aria-label="Delete chat"
      >
        <X size={12} />
      </button>
    </div>
  );
};

// Download a generated image (data URL or remote URL) as a file.
const downloadGeneratedImage = async (src) => {
  const ext = (src.match(/^data:image\/(\w+)/) || [])[1] || 'png';
  try {
    const blob = await (await fetch(src)).blob();
    saveAs(blob, `harvox-image-${Date.now()}.${ext === 'jpeg' ? 'jpg' : ext}`);
  } catch {
    window.open(src, '_blank', 'noopener');
  }
};

// ============================================================
// 🔧 MESSAGE BUBBLE
// ============================================================
const MessageBubble = ({ message, onRetry }) => {
  const isUser = message.role === 'user';
  const time   = new Date().toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className={`msg-rise flex gap-3 py-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* AI Avatar */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-neon-purple/10 border border-neon-purple/30 flex items-center justify-center flex-shrink-0 mt-1 shadow-[0_0_8px_rgba(138,43,226,0.2)]">
          <Bot size={14} className="text-neon-purple" />
        </div>
      )}

      <div className={`flex flex-col min-w-0 ${isUser ? 'items-end' : 'items-start'} max-w-[85%] sm:max-w-[78%] w-full`}>
        {/* Bubble */}
        {isUser ? (
          <div className="relative bg-gradient-to-br from-[#7C3AED]/35 via-[#1B1140]/90 to-[#0B2A3A]/80 border border-[#A78BFA]/35 rounded-3xl rounded-tr-md px-5 py-3.5 shadow-[0_14px_40px_rgba(124,58,237,0.28)] backdrop-blur-xl">
            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-neon-blue/60" />
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-neon-blue/60" />
            <p className="text-xs sm:text-sm text-white leading-relaxed whitespace-pre-wrap break-words font-poppins">
              {message.content}
            </p>
            {message.attachmentName && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold text-cyan-200 bg-cyan-400/10 border border-cyan-400/25 rounded-full px-2.5 py-1">
                <Paperclip size={10} /> {message.attachmentName}
              </p>
            )}
          </div>
        ) : (
          <div className={`relative border rounded-3xl rounded-tl-md px-5 py-4 w-full backdrop-blur-xl ${
            message.isError 
              ? 'bg-rose-500/5 border-rose-500/20 text-rose-300' 
              : 'bg-[#0B0F1A]/70 border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.07)]'
          }`}>
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-neon-purple/50" />
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-neon-purple/50" />
            
            {!message.isError && message.content && (
              <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-white/5 select-none">
                <span className="font-orbitron text-[9px] tracking-wider text-neon-purple uppercase font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neon-purple animate-ping shrink-0" />
                  HARVOX
                </span>
                <span className="font-mono text-[11px] text-gray-500 uppercase tracking-widest">
                  SYS_LINK_OK
                </span>
              </div>
            )}

            {message.isError ? (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs sm:text-sm text-rose-400 font-semibold leading-relaxed font-mono">
                  {message.content}
                </p>
                {onRetry && (
                  <button
                    onClick={onRetry}
                    className="flex items-center gap-1.5 px-3 py-1.5 w-max bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg text-[10px] font-orbitron tracking-widest uppercase font-bold transition-all hover:scale-102"
                  >
                    <RotateCcw size={10} />
                    REGENERATE
                  </button>
                )}
              </div>
            ) : message.content || message.image ? (
              <div className="text-xs sm:text-sm prose-invert max-w-none break-words">
                {message.content && (
                  <ChatMessage
                    role={message.role}
                    content={message.content}
                    compact
                  />
                )}
                {message.image && (
                  <div className="mt-3">
                    <img src={message.image} alt={message.imagePrompt || 'Generated image'} className="rounded-2xl max-w-full sm:max-w-md border border-white/10" />
                    <button
                      onClick={() => downloadGeneratedImage(message.image)}
                      className="mt-2 flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-cyan-200 bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/30 rounded-lg transition-all"
                    >
                      <Download size={12} /> Download image
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Typing dots */
              <div className="flex items-center gap-1.5 py-1">
                {[0, 1, 2].map((j) => (
                  <div
                    key={j}
                    className="w-1.5 h-1.5 rounded-full bg-neon-purple animate-bounce"
                    style={{ animationDelay: `${j * 0.15}s` }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timestamp */}
        <p className="text-[11px] font-mono text-gray-600 mt-1 px-1">{time}</p>
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center flex-shrink-0 mt-1 shadow-[0_0_8px_rgba(0,240,255,0.2)] border border-neon-blue/30">
          <User size={13} className="text-white" />
        </div>
      )}
    </div>
  );
};


// ============================================================
// 📚 PROMPT LIBRARY (one click fills the chat input)
// ============================================================
const PROMPT_LIBRARY = [
  { id: 'study', label: 'Study', icon: BookOpen, prompts: [
    { title: 'Explain simply', prompt: 'Explain this topic in simple words with one real-life example: ' },
    { title: 'Exam revision plan', prompt: 'Make a 7-day revision plan for this subject, with daily topics and practice questions: ' },
    { title: 'Quiz me', prompt: 'Ask me 10 multiple-choice questions on this topic, one at a time, and check my answers: ' },
    { title: 'Summarize notes', prompt: 'Summarize these notes into clear bullet points with key terms highlighted: ' },
  ]},
  { id: 'code', label: 'Code', icon: Code2, prompts: [
    { title: 'Debug this error', prompt: 'Help me debug this error. Explain the cause first, then give the fixed code: ' },
    { title: 'Review my code', prompt: 'Review this code for bugs, performance and readability, then suggest improvements: ' },
    { title: 'Build a feature', prompt: 'Write clean, production-ready code for this feature and explain how it works: ' },
    { title: 'Explain this code', prompt: 'Explain this code line by line in simple language: ' },
  ]},
  { id: 'business', label: 'Business', icon: Briefcase, prompts: [
    { title: 'Business idea check', prompt: 'Evaluate this business idea: target customers, costs, risks and first steps: ' },
    { title: 'Marketing plan', prompt: 'Create a practical 30-day marketing plan for this product on a small budget: ' },
    { title: 'Professional email', prompt: 'Write a polite, professional email for this situation: ' },
    { title: 'Pricing advice', prompt: 'Suggest a fair pricing strategy for this service and explain the reasoning: ' },
  ]},
  { id: 'writing', label: 'Writing', icon: PenLine, prompts: [
    { title: 'Improve my writing', prompt: 'Rewrite this text to sound clear, professional and natural: ' },
    { title: 'Write a post', prompt: 'Write an engaging social media post about this topic, with a strong opening line: ' },
    { title: 'Cover letter', prompt: 'Write a professional cover letter for this role using my experience: ' },
    { title: 'Brainstorm titles', prompt: 'Give me 10 strong title ideas for this topic: ' },
  ]},
];

const PromptLibrary = ({ onPick, compact = false }) => {
  const [category, setCategory] = useState('study');
  const active = PROMPT_LIBRARY.find((c) => c.id === category) || PROMPT_LIBRARY[0];
  return (
    <div className="w-full text-left">
      <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {PROMPT_LIBRARY.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setCategory(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all shrink-0 ${
              category === id
                ? 'bg-neon-purple/20 text-white border-neon-purple/50'
                : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:border-white/25'
            }`}
          >
            <Icon size={12} />{label}
          </button>
        ))}
      </div>
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 ${compact ? 'max-h-44 overflow-y-auto pr-1' : ''}`} style={{ scrollbarWidth: 'thin' }}>
        {active.prompts.map((item) => (
          <button
            key={item.title}
            onClick={() => onPick(item.prompt)}
            className="text-left rounded-xl border border-white/10 bg-white/[0.03] hover:border-neon-purple/40 hover:bg-neon-purple/5 px-3.5 py-2.5 transition-all"
          >
            <span className="block text-xs font-semibold text-gray-100">{item.title}</span>
            <span className="block text-[11px] text-gray-500 mt-0.5 leading-snug">{item.prompt.trim()}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================
// 🗂️ LOCAL CHAT ORGANIZATION + MEASURED MODEL SPEEDS
// Folders/tags/display names live only in this browser
// (localStorage, keyed by chat id). Backend chat data is
// never changed by organizing.
// ============================================================
const ORGANIZE_KEY = 'harvox_chat_organize_v1';
const SPEED_KEY = 'harvox_model_speeds_v1';

const loadOrganize = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORGANIZE_KEY) || '{}');
    return {
      folders: Array.isArray(parsed.folders) ? parsed.folders.filter((f) => f && f.id && f.name) : [],
      byChat: parsed.byChat && typeof parsed.byChat === 'object' ? parsed.byChat : {},
    };
  } catch { return { folders: [], byChat: {} }; }
};

const loadSpeeds = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SPEED_KEY) || '{}');
    const clean = {};
    Object.entries(parsed || {}).forEach(([key, value]) => {
      const ms = typeof value === 'number' ? value : value?.ms;
      if (Number.isFinite(ms) && ms > 0) clean[key] = Math.round(ms);
    });
    return clean;
  } catch { return {}; }
};

// ============================================================
// 🚀 MAIN CHAT COMPONENT
// ============================================================
export default function Chat() {
  const location    = useLocation();
  const navigate    = useNavigate();
  const bottomRef   = useRef(null);
  const inputRef    = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const initialFiredRef = useRef(false);

  const { user } = useAuthStore();
  const { isCollapsed } = useSidebarStore();
  const userName = user?.name || 'Harvox';

  const [chats,        setChats]        = useState([]);
  const [activeChat,   setActiveChat]   = useState(null);
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [provider,     setProvider]     = useState('cerebras');
  const [model,        setModel]        = useState('gpt-oss-120b');
  const [showSidebar,  setShowSidebar]  = useState(false);
  const [showSystem,   setShowSystem]   = useState(false);
  const [showHistory,  setShowHistory]  = useState(false);
  const [msgCount,     setMsgCount]     = useState(0);
  const [searchQuery,  setSearchQuery]  = useState('');
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [showModeSelector,  setShowModeSelector]  = useState(false);
  const [personalityMode,   setPersonalityMode]   = useState('professional');
  const [metrics, setMetrics]           = useState(null);
  const [failoverNotice, setFailoverNotice] = useState(null);
  // Comparison stays hidden by default. Normal chat shows one answer;
  // the side-by-side panel opens only when the user clicks Compare.
  const [toolPanel, setToolPanel] = useState(null); // compare | web | image
  const [toolBusy, setToolBusy] = useState(false);
  const [compareAnswers, setCompareAnswers] = useState([]);
  const [chosenAnswer, setChosenAnswer] = useState(null);
  const [webResult, setWebResult] = useState(null);
  const [genImage, setGenImage] = useState('');
  const [imageMode, setImageMode] = useState(false);
  // Real attachment: uploaded + analyzed on pick; follow-up questions go
  // to documentChat with the extracted text until the chip is removed.
  const [attachedFile, setAttachedFile] = useState(null); // { name, size, extractedText, analysis }
  const [attaching, setAttaching] = useState(false);
  const [attachError, setAttachError] = useState('');
  const [toolError, setToolError] = useState('');
  const [shareMsg, setShareMsg] = useState('');
  const [showPrompts, setShowPrompts] = useState(false);
  // Local-only organization (folders/tags/display names) + measured speeds.
  const [organize, setOrganize] = useState(loadOrganize);
  const [folderFilter, setFolderFilter] = useState('all'); // all | unfiled | folderId
  const [tagFilter, setTagFilter] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [renameFolderName, setRenameFolderName] = useState('');
  const [organizeChatId, setOrganizeChatId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftFolderId, setDraftFolderId] = useState('');
  const [draftTags, setDraftTags] = useState('');
  const [measuredSpeeds, setMeasuredSpeeds] = useState(loadSpeeds);
  const modelBtnRef = useRef(null);
  const modeBtnRef  = useRef(null);

  // ── Load chat list ──
  useEffect(() => {
    chatAPI.list().then(({ data }) => setChats(data.chats || []));
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) return;
    const id = setTimeout(() => {
      chatAPI.search(searchQuery).then(({ data }) => { if (data.chats?.length) setChats(prev => {
        const ids = new Set(prev.map(c => c._id));
        return [...data.chats, ...prev.filter(c => !data.chats.some(x => x._id === c._id))];
      }); }).catch(() => {});
    }, 400);
    return () => clearTimeout(id);
  }, [searchQuery]);

  // ── Load AI Metrics ──
  useEffect(() => {
    aiAPI.getMetrics().then(({ data }) => setMetrics(data)).catch(() => {});
  }, [messages.length]);

  // ── Route state ──
  useEffect(() => {
    if (location.state?.chatId) loadChat(location.state.chatId);
  }, [location.state?.chatId]);

  useEffect(() => {
    const initial = location.state?.initialMessage;
    if (initial && !initialFiredRef.current) {
      initialFiredRef.current = true;
      handleSend(initial);
    }
  }, []);

  // ── Auto scroll ──
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // ── Message count ──
  useEffect(() => {
    setMsgCount(messages.filter((m) => m.role === 'user').length);
  }, [messages]);

  // Persist folders/tags locally only; backend chat records stay untouched.
  useEffect(() => {
    try { localStorage.setItem(ORGANIZE_KEY, JSON.stringify(organize)); } catch {}
  }, [organize]);

  const assignmentFor = (chatId) => organize.byChat[chatId] || {};
  const folderNameFor = (chatId) =>
    organize.folders.find((f) => f.id === assignmentFor(chatId).folderId)?.name || '';
  const allTags = [...new Set(Object.values(organize.byChat).flatMap((a) => a?.tags || []))].sort();
  const selectedFolder = organize.folders.find((f) => f.id === folderFilter) || null;

  const createFolder = () => {
    const name = newFolderName.trim().slice(0, 40);
    if (!name) return;
    const folder = { id: `folder-${Date.now()}`, name };
    setOrganize((prev) => ({ ...prev, folders: [...prev.folders, folder] }));
    setNewFolderName('');
    setFolderFilter(folder.id);
    setRenameFolderName(name);
  };

  const renameFolder = () => {
    const name = renameFolderName.trim().slice(0, 40);
    if (!selectedFolder || !name) return;
    setOrganize((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === selectedFolder.id ? { ...f, name } : f)),
    }));
  };

  const openOrganize = (chat) => {
    const current = assignmentFor(chat._id);
    setOrganizeChatId(chat._id);
    setDraftTitle(current.title || '');
    setDraftFolderId(current.folderId || '');
    setDraftTags((current.tags || []).join(', '));
  };

  const saveOrganize = () => {
    if (!organizeChatId) return;
    const tags = [...new Set(draftTags.split(',').map((t) => t.trim().slice(0, 24)).filter(Boolean))].slice(0, 6);
    setOrganize((prev) => ({
      ...prev,
      byChat: {
        ...prev.byChat,
        [organizeChatId]: {
          title: draftTitle.trim().slice(0, 80),
          folderId: draftFolderId || '',
          tags,
        },
      },
    }));
    setOrganizeChatId(null);
  };

  const clearOrganize = () => {
    if (!organizeChatId) return;
    setOrganize((prev) => {
      const byChat = { ...prev.byChat };
      delete byChat[organizeChatId];
      return { ...prev, byChat };
    });
    setOrganizeChatId(null);
  };

  // Record only real measured response times (chat stream or compare).
  const recordMeasuredSpeed = (speedProvider, speedModel, ms) => {
    if (!speedProvider || !speedModel || speedProvider === 'auto') return;
    if (!Number.isFinite(ms) || ms <= 0) return;
    const key = `${speedProvider}:${speedModel}`;
    setMeasuredSpeeds((prev) => {
      const next = { ...prev, [key]: Math.round(ms) };
      try { localStorage.setItem(SPEED_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const applyPrompt = (prompt) => {
    setInput(prompt);
    setShowPrompts(false);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 140) + 'px';
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const loadChat = async (id) => {
    try {
      const { data } = await chatAPI.get(id);
      setActiveChat(data.chat);
      setMessages(data.chat.messages || []);
      setAttachedFile(null); setAttachError('');
      setToolPanel(null); setCompareAnswers([]); setChosenAnswer(null); setToolError('');
      setShowSidebar(false);
    } catch (err) {
      console.error('Load chat error:', err);
    }
  };

  const handleNewChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setActiveChat(null);
    setMessages([]);
    setAttachedFile(null); setAttachError('');
    setToolPanel(null); setCompareAnswers([]); setChosenAnswer(null); setToolError(''); setShareMsg('');
    setInput('');
    setLoading(false);
    setShowSidebar(false);
    inputRef.current?.focus();
  };

  const handleDeleteChat = async (id, e) => {
    e?.stopPropagation();
    try {
      await chatAPI.delete(id);
      setChats((prev) => prev.filter((x) => x._id !== id));
      setOrganize((prev) => {
        if (!prev.byChat[id]) return prev;
        const byChat = { ...prev.byChat };
        delete byChat[id];
        return { ...prev, byChat };
      });
      if (organizeChatId === id) setOrganizeChatId(null);
      if (activeChat?._id === id) {
        handleNewChat();
      }
    } catch (err) {
      console.error('Delete chat error:', err);
    }
  };

  const handleSend = async (text) => {
    const raw = (text ?? input).trim();
    const msg = raw || (attachedFile ? 'Summarize this attached file.' : '');
    if (!msg || loading || attaching) return;
    setToolPanel(null); setCompareAnswers([]); setChosenAnswer(null); setToolError('');
    setInput('');

    // Reset textarea height
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    // Cancel any existing streaming request before initiating a new one
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const sendStartedAt = performance.now();
    let effectiveProvider = provider;
    let effectiveModel = model;

    setLoading(true);
    setMessages((prev) => [
      ...prev,
      { role: 'user',      content: msg, ...(attachedFile && !imageMode ? { attachmentName: attachedFile.name } : {}) },
      { role: 'assistant', content: '' },
    ]);

    const finishAssistant = (patch) => setMessages((prev) => {
      if (!prev.length) return prev;
      const updated = [...prev];
      updated[updated.length - 1] = { ...updated[updated.length - 1], ...patch };
      return updated;
    });

    try {
      // Device command typed in chat (v31): strong patterns only, so normal
      // questions still go to the AI. The server planner turns the
      // instruction into multi-step device steps with expect_text.
      const deviceCommand = !attachedFile && (
        /\b(laptop|computer|pc|phone|mobile)\s+par\b/i.test(msg)
        || /\b(youtube|spotify)\s+par\s+.+\s+(chalao|chala do|play karo|lagao)\s*$/i.test(msg)
        || /\b(whatsapp|telegram)\s+par\s+.+\s+ko\s+(message\s+)?(bhejo|bhej do)\b/i.test(msg)
        || /^\s*(screenshot\s+(bhejo|lo|le lo)|take a screenshot|window\s+(band karo|switch karo)|minimize window|maximize window)\s*$/i.test(msg)
      );
      if (deviceCommand) {
        const { data: devData } = await devicesAPI.list();
        const devices = Array.isArray(devData?.devices) ? devData.devices : [];
        const wantMobile = /\b(phone|mobile)\b/i.test(msg);
        const typeMatch = (d) => (wantMobile ? d.type === 'mobile' : d.type !== 'mobile');
        const target = devices.find((d) => d.online && typeMatch(d))
          || devices.find((d) => d.online) || devices.find(typeMatch) || devices[0];
        if (!target) {
          finishAssistant({ content: 'No device is paired yet. Open Devices, pair your laptop or phone, then try again.' });
        } else {
          await devicesAPI.createTask({ deviceId: target.id, title: msg.slice(0, 120), instruction: msg, steps: [], source: 'chat' });
          const label = target.name || target.type || 'device';
          finishAssistant({ content: target.online
            ? `Sent to your ${label}. The result and any screenshot will appear in Devices and task history.`
            : `Your ${label} is offline, so I queued this task. It will run as soon as the device comes online.` });
        }
        return;
      }
      if (imageMode) {
        // Composer Image mode: result lands in the chat with a download.
        const { data } = await imageAPI.generate(msg);
        if (controller.signal.aborted) return; // user pressed Stop meanwhile
        if (!data.image) throw new Error('Image generation returned no image. Please try again.');
        finishAssistant({ content: `Image generated for: ${msg}`, image: data.image, imagePrompt: msg });
        return;
      }

      const documentText = attachedFile?.extractedText || attachedFile?.analysis || '';
      if (documentText) {
        // Attached file: answer from the document, not a normal chat.
        const history = messages
          .filter((m) => m.content)
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content }));
        const { data } = await aiAPI.documentChat(
          { question: msg, documentText, history },
          controller.signal
        );
        finishAssistant({ content: (data.reply || '').trim() || 'I could not find that in the attached file.' });
        return;
      }

      await aiAPI.streamChat(
        { message: msg, chatId: activeChat?._id, provider, model, personalityMode },
        (parsed) => {
          if (parsed.isFailoverNotice) {
            const fromLabel = `${parsed.failoverFromProvider} / ${parsed.failoverFromModel}`;
            const toLabel = `${parsed.currentProvider} / ${parsed.currentModel}`;
            setFailoverNotice({ from: fromLabel, to: toLabel });
            // Automatically update the active provider+model in the UI so the selector shows the real model
            if (parsed.currentProvider) { setProvider(parsed.currentProvider); effectiveProvider = parsed.currentProvider; }
            if (parsed.currentModel) { setModel(parsed.currentModel); effectiveModel = parsed.currentModel; }
            setTimeout(() => setFailoverNotice(null), 8000);
            return;
          }
          if (parsed.content) {
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                content: updated[updated.length - 1].content + parsed.content,
              };
              return updated;
            });
          }
          if (parsed.done) {
            recordMeasuredSpeed(effectiveProvider, effectiveModel, performance.now() - sendStartedAt);
            if (parsed.chat) {
              setActiveChat(parsed.chat);
              if (parsed.chat.messages) {
                setMessages(parsed.chat.messages);
              }
            }
            // Refresh metrics after each completion
            aiAPI.getMetrics().then(({ data }) => setMetrics(data)).catch(() => {});
            chatAPI.list().then(({ data }) => setChats(data.chats || []));
          }
        },
        controller.signal
      );
    } catch (err) {
      // User pressed Stop: keep whatever already streamed, no error bubble.
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        setMessages((prev) => {
          if (!prev.length) return prev;
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === 'assistant' && !last.content && !last.image) {
            updated[updated.length - 1] = { ...last, content: 'Generation stopped.' };
          }
          return updated;
        });
        return;
      }
      const errText = err.response?.data?.message || err.message || 'Something went wrong.';
      setMessages((prev) => {
        if (!prev.length) return prev;
        const updated = [...prev];
        const last = updated[updated.length - 1];
        // Mid-stream error: keep the partial answer, append the error.
        updated[updated.length - 1] = last.content
          ? { ...last, content: `${last.content}\n\n⚠ ${errText}` }
          : { role: 'assistant', content: errText, isError: true };
        return updated;
      });
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const handleStop = () => {
    // Abort only: handleSend's catch keeps the partial reply and its
    // finally clears loading. Nulling the ref here would make that
    // finally skip setLoading(false) for a newer request's controller.
    abortControllerRef.current?.abort();
    setLoading(false);
  };

  const handleRegenerate = () => {
    if (messages.length < 2) return;
    const lastUserMessage = messages[messages.length - 2];
    if (lastUserMessage && lastUserMessage.role === 'user') {
      // Remove last assistant message
      setMessages((prev) => prev.slice(0, -1));
      handleSend(lastUserMessage.content);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px';
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Must match the server upload filter (10MB; pdf/docx/text/code/json/
  // xml + png/jpeg/webp/gif). Extension check too: some OSes report
  // .md/.js as octet-stream.
  const ATTACH_ACCEPT = '.pdf,.docx,.txt,.js,.css,.html,.md,.markdown,.json,.xml,image/png,image/jpeg,image/webp,image/gif';
  const ATTACH_MAX_BYTES = 10 * 1024 * 1024;
  const ATTACH_EXTS = ['pdf','docx','txt','js','css','html','md','markdown','json','xml','png','jpg','jpeg','webp','gif'];

  const handleAttachFile = async (file) => {
    if (!file) return;
    setAttachError('');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!ATTACH_EXTS.includes(ext)) {
      setAttachError(`"${file.name}" is not supported. Attach a PDF, Word, text, code or image file.`);
      return;
    }
    if (file.size > ATTACH_MAX_BYTES) {
      setAttachError(`"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 10 MB.`);
      return;
    }
    setAttaching(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await aiAPI.analyzeFile(fd);
      setAttachedFile({
        name: data.file?.fileName || file.name,
        size: file.size,
        extractedText: data.file?.extractedText || '',
        analysis: data.analysis || '',
      });
      inputRef.current?.focus();
    } catch (err) {
      setAttachError(err.response?.data?.message || 'That file could not be uploaded. Please try again.');
    } finally {
      setAttaching(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAttachment = () => { setAttachedFile(null); setAttachError(''); };

  const formatFileSize = (bytes) => bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  // Chip + error shown above both composers (landing and footer).
  const attachmentBar = (attachedFile || attaching || attachError) ? (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      {(attachedFile || attaching) && (
        <span className="inline-flex items-center gap-2 max-w-full text-[11px] font-semibold text-cyan-100 bg-cyan-400/10 border border-cyan-400/30 rounded-full pl-3 pr-1.5 py-1">
          <Paperclip size={11} className="shrink-0" />
          <span className="truncate">{attaching ? 'Uploading & analyzing…' : attachedFile.name}</span>
          {attachedFile && !attaching && (
            <span className="text-cyan-300/70 shrink-0">{formatFileSize(attachedFile.size)} · ready</span>
          )}
          <button
            onClick={removeAttachment}
            aria-label="Remove attachment"
            title="Remove attachment"
            className="shrink-0 p-1 rounded-full text-cyan-200 hover:bg-cyan-400/20 hover:text-white transition-colors"
          >
            <X size={11} />
          </button>
        </span>
      )}
      {attachError && <span className="text-[11px] font-semibold text-amber-300">{attachError}</span>}
    </div>
  ) : null;

  const imageModeButton = (compact) => (
    <button
      onClick={() => setImageMode((v) => !v)}
      aria-pressed={imageMode}
      title={imageMode ? 'Image mode on — your message becomes an image prompt. Click to turn off.' : 'Generate an image from your message'}
      className={`flex items-center gap-1.5 ${compact ? 'px-2.5 py-1 text-[10px] rounded-md' : 'px-3.5 py-2 text-[11px] rounded-full'} font-semibold border transition-all ${
        imageMode
          ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50 shadow-[0_0_12px_rgba(217,70,239,0.25)]'
          : 'bg-white/5 hover:bg-white/10 text-gray-300 border-white/5'
      }`}
    >
      <ImageIcon size={compact ? 10 : 12} className={imageMode ? 'text-fuchsia-300' : 'text-neon-purple'} />
      Image{imageMode ? ' on' : ''}
    </button>
  );

  const exportChat = () => {
    const text = messages
      .map((m) => `**${m.role.toUpperCase()}**\n${m.content}${m.image ? '\n[Generated image]' : ''}`)
      .join('\n\n---\n\n');
    saveAs(
      new Blob([text], { type: 'text/markdown' }),
      `harvox-chat-${Date.now()}.md`
    );
  };


  const runTool = async (kind) => {
    const q = input.trim();
    if (!q || toolBusy) { setToolPanel(kind); setToolError('Type your question in the message box first, then choose Compare, Web search, or Image.'); return; }
    setToolPanel(kind); setToolBusy(true); setToolError('');
    try {
      if (kind === 'compare') {
        const { data } = await compareAPI.ask(q);
        setCompareAnswers(data.answers || []); setChosenAnswer(null);
        (data.answers || []).forEach((a) => { if (a.ok !== false) recordMeasuredSpeed(a.provider, a.model, a.ms); });
      }
      if (kind === 'web') { const { data } = await webSearchAPI.ask(q); setWebResult(data); }
      if (kind === 'image') {
        const { data } = await imageAPI.generate(q);
        if (!data.image) throw new Error('no image');
        setGenImage(data.image);
        setToolPanel(null);
        setMessages((prev) => [
          ...prev,
          { role: 'user', content: q },
          { role: 'assistant', content: `Image generated for: ${q}`, image: data.image, imagePrompt: q },
        ]);
        setInput('');
      }
    } catch (e) { setToolError(e.response?.data?.message || 'This tool could not run right now. Please try again.'); }
    setToolBusy(false);
  };
  const shareChat = async () => {
    if (!activeChat?._id) { setShareMsg('Send a message first so this chat is saved, then share it.'); return; }
    try {
      const { data } = await chatAPI.share(activeChat._id);
      const url = `${window.location.origin}/shared/${data.token}`;
      await navigator.clipboard.writeText(url).catch(() => {});
      setShareMsg(`Share link copied (valid for 30 days): ${url}`);
    } catch (e) { setShareMsg(e.response?.data?.message || 'Could not create a share link. Please try again.'); }
  };
  const exportPdf = () => {
    const esc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>HARVOX Chat</title><style>body{font-family:Arial;padding:32px;color:#111}h1{color:#7C3AED}.m{margin:18px 0;padding:14px;border:1px solid #ddd;border-radius:12px;white-space:pre-wrap}.r{font-weight:bold;color:#7C3AED}</style></head><body><h1>HARVOX AI Chat</h1>${messages.map(m => `<div class="m"><div class="r">${esc(m.role.toUpperCase())}</div>${esc(m.content)}</div>`).join('')}</body></html>`);
    w.document.close(); w.focus(); w.print();
  };

  const filteredChats = chats.filter((c) => {
    const assignment = assignmentFor(c._id);
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query
      || c.title?.toLowerCase().includes(query)
      || (assignment.title || '').toLowerCase().includes(query)
      || (assignment.tags || []).some((t) => t.toLowerCase().includes(query));
    const matchesFolder = folderFilter === 'all'
      || (folderFilter === 'unfiled' ? !assignment.folderId : assignment.folderId === folderFilter);
    const matchesTag = !tagFilter || (assignment.tags || []).includes(tagFilter);
    return matchesSearch && matchesFolder && matchesTag;
  });

  return (
    <div 
      className="harvox-page flex h-screen w-screen bg-transparent overflow-hidden text-white font-body relative"
      style={{
        backgroundImage: `
          linear-gradient(rgba(124, 58, 237, 0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(124, 58, 237, 0.04) 1px, transparent 1px)
        `,
        backgroundSize: '48px 48px'
      }}
    >
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        accept={ATTACH_ACCEPT}
        onChange={(e) => handleAttachFile(e.target.files?.[0])}
        className="hidden"
      />

      {/* Overlay Background Particles */}
      <ParticleBackground />

      {/* DESKTOP SIDEBAR */}
      <Sidebar mobileOpen={showSidebar} onClose={() => setShowSidebar(false)} />

      {/* WRAPPER FOR CONTENT AND CHAT HISTORY */}
      <div className={cn(
        "flex flex-1 min-w-0 h-full transition-all duration-300",
        isCollapsed ? "lg:pl-[72px]" : "lg:pl-64"
      )}>
        {/* CHAT HISTORY PANEL (Slides out next to sidebar) */}
        {showHistory && (
          <>
          <button aria-label="Close chat history" onClick={() => setShowHistory(false)} className="fixed inset-0 bg-black/50 z-30 md:hidden" />
          <aside className="fixed inset-y-0 left-0 z-40 flex flex-col w-[86vw] max-w-xs md:static md:z-20 md:w-64 md:max-w-none border-r border-white/5 bg-[rgba(16,10,38,0.96)] md:bg-[rgba(16,10,38,0.72)] backdrop-blur-2xl flex-shrink-0 h-full animate-fade-in">
            <div className="flex flex-col h-full p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <span className="text-xs font-orbitron font-black tracking-wider text-gray-500">CHAT HISTORY</span>
                <button
                  onClick={() => setShowHistory(false)}
                  className="p-1 rounded hover:bg-white/5 text-gray-500 hover:text-white transition-all"
                >
                  <X size={14} />
                </button>
              </div>

              {/* New Chat Button */}
              <button
                onClick={() => {
                  handleNewChat();
                  setShowHistory(false);
                }}
                className="w-full py-2 px-4 rounded-xl font-orbitron font-bold text-xs text-white bg-gradient-to-r from-neon-purple to-neon-blue hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(138,43,226,0.35)]"
              >
                <Plus size={14} />
                New Chat
              </button>

              {/* Search bar */}
              <div className="relative">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-8 py-2 bg-[#080b12]/60 border border-white/5 rounded-xl text-[11px] text-white outline-none focus:border-neon-purple/50 placeholder:text-gray-700 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>


              {/* Folders and tags (saved on this device only) */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
                  {[['all', 'All chats'], ['unfiled', 'Unfiled'], ...organize.folders.map((f) => [f.id, f.name])].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => { setFolderFilter(id); setRenameFolderName(organize.folders.find((f) => f.id === id)?.name || ''); }}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap border transition-all shrink-0 ${
                        folderFilter === id
                          ? 'bg-neon-purple/20 text-white border-neon-purple/50'
                          : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                      }`}
                    >
                      <Folder size={10} />{label}
                    </button>
                  ))}
                </div>

                {allTags.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
                    <button
                      onClick={() => setTagFilter('')}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap border shrink-0 ${!tagFilter ? 'bg-neon-blue/20 text-white border-neon-blue/50' : 'bg-white/5 text-gray-400 border-white/10'}`}
                    >
                      All tags
                    </button>
                    {allTags.map((t) => (
                      <button
                        key={t}
                        onClick={() => setTagFilter(tagFilter === t ? '' : t)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap border shrink-0 ${tagFilter === t ? 'bg-neon-blue/20 text-white border-neon-blue/50' : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'}`}
                      >
                        <Tag size={9} />{t}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && createFolder()}
                    placeholder="New folder name"
                    maxLength={40}
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#080b12]/60 border border-white/5 rounded-lg text-[11px] text-white outline-none focus:border-neon-purple/50 placeholder:text-gray-700"
                  />
                  <button onClick={createFolder} disabled={!newFolderName.trim()} className="px-2.5 py-1.5 rounded-lg bg-neon-purple/20 border border-neon-purple/40 text-[10px] font-bold text-white disabled:opacity-40 shrink-0">
                    Add folder
                  </button>
                </div>

                {selectedFolder && (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={renameFolderName}
                      onChange={(e) => setRenameFolderName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && renameFolder()}
                      placeholder="Rename folder"
                      maxLength={40}
                      className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#080b12]/60 border border-white/5 rounded-lg text-[11px] text-white outline-none focus:border-neon-purple/50 placeholder:text-gray-700"
                    />
                    <button onClick={renameFolder} disabled={!renameFolderName.trim()} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold text-gray-200 disabled:opacity-40 shrink-0">
                      <Pencil size={10} />Rename
                    </button>
                  </div>
                )}

                {organizeChatId && (
                  <div className="rounded-xl border border-neon-purple/30 bg-neon-purple/5 p-3 space-y-2">
                    <p className="text-[10px] font-bold tracking-wider text-neon-purple uppercase">Organize chat</p>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Display name (this device only)"
                      maxLength={80}
                      className="w-full px-2.5 py-1.5 bg-[#080b12]/70 border border-white/10 rounded-lg text-[11px] text-white outline-none focus:border-neon-purple/50 placeholder:text-gray-600"
                    />
                    <select
                      value={draftFolderId}
                      onChange={(e) => setDraftFolderId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#080b12] border border-white/10 rounded-lg text-[11px] text-white outline-none focus:border-neon-purple/50"
                      aria-label="Assign to folder"
                    >
                      <option value="">No folder (Unfiled)</option>
                      {organize.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                    <input
                      type="text"
                      value={draftTags}
                      onChange={(e) => setDraftTags(e.target.value)}
                      placeholder="Tags, separated by commas"
                      className="w-full px-2.5 py-1.5 bg-[#080b12]/70 border border-white/10 rounded-lg text-[11px] text-white outline-none focus:border-neon-purple/50 placeholder:text-gray-600"
                    />
                    <div className="flex gap-1.5">
                      <button onClick={saveOrganize} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neon-purple text-[10px] font-bold text-white">
                        <Check size={10} />Save
                      </button>
                      <button onClick={clearOrganize} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold text-gray-300">
                        Clear
                      </button>
                      <button onClick={() => setOrganizeChatId(null)} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold text-gray-300">
                        Cancel
                      </button>
                    </div>
                    <p className="text-[9px] text-gray-500 leading-snug">Folders, tags and display names are saved in this browser only. Your saved chats are not changed.</p>
                  </div>
                )}
              </div>

              {/* Recent Chats List */}
              <div className="flex-1 overflow-y-auto space-y-1 pr-1" style={{ scrollbarWidth: 'thin' }}>
                {filteredChats.length === 0 ? (
                  <p className="text-[10px] text-gray-600 px-2 py-1 italic">
                    {searchQuery || folderFilter !== 'all' || tagFilter ? 'No chats match this filter.' : 'No chats yet.'}
                  </p>
                ) : (
                  filteredChats.map((c) => (
                    <ChatHistoryItem
                      key={c._id}
                      chat={c}
                      isActive={activeChat?._id === c._id}
                      onClick={() => {
                        loadChat(c._id);
                        if (window.innerWidth < 768) setShowHistory(false);
                      }}
                      onDelete={(chatId) => handleDeleteChat(chatId)}
                      folderName={folderNameFor(c._id)}
                      tags={assignmentFor(c._id).tags || []}
                      displayTitle={assignmentFor(c._id).title || ''}
                      onOrganize={openOrganize}
                    />
                  ))
                )}
              </div>
            </div>
          </aside>
          </>
        )}

        {/* CENTER CONTENT PANEL */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
          {/* Floating Purple Glass Orb */}
          <PurpleGlassOrb isCompact={messages.length > 0} />

          {/* Header */}
          <header className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-3 sm:py-4 flex-shrink-0 z-20 border-b border-white/5 bg-black/20 gap-x-3 gap-y-2">
            <div className="flex items-center gap-3">
              {/* Mobile Sidebar Hamburger Toggle */}
              <button
                onClick={() => setShowSidebar(true)}
                className="lg:hidden p-2 rounded-xl bg-[#130f22]/60 border border-white/5 text-gray-400 hover:text-white hover:bg-[#1c1633]/60 transition-colors"
                title="Open Sidebar"
              >
                <Menu size={16} />
              </button>
            </div>
          
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 ml-auto min-w-0">
            {/* Export conversation */}
            {messages.length > 0 && (
              <button
                onClick={exportChat}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-all"
                title="Export Conversation"
              >
                <Download size={12} />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}

            {[['compare','Compare','Compare models'],['web','Web','Web search'],['image','Image','Image']].map(([k,shortLabel,label]) => (
              <button key={k} onClick={() => runTool(k)} className="flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[10px] font-semibold whitespace-nowrap text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-all" title={label === 'Compare models' ? 'Compare two models side by side' : label}>
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
            {messages.length > 0 && (<>
              <button onClick={shareChat} className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 hover:text-white bg-white/5 border border-white/5 rounded-lg">Share</button>
              <button onClick={exportPdf} className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 hover:text-white bg-white/5 border border-white/5 rounded-lg">PDF</button>
            </>)}

            {/* History Toggle */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold rounded-lg border transition-all ${
                showHistory
                  ? 'bg-neon-purple/20 text-neon-purple border-neon-purple/40 shadow-[0_0_10px_rgba(138,43,226,0.3)]'
                  : 'text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5'
              }`}
              title="Chat History"
            >
              <History size={12} className={showHistory ? 'animate-pulse' : ''} />
              <span className="hidden sm:inline">History</span>
            </button>

            {/* Diagnostics toggle */}
            <button
              onClick={() => setShowSystem(!showSystem)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold rounded-lg border transition-all ${
                showSystem
                  ? 'bg-neon-purple/20 text-neon-purple border-neon-purple/40 shadow-[0_0_10px_rgba(138,43,226,0.3)]'
                  : 'text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5'
              }`}
              title="System Diagnostics"
            >
              <CpuIcon size={12} className={showSystem ? 'animate-pulse' : ''} />
              <span className="hidden sm:inline">Diagnostics</span>
            </button>

            {/* Profile badge */}
            <div 
              onClick={() => navigate('/app/profile')}
              className="flex items-center gap-2 bg-[#130f22]/60 hover:bg-[#1c1633]/60 cursor-pointer px-3.5 py-1.5 rounded-full border border-purple-500/10 transition-colors select-none"
            >
              <div className="w-5 h-5 rounded-full bg-purple-600 flex items-center justify-center text-[9px] font-black text-white">
                {userName.charAt(0).toUpperCase()}
              </div>
              <span className="hidden sm:inline max-w-[120px] truncate text-[10px] text-gray-300 font-semibold">{userName}</span>
              <ChevronDown size={12} className="text-gray-500" />
            </div>

            {/* Notification Badge */}
            <button className="w-8 h-8 rounded-full bg-[#130f22]/60 border border-purple-500/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors relative">
              <Bell size={14} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#a855f7] rounded-full shadow-[0_0_8px_rgba(168,85,247,0.8)]"></span>
            </button>
          </div>
        </header>


        {(toolPanel || shareMsg) && (
          <div className="mx-4 mt-3 rounded-2xl border border-violet-400/25 bg-[#0B1020]/90 backdrop-blur p-4 z-20 max-h-[45vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black tracking-wider text-cyan-300">{toolPanel === 'compare' ? 'TWO-MODEL COMPARISON' : toolPanel === 'web' ? 'WEB SEARCH · SOURCES' : toolPanel === 'image' ? 'IMAGE GENERATION' : 'SHARE'}</p>
              <button onClick={() => { setToolPanel(null); setCompareAnswers([]); setChosenAnswer(null); setToolError(''); setShareMsg(''); }} aria-label="Close panel" className="text-gray-400 hover:text-white"><X size={14} /></button>
            </div>
            {shareMsg && <p className="text-sm text-emerald-300 mt-2 break-all">{shareMsg}</p>}
            {toolBusy && <p className="text-sm text-gray-300 mt-3">Working…</p>}
            {toolError && <p className="text-sm text-amber-300 mt-3">{toolError}</p>}
            {toolPanel === 'compare' && compareAnswers.length > 0 && (
              <div className="grid md:grid-cols-2 gap-3 mt-3">
                {compareAnswers.map((a, i) => (
                  <div key={i} className={`rounded-xl border p-4 ${chosenAnswer === i ? 'border-emerald-400/70 bg-emerald-400/5' : 'border-white/10 bg-white/[0.03]'}`}>
                    <p className="text-xs font-bold text-violet-300">{a.label} · {(a.ms/1000).toFixed(1)}s</p>
                    <p className="text-sm text-gray-200 whitespace-pre-wrap mt-2">{a.text}</p>
                    <button onClick={() => setChosenAnswer(i)} className="mt-3 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-violet-600 to-cyan-500">{chosenAnswer === i ? '✓ Selected as best' : 'Choose this answer'}</button>
                  </div>
                ))}
              </div>
            )}
            {toolPanel === 'web' && webResult && (
              <div className="mt-3">
                {webResult.answer && <p className="text-sm text-gray-200 whitespace-pre-wrap">{webResult.answer}</p>}
                {webResult.note && <p className="text-sm text-amber-300">{webResult.note}</p>}
                <div className="mt-3 space-y-2">
                  {(webResult.sources || []).map((x, i) => (
                    <a key={i} href={x.url} target="_blank" rel="noreferrer" className="block rounded-xl border border-white/10 bg-white/[0.03] p-3 hover:border-cyan-400/40">
                      <p className="text-sm font-bold text-cyan-300">[{i + 1}] {x.title}</p>
                      <p className="text-xs text-gray-400 mt-1">{x.snippet}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}
            {toolPanel === 'image' && genImage && <img src={genImage} alt="Generated" className="mt-3 rounded-2xl max-w-full sm:max-w-md border border-white/10" />}
          </div>
        )}

        {/* Messages Body */}
        {messages.length === 0 ? (
          /* Landing state */
          <div className="flex-1 overflow-y-auto flex flex-col items-center justify-start sm:justify-center p-4 max-w-4xl mx-auto w-full relative z-10">
            <div className="text-center mb-10 mt-6 sm:mt-10 animate-fade-in">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-orbitron font-black text-white mb-2 tracking-wide">
                HEY, <span className="gradient-text">{userName}</span>
              </h1>
              <p className="text-sm font-semibold text-gray-500 font-mono tracking-widest uppercase">
                What can I help you build today?
              </p>
            </div>

            {/* Recommendation Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl mb-8">
              <div 
                onClick={() => setInput("Help me create a Presentation")}
                className="bg-[#05070D]/60 backdrop-blur-md border border-neon-blue/20 rounded-2xl p-4 hover:border-neon-blue hover:shadow-[0_0_20px_rgba(0,240,255,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-neon-blue/10 flex items-center justify-center text-neon-blue border border-neon-blue/20">
                    <FileText size={18} />
                  </div>
                  <div>
                    <span className="text-neon-blue font-orbitron font-bold text-[9px] uppercase tracking-wider block">
                      Content Help
                    </span>
                    <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                      Create a Presentation
                    </p>
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-neon-blue/10 flex items-center justify-center text-neon-blue border border-neon-blue/20 flex-shrink-0">
                  <ArrowRight size={13} />
                </div>
              </div>

              <div 
                onClick={() => setInput("Help me ideas")}
                className="bg-[#05070D]/60 backdrop-blur-md border border-neon-purple/20 rounded-2xl p-4 hover:border-neon-purple hover:shadow-[0_0_20px_rgba(138,43,226,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-neon-purple/10 flex items-center justify-center text-neon-purple border border-neon-purple/20">
                    <Lightbulb size={18} />
                  </div>
                  <div>
                    <span className="text-neon-purple font-orbitron font-bold text-[9px] uppercase tracking-wider block">
                      Suggestions
                    </span>
                    <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                      Generate ideas
                    </p>
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-neon-purple/10 flex items-center justify-center text-neon-purple border border-neon-purple/20 flex-shrink-0">
                  <ArrowRight size={13} />
                </div>
              </div>

              <div 
                onClick={() => setInput("Help me apply for job application")}
                className="bg-[#05070D]/60 backdrop-blur-md border border-neon-pink/20 rounded-2xl p-4 hover:border-neon-pink hover:shadow-[0_0_20px_rgba(255,0,200,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-neon-pink/10 flex items-center justify-center text-neon-pink border border-neon-pink/20">
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <span className="text-neon-pink font-orbitron font-bold text-[9px] uppercase tracking-wider block">
                      Job Application
                    </span>
                    <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                      Apply for job
                    </p>
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-neon-pink/10 flex items-center justify-center text-neon-pink border border-neon-pink/20 flex-shrink-0">
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>

            {/* Prompt library: one click fills the message box */}
            <div className="w-full max-w-3xl mb-5">
              <p className="text-[11px] font-bold tracking-wider text-gray-500 uppercase mb-2">Prompt library</p>
              <PromptLibrary onPick={applyPrompt} />
            </div>

            {/* Input Box */}
            <div className="w-full max-w-3xl">
              {/* Model Selector Button */}
              <div className="relative" ref={modelBtnRef}>
                <button
                  onClick={() => setShowModelSelector((v) => !v)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-bold font-mono border transition-all ${
                    showModelSelector
                      ? 'border-neon-blue/50 bg-neon-blue/10 text-neon-blue shadow-[0_0_10px_rgba(0,240,255,0.15)]'
                      : 'border-white/10 bg-white/5 text-gray-300 hover:border-neon-blue/30 hover:text-neon-blue'
                  }`}
                  title="Select AI Model"
                >
                  <Zap size={10} className={provider === 'auto' ? 'text-neon-pink animate-pulse' : 'text-neon-blue'} />
                  <span className="max-w-[140px] truncate">
                    {provider === 'auto' ? 'Auto Routing' : (getModelById(model)?.name || model)}
                  </span>
                  <ChevronDown size={10} />
                </button>
                <ModelSelector
                  isOpen={showModelSelector}
                  onClose={() => setShowModelSelector(false)}
                  selectedProvider={provider}
                  selectedModel={model}
                  onSelect={(p, m) => { setProvider(p); setModel(m); }}
                  anchorRef={modelBtnRef}
                  measuredSpeeds={measuredSpeeds}
                />
              </div>

              {/* Mode Selector Button (landing) */}
              <div className="relative" ref={modeBtnRef}>
                <button
                  onClick={() => { setShowModeSelector((v) => !v); setShowModelSelector(false); }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-bold font-mono border transition-all ${
                    showModeSelector
                      ? 'border-neon-purple/50 bg-neon-purple/10 text-neon-purple shadow-[0_0_10px_rgba(138,43,226,0.2)]'
                      : 'border-white/10 bg-white/5 text-gray-300 hover:border-neon-purple/30 hover:text-neon-purple'
                  }`}
                  title="Personality Mode"
                >
                  <span>{{
                    professional: '💼',
                    friendly: '😊',
                    mentor: '🎓',
                    playful: '🎮',
                    flirty: '😘',
                    fun: '🎉',
                  }[personalityMode] || '💼'}</span>
                  <span className="capitalize">{personalityMode}</span>
                </button>
                <ModeSelector
                  isOpen={showModeSelector}
                  onClose={() => setShowModeSelector(false)}
                  currentMode={personalityMode}
                  onSelect={(mode) => { setPersonalityMode(mode); setShowModeSelector(false); }}
                  anchorRef={modeBtnRef}
                />
              </div>
              
              {attachmentBar}
              <div className="hover-border relative bg-[#0B0F1A]/75 backdrop-blur-2xl border border-white/12 rounded-[1.8rem] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.6),0_0_34px_rgba(124,58,237,0.18),inset_0_1px_0_rgba(255,255,255,0.1)] focus-within:border-[#A78BFA]/60 focus-within:shadow-[0_30px_90px_rgba(0,0,0,0.65),0_0_46px_rgba(34,211,238,0.22)] transition-all duration-300">
                <div className="flex items-center gap-1.5 text-neon-blue mb-2 px-1">
                  <Sparkles size={16} className="animate-pulse" />
                </div>

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  placeholder={imageMode ? 'Describe the image you want…' : attachedFile ? `Ask about ${attachedFile.name}…` : 'Ask me anything.....'}
                  disabled={loading}
                  rows={1}
                  className="w-full bg-transparent px-1 py-1 text-sm sm:text-base text-white outline-none placeholder:text-gray-700 resize-none leading-relaxed font-poppins"
                  style={{ minHeight: '36px', maxHeight: '140px' }}
                />

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={triggerFileSelect}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 text-[11px] text-gray-300 font-semibold rounded-full border border-white/5 transition-all"
                    >
                      <Paperclip size={12} className="text-neon-blue" />
                      Attach file
                    </button>
                    {imageModeButton(false)}
                  </div>

                  {loading ? (
                    <button
                      onClick={handleStop}
                      className="flex items-center justify-center w-9 h-9 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)] hover:scale-105 active:scale-95 transition-all duration-300"
                      title="Stop generating"
                    >
                      <div className="w-2.5 h-2.5 bg-rose-400 rounded-sm" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSend()}
                      disabled={loading || attaching || (!input.trim() && !attachedFile)}
                      className={`
                        flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300
                        ${(input.trim() || attachedFile) && !loading && !attaching
                          ? 'bg-neon-purple text-white shadow-[0_0_15px_rgba(138,43,226,0.5)] hover:scale-105 active:scale-95'
                          : 'bg-white/5 text-gray-500 cursor-not-allowed'
                        }
                      `}
                    >
                      <ArrowUp size={15} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Chat List */
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 min-h-0 z-10" style={{ scrollbarWidth: 'thin' }}>
            <div className="max-w-3xl mx-auto w-full">
              {messages.map((m, i) => (
                <ChatErrorBoundary key={i} compact>
                  <MessageBubble 
                    message={m} 
                    onRetry={
                      i === messages.length - 1 && m.isError 
                        ? () => handleRegenerate() 
                        : null
                    }
                  />
                </ChatErrorBoundary>
              ))}
              <div ref={bottomRef} />
            </div>
          </div>
        )}

        {/* Input Dock (when messages exist) */}
        {messages.length > 0 && (
          <footer className="p-4 border-t border-white/5 bg-black/40 backdrop-blur-md flex-shrink-0 z-20">
            <div className="max-w-3xl mx-auto w-full">
              {/* Failover Notice — Auto Model Switch Toast */}
              {failoverNotice && (
                <motion.div
                  initial={{ opacity: 0, y: -12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  className="flex items-center gap-3 mb-3 px-4 py-2.5 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/10 via-orange-500/8 to-amber-500/5 backdrop-blur-sm shadow-lg shadow-amber-500/5"
                >
                  <div className="flex items-center gap-1.5 shrink-0">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <Zap size={13} className="text-amber-400" />
                    </motion.div>
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-amber-300 text-[9px] font-bold tracking-widest uppercase">Auto Model Switch</span>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/70">
                      <span className="text-red-400/80 truncate max-w-[110px]">{failoverNotice.from}</span>
                      <ArrowRight size={9} className="text-amber-400 shrink-0" />
                      <span className="text-emerald-400 truncate max-w-[110px]">{failoverNotice.to}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setFailoverNotice(null)}
                    className="ml-auto shrink-0 p-1 rounded-md text-white/30 hover:text-white/70 hover:bg-white/5 transition-colors"
                  >
                    <X size={10} />
                  </button>
                </motion.div>
              )}

              {/* Model Selector Button (footer version) */}
              <div className="relative mb-1.5" ref={modelBtnRef}>
                <button
                  onClick={() => setShowModelSelector((v) => !v)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[9px] font-bold font-mono border transition-all ${
                    showModelSelector
                      ? 'border-neon-blue/50 bg-neon-blue/10 text-neon-blue'
                      : 'border-white/8 bg-white/4 text-gray-400 hover:border-neon-blue/30 hover:text-neon-blue'
                  }`}
                >
                  <Zap size={9} className={provider === 'auto' ? 'text-neon-pink animate-pulse' : 'text-neon-blue'} />
                  <span className="max-w-[160px] truncate">
                    {provider === 'auto' ? '⚡ Auto Routing' : (getModelById(model)?.name || model)}
                  </span>
                  <ChevronDown size={9} />
                </button>
                <ModelSelector
                  isOpen={showModelSelector}
                  onClose={() => setShowModelSelector(false)}
                  selectedProvider={provider}
                  selectedModel={model}
                  onSelect={(p, m) => { setProvider(p); setModel(m); }}
                  anchorRef={modelBtnRef}
                  measuredSpeeds={measuredSpeeds}
                />
              </div>

              {/* Mode Selector Button (footer) */}
              <div className="relative" ref={modeBtnRef}>
                <button
                  onClick={() => { setShowModeSelector((v) => !v); setShowModelSelector(false); }}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[9px] font-bold font-mono border transition-all ${
                    showModeSelector
                      ? 'border-neon-purple/50 bg-neon-purple/10 text-neon-purple'
                      : 'border-white/8 bg-white/4 text-gray-400 hover:border-neon-purple/30 hover:text-neon-purple'
                  }`}
                  title="Personality Mode"
                >
                  <span>{{
                    professional: '💼',
                    friendly: '😊',
                    mentor: '🎓',
                    playful: '🎮',
                    flirty: '😘',
                    fun: '🎉',
                  }[personalityMode] || '💼'}</span>
                  <span className="capitalize hidden sm:inline">{personalityMode}</span>
                </button>
                <ModeSelector
                  isOpen={showModeSelector}
                  onClose={() => setShowModeSelector(false)}
                  currentMode={personalityMode}
                  onSelect={(mode) => { setPersonalityMode(mode); setShowModeSelector(false); }}
                  anchorRef={modeBtnRef}
                />
              </div>

              {showPrompts && (
                <div className="mb-2 rounded-2xl border border-white/10 bg-[#0B0F1A]/90 backdrop-blur p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">Prompt library</p>
                    <button onClick={() => setShowPrompts(false)} aria-label="Close prompt library" className="text-gray-400 hover:text-white"><X size={14} /></button>
                  </div>
                  <PromptLibrary compact onPick={applyPrompt} />
                </div>
              )}

              {attachmentBar}
              <div className="hover-border relative bg-[#05070D]/80 backdrop-blur-md border border-neon-purple/30 rounded-2xl p-3 shadow-lg focus-within:border-neon-blue transition-all duration-300">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  placeholder={imageMode ? 'Describe the image you want…' : attachedFile ? `Ask about ${attachedFile.name}…` : 'Ask me anything.....'}
                  disabled={loading}
                  rows={1}
                  className="w-full bg-transparent px-1 py-1 text-sm text-white outline-none placeholder:text-gray-700 resize-none leading-relaxed font-poppins"
                  style={{ minHeight: '32px', maxHeight: '120px' }}
                />

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={triggerFileSelect}
                      className="flex items-center gap-1 px-2.5 py-1 bg-white/5 hover:bg-white/10 text-[10px] text-gray-300 rounded-md transition-all border border-white/5"
                    >
                      <Paperclip size={10} className="text-neon-blue" />
                      Attach file
                    </button>
                    {imageModeButton(true)}
                    <button
                      onClick={() => setShowPrompts((v) => !v)}
                      className={`flex items-center gap-1 px-2.5 py-1 text-[10px] rounded-md transition-all border ${showPrompts ? 'bg-neon-purple/20 text-white border-neon-purple/40' : 'bg-white/5 hover:bg-white/10 text-gray-300 border-white/5'}`}
                    >
                      <Sparkles size={10} className="text-neon-purple" />
                      Prompts
                    </button>
                  </div>

                  {loading ? (
                    <button
                      onClick={handleStop}
                      className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-[0_0_12px_rgba(239,68,68,0.2)] hover:scale-105 active:scale-95 transition-all duration-300"
                      title="Stop generating"
                    >
                      <div className="w-2 h-2 bg-rose-400 rounded-sm" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSend()}
                      disabled={loading || attaching || (!input.trim() && !attachedFile)}
                      className={`
                        flex items-center justify-center w-8 h-8 rounded-full transition-all
                        ${(input.trim() || attachedFile) && !loading && !attaching
                          ? 'bg-neon-purple text-white shadow-[0_0_12px_rgba(138,43,226,0.4)] hover:scale-105'
                          : 'bg-white/5 text-gray-600 cursor-not-allowed'
                        }
                      `}
                    >
                      <ArrowUp size={13} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </footer>
        )}
      </main>
      </div>

      {/* SYSTEM DIAGNOSTICS DRAWER — now also shows telemetry */}
      {showSystem && (
        <>
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-30 transition-opacity duration-300"
            onClick={() => setShowSystem(false)}
          />
          <div
            className="fixed inset-y-0 right-0 z-40 w-80 bg-[#09080d]/95 border-l border-purple-500/20 backdrop-blur-xl transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] translate-x-0"
          >
            <div className="flex flex-col h-full p-4">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
                <span className="text-xs font-black tracking-wider text-gray-400">SYSTEM DIAGNOSTICS</span>
                <button
                  onClick={() => setShowSystem(false)}
                  className="p-1.5 rounded-lg bg-white/5 text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Telemetry Panel */}
              {metrics && (
                <div className="mb-4 space-y-2">
                  <p className="text-[9px] font-bold font-orbitron tracking-widest text-neon-blue/60 uppercase">AI Telemetry</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Total Calls', value: metrics.totalCalls, color: '#22D3EE' },
                      { label: 'Success Rate', value: `${metrics.successRate}%`, color: '#00ff9d' },
                      { label: 'Avg Latency', value: `${metrics.avgLatency}ms`, color: '#FFD21E' },
                      { label: 'Est. Cost', value: `$${metrics.totalCost}`, color: '#A78BFA' },
                      { label: 'Total Tokens', value: (metrics.totalTokens || 0).toLocaleString(), color: '#7C3AED' },
                      { label: 'Failovers', value: metrics.failoverCalls, color: '#FF6B35' },
                    ].map(({ label, value, color }) => (
                      <div
                        key={label}
                        className="flex flex-col px-2.5 py-2 rounded-xl border bg-secondary/10"
                        style={{ borderColor: `${color}25` }}
                      >
                        <span className="text-[11px] font-orbitron font-bold tracking-widest text-muted/50 uppercase">{label}</span>
                        <span className="text-sm font-mono font-bold mt-0.5" style={{ color }}>{value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Recent Logs */}
                  {metrics.recentLogs?.length > 0 && (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold font-orbitron tracking-widest text-muted/40 uppercase mb-1.5">Recent Calls</p>
                      <div className="space-y-1">
                        {metrics.recentLogs.slice(0, 5).map((log, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between px-2 py-1.5 rounded-lg border border-white/5 bg-secondary/10 text-[9px] font-mono"
                          >
                            <span className={log.status === 'success' ? 'text-emerald-400' : 'text-rose-400'}>
                              {log.provider}
                            </span>
                            <span className="text-muted/50">{log.latencyMs}ms</span>
                            <span className="text-neon-blue/70">${log.cost.toFixed(5)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex-1 overflow-y-auto pr-1" style={{ scrollbarWidth: 'none' }}>
                <SystemStatusPanel
                  provider={provider}
                  model={model}
                  messageCount={msgCount}
                  measuredMs={measuredSpeeds[`${provider}:${model}`]}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}