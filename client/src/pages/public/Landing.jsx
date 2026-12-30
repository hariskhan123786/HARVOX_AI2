import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUp, Brain, Check, ChevronDown, FileText, FolderOpen, GraduationCap, Mic, Paperclip, Plus, RefreshCw, Terminal, Waves, Github, Linkedin, Menu, X, Code2, BookOpen, Palette, Globe2, UserPlus, MousePointerClick, Sparkles } from 'lucide-react';
import SplineComponent from '../../components/ui/spline';
import { demoAPI } from '../../services/api';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Header/footer (design v9: inlined into existing page files, no new file)
const links = [['/#product', 'Product'], ['/#solutions', 'Solutions'], ['/pricing', 'Pricing'], ['/about', 'Docs'], ['/#changelog', 'Changelog'], ['/about', 'Company']];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <svg width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden>
        <defs><linearGradient id="hv-logo" x1="4" y1="4" x2="44" y2="44"><stop stopColor="#A78BFA"/><stop offset="1" stopColor="#22D3EE"/></linearGradient></defs>
        <rect x="7" y="5" width="10" height="38" rx="3.5" fill="url(#hv-logo)"/>
        <rect x="31" y="5" width="10" height="38" rx="3.5" fill="url(#hv-logo)"/>
        <path d="M17 24h14" stroke="url(#hv-logo)" strokeWidth="5"/>
        <circle cx="24" cy="24" r="6.5" fill="#05070D" stroke="url(#hv-logo)" strokeWidth="3"/>
        <circle cx="24" cy="24" r="2.8" fill="#67E8F9"/>
      </svg>
      <span className="font-hero text-[26px] font-semibold tracking-[0.08em] text-white">HARVOX</span>
    </Link>
  );
}

const megaMenus = {
  Product: [
    ['AI Chat', 'Four providers, automatic failover', '/register'],
    ['Voice assistant', 'ElevenLabs voice, modes by speaking', '/register'],
    ['Workspace OS', 'Files and a browser terminal', '/register'],
  ],
  Solutions: [
    ['For students', 'Flashcards, MCQs and daily plans', '/#solutions'],
    ['For developers', 'Code, debug and scaffold projects', '/#solutions'],
    ['For creators', 'Draft and refine across four models', '/#solutions'],
  ],
};

function PublicHeader() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(null);
  const [dir, setDir] = useState(1);
  const lastIndex = useRef(0);
  const menuNames = Object.keys(megaMenus);
  const enterMenu = (name) => {
    const i = menuNames.indexOf(name);
    setDir(i >= lastIndex.current ? 1 : -1);
    lastIndex.current = i;
    setMenu(name);
  };
  return (
    <header className="sticky top-3 z-50 px-3 sm:px-6">
      <nav onMouseLeave={() => setMenu(null)} className="relative mx-auto flex max-w-[1480px] items-center justify-between rounded-full px-6 py-3.5 glass-look shadow-[0_18px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl">
        <Logo />
        <div className="hidden items-center gap-9 lg:flex">
          {menuNames.map((name) => (
            <button key={name} type="button" onMouseEnter={() => enterMenu(name)} onFocus={() => enterMenu(name)} aria-expanded={menu === name} className="nav-link flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-slate-50">
              {name} <ChevronDown size={14} className={`transition-transform duration-300 ${menu === name ? 'rotate-180' : ''}`} />
            </button>
          ))}
          {links.slice(2).map(([to, label]) => (
            <Link key={label} to={to} onMouseEnter={() => setMenu(null)} className="nav-link text-sm text-slate-400 transition-colors hover:text-slate-50">{label}</Link>
          ))}
          <Link to="/login" onMouseEnter={() => setMenu(null)} className="nav-link text-sm text-slate-400 transition-colors hover:text-slate-50">Sign in</Link>
          <Link to="/register" onMouseEnter={() => setMenu(null)} className="rounded-full bg-gradient-to-r from-[#38BDF8] via-[#818CF8] to-[#7C3AED] px-6 py-2.5 text-[15px] font-semibold text-white shadow-[0_0_22px_rgba(124,58,237,0.45)] transition-all hover:shadow-[0_0_34px_rgba(34,211,238,0.55)]">Get started</Link>
        </div>
        <button onClick={() => setOpen(!open)} aria-label="Toggle menu" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-100 lg:hidden">
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
        <AnimatePresence>
          {menu && (
            <motion.div key="mega" initial={{ opacity: 0, y: 8, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.99 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="mega-panel absolute left-1/2 top-[calc(100%+0.7rem)] hidden w-[min(680px,92vw)] -translate-x-1/2 lg:block">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div key={menu} custom={dir} initial={{ opacity: 0, x: 26 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -26 * dir }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="grid grid-cols-3 gap-2 p-3">
                  {megaMenus[menu].map(([title, body, to]) => (
                    <Link key={title} to={to} onClick={() => setMenu(null)} className="mega-item group rounded-2xl p-4">
                      <span className="flex items-center justify-between font-hero text-base font-medium text-white">{title}<ArrowRight size={15} className="-rotate-45 text-cyan-300 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" /></span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-slate-400">{body}</span>
                    </Link>
                  ))}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      {open && (
        <div className="mx-auto mt-2 max-w-[1480px] rounded-3xl border border-white/12 bg-[#0B0F1A]/90 px-6 py-4 backdrop-blur-2xl lg:hidden">
          <div className="flex flex-col">
            {links.map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className="py-2.5 text-sm text-slate-300">{label}</Link>
            ))}
            <Link to="/login" onClick={() => setOpen(false)} className="py-2.5 text-sm text-slate-300">Sign in</Link>
            <Link to="/register" onClick={() => setOpen(false)} className="mt-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-4 py-3 text-center text-sm font-semibold text-white">Get started free</Link>
          </div>
        </div>
      )}
    </header>
  );
}

function PublicFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.07] bg-[#05070D]"><div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-[#7C3AED]/20 blur-[110px]" />
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-14 md:grid-cols-[1.6fr_1fr_1fr] lg:px-10">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-500">
            Gemini, Groq, Cerebras and OpenRouter in one browser workspace — chat, voice, files and a terminal, built by Muhammad Haris Khan in Quetta.
          </p>
          <div className="mt-6 flex gap-3">
            <a href="https://github.com/hariskhan123786" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-white/30 hover:text-slate-50"><Github size={16} /></a>
            <a href="https://www.linkedin.com/in/muhammad-haris-khan-dev/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-white/30 hover:text-slate-50"><Linkedin size={16} /></a>
          </div>
        </div>
        <nav aria-label="Product">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">Product</h3>
          <ul className="mt-5 space-y-3 text-sm text-slate-400">
            <li><Link to="/" className="hover:text-slate-50">Home</Link></li>
            <li><Link to="/pricing" className="hover:text-slate-50">Pricing</Link></li>
            <li><Link to="/register" className="hover:text-slate-50">Create account</Link></li>
            <li><Link to="/login" className="hover:text-slate-50">Sign in</Link></li>
          </ul>
        </nav>
        <nav aria-label="Company">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">Company</h3>
          <ul className="mt-5 space-y-3 text-sm text-slate-400">
            <li><Link to="/about" className="hover:text-slate-50">About</Link></li>
            <li><a href="https://github.com/hariskhan123786/HARVOX_AI2" target="_blank" rel="noopener noreferrer" className="hover:text-slate-50">Source on GitHub</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-6 py-6 text-xs text-slate-600 sm:flex-row lg:px-10">
          <p>© {new Date().getFullYear()} HARVOX AI</p>
          <p>Built by <a href="https://portfolio-new-blush-phi-42.vercel.app" target="_blank" rel="noopener noreferrer" className="text-slate-300 underline decoration-[#22D3EE]/50 underline-offset-4 hover:text-white">Muhammad Haris Khan</a> · Quetta, Pakistan</p>
        </div>
      </div>
    </footer>
  );
}


const reveal = {
  initial: { opacity: 0, y: 34, scale: 0.965 },
  whileInView: { opacity: 1, y: 0, scale: 1 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
};


// React Bits inspiration, implemented in-file: SpotlightCard cursor glow + CountUp
const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
function CountUp({ to }) {
  const ref = useRef(null); const inView = useInView(ref, { once: true, amount: 0.6 });
  const [n, setN] = useState(0);
  useEffect(() => { if (!inView) return; let raf; const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / 1200); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [inView, to]);
  return <span ref={ref} className="tabular-nums">{n}</span>;
}

const models = ['Gemini', 'Groq', 'Cerebras', 'OpenRouter'];

function Magnetic({ children }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || window.matchMedia('(pointer: coarse)').matches) return undefined;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' });
    const move = (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - (r.left + r.width / 2)) * 0.28); yTo((e.clientY - (r.top + r.height / 2)) * 0.38); };
    const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.42)' });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); gsap.set(el, { x: 0, y: 0 }); };
  }, [reduce]);
  return <span ref={ref} className="inline-flex will-change-transform">{children}</span>;
}

// Magic UI WordRotate style, in-file: hero rotating word
function WordRotate() {
  const words = ['Code.', 'Study.', 'Voice.', 'Documents.'];
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % words.length), 2200);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <span className="word-rotate" aria-label={words.join(' ')}>
      <motion.span key={words[i]} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} className="word-rotate-word">
        {words[i]}
      </motion.span>
    </span>
  );
}

const compareRows = [
  ['Four AI providers in one chat', true, false],
  ['Automatic failover when a provider slows down', true, false],
  ['Switch model mid-conversation', true, false],
  ['Voice assistant in the same workspace', true, 'Separate app'],
  ['Files and a browser terminal', true, false],
  ['Memory, flashcards, MCQs and daily plans', true, 'Separate app'],
  ['PDF / DOCX document analysis', true, 'Varies'],
];

const useCases = [
  { icon: GraduationCap, title: 'For students', body: 'Turn your own notes and PDFs into flashcards, MCQs and a daily plan, then ask the same material questions in chat or by voice.', points: ['Flashcards and MCQs', 'Document analysis', 'Study mode voice'] },
  { icon: Code2, title: 'For developers', body: 'Generate code, debug an error, scaffold a project and open the browser terminal without re-explaining context to five tabs.', points: ['Code generator', 'Debug assistant', 'Workspace terminal'] },
  { icon: Palette, title: 'For creators', body: 'Draft, research and refine ideas across four models, keep context in memory, and switch provider when one answer is not good enough.', points: ['Four-model chat', 'Persistent memory', 'Voice brainstorming'] },
];

function TypewriterPrompt() {
  const prompts = ['Ask anything — code, study, files…', 'Debug this error for me…', 'Make flashcards from my PDF…', 'Switch to Groq and continue…'];
  const [text, setText] = useState(prompts[0]);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return undefined;
    let pi = 0; let ci = prompts[0].length; let deleting = true; let timer;
    const step = () => {
      const full = prompts[pi];
      if (deleting) {
        ci -= 1;
        if (ci <= 0) { deleting = false; pi = (pi + 1) % prompts.length; ci = 0; }
      } else {
        ci += 1;
        if (ci >= full.length) { deleting = true; setText(full); timer = setTimeout(step, 2100); return; }
      }
      setText(prompts[pi].slice(0, ci));
      timer = setTimeout(step, deleting ? 26 : 52 + Math.random() * 70);
    };
    timer = setTimeout(step, 2100);
    return () => clearTimeout(timer);
  }, [reduce]);
  return <span className="typewriter truncate text-sm text-slate-400">{text}<i aria-hidden /></span>;
}

// Smooothy-style smooth slider, original implementation: drag, momentum,
// lerp damping, infinite wrap and per-card parallax. No library installed.
function UseCaseSlider() {
  const trackRef = useRef(null);
  const state = useRef({ x: 0, target: 0, velocity: 0, dragging: false, startX: 0, startTarget: 0, setWidth: 0, hover: false });
  const reduce = useReducedMotion();
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const measure = () => { state.current.setWidth = track.scrollWidth / 3; };
    measure();
    window.addEventListener('resize', measure);
    let raf;
    const tick = () => {
      const st = state.current;
      if (!st.dragging && !reduce) {
        st.target -= st.hover ? 0.12 : 0.45;
        st.target += st.velocity;
        st.velocity *= 0.94;
      }
      st.x += (st.target - st.x) * 0.085;
      const w = st.setWidth || 1;
      const wrapped = ((st.x % w) + w) % w;
      track.style.transform = `translate3d(${-wrapped}px,0,0)`;
      const cards = track.children;
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const center = card.offsetLeft - wrapped + card.offsetWidth / 2;
        const offset = (center - window.innerWidth / 2) / window.innerWidth;
        const inner = card.firstElementChild;
        if (inner) inner.style.transform = `translateX(${Math.max(-16, Math.min(16, offset * -22))}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', measure); };
  }, [reduce]);
  const down = (e) => { const st = state.current; st.dragging = true; st.startX = e.clientX; st.startTarget = st.target; st.velocity = 0; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { const st = state.current; if (!st.dragging) return; const dx = e.clientX - st.startX; st.velocity = dx * 0.012; st.target = st.startTarget + dx; };
  const up = () => { state.current.dragging = false; };
  return (
    <div className="smooth-slider mt-12" role="region" aria-label="Use cases slider, drag to explore"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onMouseEnter={() => { state.current.hover = true; }} onMouseLeave={() => { state.current.hover = false; }}>
      <div ref={trackRef} className="smooth-track">
        {[0, 1, 2].map((dup) => useCases.map(({ icon: Icon, title, body, points }) => (
          <article key={`${dup}-${title}`} aria-hidden={dup !== 0} onMouseMove={spot} className="spotlight-card smooth-card group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-white/[0.025] p-7">
            <div className="smooth-card-inner">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#7C3AED]/30 to-[#22D3EE]/20 text-cyan-200"><Icon size={20} /></span>
              <h3 className="relative mt-5 font-hero text-2xl font-medium tracking-tight">{title}</h3>
              <p className="relative mt-3 leading-relaxed text-slate-400">{body}</p>
              <ul className="relative mt-5 space-y-2 text-sm text-slate-300">
                {points.map((point) => <li key={point} className="flex items-center gap-2"><Check size={14} className="text-[#22D3EE]" />{point}</li>)}
              </ul>
            </div>
          </article>
        )))}
      </div>
      <p className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500"><MousePointerClick size={13} /> Drag to explore</p>
    </div>
  );
}

function ChatMockup() {
  const [model, setModel] = useState('Gemini');
  const cards = [['Gemini','1.5 Pro','#38BDF8'],['Groq','Llama 3 70B','#F59E0B'],['Cerebras','Llama 3.1 70B','#A7F3D0'],['OpenRouter','Claude 3.5','#A78BFA']];
  return (
    <div className="glass-look overflow-hidden rounded-[1.4rem] p-4 shadow-[0_35px_110px_rgba(124,58,237,0.28),0_30px_90px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:p-5">
      <div className="flex flex-wrap items-stretch gap-2.5">
        <div className="flex min-w-[150px] flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-slate-200">
          <span className="grid grid-cols-2 gap-[3px]"><i className="h-1.5 w-1.5 bg-[#38BDF8]"/><i className="h-1.5 w-1.5 bg-[#A78BFA]"/><i className="h-1.5 w-1.5 bg-[#22D3EE]"/><i className="h-1.5 w-1.5 bg-[#F472B6]"/></span>
          AI Chat · Live
        </div>
        {cards.map(([m,sub,c]) => (
          <button key={m} onClick={() => setModel(m)} className={`rounded-xl border px-3.5 py-2 text-center transition-all ${model===m?'border-white/35 bg-white/[0.10] shadow-[0_0_24px_rgba(124,58,237,0.35)]':'border-white/10 bg-white/[0.04] hover:border-white/25'}`}>
            <span className="block font-hero text-sm font-semibold" style={{color:c}}>{m}</span>
            <span className="block text-[10px] text-slate-400">{sub}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 w-fit max-w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm text-slate-100">
        Prompt: Write a Python function to cache LRU with TTL
      </div>
      <div className="mt-3 rounded-xl border border-white/10 bg-black/45 p-4">
        <p className="mb-2.5 text-sm text-cyan-200">Response · {model}</p>
        <pre className="overflow-x-auto font-mono text-[12.5px] leading-[1.75] text-slate-200">{`from time import time
from collections import OrderedDict

`}<span className="text-[#38BDF8]">class</span>{` TTLCache:
    `}<span className="text-[#38BDF8]">def</span>{` __init__(self, maxsize=128, ttl=60):
        self.cache = OrderedDict()
        self.ttl = ttl
        self.maxsize = maxsize
    `}<span className="text-[#38BDF8]">def</span>{` get(self, key):`}</pre>
      </div>
      <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5">
        <Paperclip size={15} className="shrink-0 text-slate-500" />
        <TypewriterPrompt />
        <Mic size={15} className="ml-auto shrink-0 text-slate-500" />
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#38BDF8] to-[#7C3AED] text-white"><ArrowUp size={15} /></span>
      </div>
    </div>
  );
}

const rows = [
  {
    n: '01', title: 'Chat, and switch the model mid-conversation',
    body: 'Gemini, Groq, Cerebras and OpenRouter sit behind one chat window. If one provider is slow or down, HARVOX fails over to another instead of leaving you staring at a spinner. Switch models per conversation, not per account.',
    detail: ['4 providers, one interface', 'Automatic failover', 'Per-conversation model switch'],
  },
  {
    n: '02', title: 'Talk to it instead of typing',
    body: 'The voice assistant runs on ElevenLabs. Ask a question out loud, hear the answer, change the subject or the persona mid-conversation — useful when your hands are on the keyboard and the error is on the other screen.',
    detail: ['ElevenLabs voice', 'Switch models by voice', 'Focus, Study and Meeting modes'],
  },
  {
    n: '03', title: 'Files and a terminal, in the browser',
    body: 'Workspace OS gives you a sandboxed file explorer and a real in-browser terminal. Browse your workspace, edit files and run commands without installing anything on your machine.',
    detail: ['Sandboxed file explorer', 'xterm.js terminal', 'Nothing to install'],
  },
  {
    n: '04', title: 'It remembers what you told it',
    body: 'Long-term memory keeps your context across chats, with tagging and conflict detection so old facts do not quietly overwrite new ones. Study tools turn the same context into flashcards, MCQs, notes and a daily plan.',
    detail: ['Persistent memory', 'Flashcards and MCQs', 'Daily plans and reminders'],
  },
];

const faqs = [
  ['Which AI models can I use?', 'Gemini, Groq, Cerebras and OpenRouter models are available in one chat interface, with automatic failover between providers. Voice replies use ElevenLabs.'],
  ['What do I get on the free plan?', '20 AI chats and 10 code generations per day, plus basic project templates. No card is needed to start.'],
  ['What does Pro add?', '500 AI chats and 200 code generations per day, the full project architect, document analysis for PDF and DOCX files, the voice assistant and priority support — PKR 500/month.'],
  ['Where is my data stored?', 'Accounts and workspace data are stored in Supabase (PostgreSQL). Your workspace files live in a sandboxed environment tied to your account.'],
  ['Do I need to install anything?', 'No. HARVOX runs in the browser — chat, voice, files and the terminal included.'],
];


// Demo chat (3 questions, no login) + PWA install
function DemoChat() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(3);
  const [installEvt, setInstallEvt] = useState(null);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const ask = async () => {
    const q = input.trim(); if (!q || busy) return;
    setInput(''); setBusy(true); setMsgs(m => [...m, { role: 'user', text: q }]);
    try {
      const { data } = await demoAPI.ask(q);
      setRemaining(data.remaining ?? remaining - 1);
      setMsgs(m => [...m, { role: 'assistant', text: data.reply, ms: data.ms }]);
    } catch (e) {
      const timedOut = e.code === 'ECONNABORTED' || e.response?.status === 504;
      setMsgs(m => [...m, { role: 'assistant', text: e.response?.data?.message
        || (timedOut
          ? 'The demo took too long to respond. Your free question was not used, please try again.'
          : 'The demo is not available right now. Please try again shortly.') }]);
      // A failed/timed-out question is not counted by the server.
      if (typeof e.response?.data?.remaining === 'number') setRemaining(e.response.data.remaining);
      if (e.response?.status === 429) setRemaining(0);
    }
    setBusy(false);
  };
  return (
    <section className="mx-auto max-w-4xl px-6 py-16 lg:px-10">
      <p className="text-xs font-black tracking-[0.25em] text-cyan-300">TRY WITHOUT LOGIN</p>
      <h2 className="gsap-reveal text-3xl sm:text-4xl font-black mt-3">Try HARVOX before you create an account</h2>
      <p className="text-gray-400 mt-2">Ask 3 questions free, no login needed. {remaining} remaining.</p>
      <div className="mt-6 rounded-3xl border border-violet-400/25 bg-[#0B1020]/90 p-4 sm:p-6">
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {msgs.length === 0 && <p className="text-gray-500 text-sm">Example: "Explain useState in React"</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`rounded-2xl p-4 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-violet-600/15 border border-violet-400/25 ml-8' : 'bg-white/[0.04] border border-white/10 mr-8'}`}>
              {m.text}
              {m.role === 'assistant' && typeof m.ms === 'number' && (
                <span className="mt-2 block text-[11px] font-mono text-cyan-300/80">Answered in {(m.ms / 1000).toFixed(1)}s</span>
              )}
            </div>
          ))}
          {busy && <p className="text-gray-400 text-sm">HARVOX is thinking…</p>}
        </div>
        <div className="flex gap-2 mt-4">
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && ask()}
            placeholder="Type your question…" maxLength={500}
            className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-cyan-400/60 text-white" />
          <button onClick={ask} disabled={busy || remaining <= 0} className="px-5 py-3 rounded-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-500 disabled:opacity-50">Ask</button>
        </div>
        {remaining <= 0 && <Link to="/register" className="inline-block mt-4 font-bold text-cyan-300">Create a free account to continue →</Link>}
      </div>
      <button onClick={async () => { if (installEvt) { installEvt.prompt(); } else alert('Open your phone browser menu and choose "Add to Home Screen" or "Install app".'); }}
        className="mt-6 px-6 py-3 rounded-xl font-bold border border-cyan-400/40 bg-cyan-400/10 hover:bg-cyan-400/20">
        Install HARVOX on your phone
      </button>
    </section>
  );
}

export default function Landing() {
  const [openFaq, setOpenFaq] = useState(0);
  const heroRef = useRef(null);
  const { scrollYProgress: pageProgress } = useScroll();
  const progressX = useSpring(pageProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroTextY = useTransform(heroProgress, [0, 1], [0, 90]);
  const heroVisualY = useTransform(heroProgress, [0, 1], [0, -60]);
  const heroVisualScale = useTransform(heroProgress, [0, 1], [1, 0.94]);
  const heroGlowOpacity = useTransform(heroProgress, [0, 1], [1, 0.35]);
  const heroVisualRotateY = useTransform(heroProgress, [0, 1], [0, -7]);
  const [billing, setBilling] = useState('monthly');
  const reduceMotion = useReducedMotion();
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setCompact(mq.matches);
    update(); mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const calm3d = reduceMotion || compact;
  // Annnimate-style GSAP: masked heading reveals + image parallax (original code)
  useEffect(() => {
    if (reduceMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.gsap-reveal').forEach((el) => {
        gsap.fromTo(el, { y: 46, opacity: 0, clipPath: 'inset(0 0 100% 0)' }, {
          y: 0, opacity: 1, clipPath: 'inset(0 0 -12% 0)', duration: 1.05, ease: 'power4.out',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        });
      });
      gsap.to('.brain-parallax', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: heroRef.current, start: 'top top', end: 'bottom top', scrub: 0.6 } });
      gsap.utils.toArray('.gsap-parallax').forEach((el) => {
        gsap.fromTo(el, { y: 26 }, { y: -26, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
      });
    });
    return () => ctx.revert();
  }, [reduceMotion]);
  // Motion Sites style cinematic scene: Spline panel pinned-feel 3D scroll
  const splineRef = useRef(null);
  const { scrollYProgress: splineProgress } = useScroll({ target: splineRef, offset: ['start end', 'end start'] });
  const splineScale = useTransform(splineProgress, [0, 0.45, 1], [0.9, 1, 0.96]);
  const splineRotateX = useTransform(splineProgress, [0, 0.45, 1], [9, 0, -6]);
  const splineY = useTransform(splineProgress, [0, 0.45, 1], [70, 0, -45]);
  const splineGlow = useTransform(splineProgress, [0, 0.45, 1], [0.35, 1, 0.5]);
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05070D] font-body text-[#F2F2EF]">
      <motion.div aria-hidden style={{ scaleX: progressX }} className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-[#7C3AED] via-[#A78BFA] to-[#22D3EE] shadow-[0_0_16px_rgba(34,211,238,0.7)]" />
      {/* Upar se VIP light — cinematic volumetric roshni page ke top se */}
      <div aria-hidden className="hv-top-light">
        <div className="hv-top-light-aurora" />
        <div className="hv-top-light-beam hv-top-light-beam-left" />
        <div className="hv-top-light-beam hv-top-light-beam-right" />
        <div className="hv-top-light-cone" />
        <div className="hv-top-light-rays" />
        <div className="hv-top-light-dust" />
        <div className="hv-top-light-halo" />
        <div className="hv-top-light-core" />
        <div className="hv-top-light-flare" />
        <div className="hv-top-light-floor" />
      </div>
      <PublicHeader />
      <main className="relative z-10">
        {/* Hero — generated look image jaisa: light beam, bokeh sides, brain + code right */}
        <section ref={heroRef} className="relative overflow-hidden">
          <motion.div aria-hidden style={{ opacity: heroGlowOpacity }} className="pointer-events-none absolute inset-0">
            <div className="look-beam absolute left-1/2 top-0 h-[46rem] w-[70rem] -translate-x-1/2" />
            <div className="look-rays absolute left-1/2 top-0 h-[38rem] w-[80rem] -translate-x-1/2" />
            <div className="look-dust absolute inset-0" />
            <div className="dot-grid absolute inset-0 opacity-40" />
            <div className="look-bokeh blur-orb absolute -left-24 top-[38%] h-56 w-56 bg-[#7C3AED]/55" />
            <div className="look-bokeh absolute -left-10 top-[62%] h-32 w-32 bg-[#A78BFA]/40" />
            <div className="look-bokeh blur-orb-slow absolute -right-20 top-[42%] h-64 w-64 bg-[#22D3EE]/45" />
            <div className="look-bokeh absolute -right-8 top-[70%] h-40 w-40 bg-[#7C3AED]/45" />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,#05070D_0%,transparent_26%)]" />
          </motion.div>
          <div className="relative mx-auto grid max-w-[1480px] gap-12 px-6 pb-24 pt-10 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:pt-14">
            <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }} style={{ y: heroTextY }} className="min-w-0 lg:pt-20">
              <h1 className="font-hero text-[2.85rem] font-semibold leading-[1.06] sm:text-[3.6rem] sm:leading-[1.04] tracking-tight lg:text-[5.4rem]">
                Four AI models.<br />One <span className="shiny-text">workspace.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-300">
                Build, test, and deploy across the top AI providers — no context switching. One unified workspace for prompts, code, and data, with real-time responses and automatic failover.
              </p>
              <p className="mt-6 flex flex-wrap items-center gap-x-2 font-hero text-2xl font-medium text-slate-200">One workspace for <WordRotate /></p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Magnetic>
                  <Link to="/register" className="shimmer-btn inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#818CF8] to-[#38BDF8] px-8 py-4 text-base font-semibold text-white shadow-[0_0_36px_rgba(124,58,237,0.55)] transition-shadow hover:shadow-[0_0_52px_rgba(56,189,248,0.65)]">
                    Start building free <ArrowRight size={18} className="-rotate-45" />
                  </Link>
                </Magnetic>
                <Link to="/about" className="glass-look inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-base font-semibold text-slate-50 transition-all hover:border-white/35">
                  <FileText size={18} /> View docs
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-2 border-t border-white/10 pt-6 text-sm text-slate-300">
                <span className="flex items-center gap-2"><i className="h-1.5 w-1.5 rounded-full bg-emerald-300" />All models online</span>
                <span className="flex items-center gap-2"><i className="h-1.5 w-1.5 rounded-full bg-emerald-300" />Automatic failover</span>
                <span className="flex items-center gap-2"><i className="h-1.5 w-1.5 rounded-full bg-emerald-300" />20 free chats daily</span>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 36, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} style={{ y: heroVisualY, scale: heroVisualScale, rotateY: calm3d ? 0 : heroVisualRotateY, transformPerspective: 1200 }} className="relative min-w-0 space-y-5">
              <div className="glass-look group relative aspect-[768/388] overflow-hidden rounded-[1.4rem] shadow-[0_35px_110px_rgba(34,211,238,0.22),0_30px_90px_rgba(0,0,0,0.6)] ring-1 ring-cyan-200/20">
                <img src="/holo-brain.png" alt="HARVOX neural core" loading="eager" decoding="async" fetchPriority="high" className="brain-parallax h-[112%] w-full object-cover object-center" />
                <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[1.4rem] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-40px_70px_rgba(5,7,13,0.35)]" />
                <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[10px] text-slate-100 backdrop-blur-md"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22D3EE]" /> live</span>
              </div>
              <ChatMockup />
            </motion.div>
          </div>
        </section>

        {/* Haris ka Spline 3D model — hero ke neeche */}
        <DemoChat />
        <section ref={splineRef} className="scene-3d relative overflow-hidden">
          <motion.div aria-hidden style={{ opacity: splineGlow }} className="pointer-events-none absolute inset-0">
            <div className="blur-orb absolute left-1/2 top-0 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-[#7C3AED]/25 blur-[130px]" />
            <div className="absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[110px]" />
            <div className="absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-[#A78BFA]/15 blur-[110px]" />
          </motion.div>
          <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
            <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">HARVOX Core</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl gsap-reveal">Meet the core behind <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">every answer</span></h2>
              <p className="mt-5 text-lg leading-relaxed text-slate-400">One core routes your prompt to Gemini, Groq, Cerebras or OpenRouter — and fails over automatically if a provider slows down. Drag the model, it is live 3D.</p>
            </motion.div>
            <motion.div style={calm3d ? undefined : { scale: splineScale, rotateX: splineRotateX, y: splineY, transformPerspective: 1300, transformStyle: 'preserve-3d' }} className="relative mx-auto mt-12 h-[440px] max-w-5xl overflow-hidden rounded-[2rem] shadow-[0_60px_160px_rgba(124,58,237,0.45)] border border-white/12 bg-white/[0.03] shadow-[0_50px_140px_rgba(124,58,237,0.4)] backdrop-blur-xl lg:h-[560px]">
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(124,58,237,0.3),transparent_65%)]" />
              <SplineComponent scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode" className="relative h-full w-full" />
              <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-200 backdrop-blur-md">HARVOX Core · 3D</span>
              <span className="absolute bottom-5 right-5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-300 backdrop-blur-md">Drag to rotate</span>
            </motion.div>
          </div>
        </section>


        {/* Problem + How it works — Aceternity Timeline style */}
        <section className="relative overflow-hidden border-y border-white/[0.07] bg-[#070B16]">
          <div aria-hidden className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-[#7C3AED]/20 blur-[120px]" />
          <div className="relative mx-auto grid max-w-7xl gap-14 px-6 py-20 lg:grid-cols-2 lg:px-10 lg:py-24">
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">The problem</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl gsap-reveal">One model slows down, and your work stops with it.</h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-400">A single AI tab means a single point of failure: a slow provider, a daily limit, or an answer that is not good enough sends you to another site to start again.</p>
              <div className="glass-look mt-8 rounded-3xl p-6">
                <p className="font-hero text-xl font-medium text-white">HARVOX keeps the conversation, and changes the engine.</p>
                <p className="mt-3 leading-relaxed text-slate-400">Gemini, Groq, Cerebras and OpenRouter sit behind one workspace, with automatic failover and per-conversation model switching.</p>
              </div>
            </motion.div>
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">How it works</p>
              <div className="timeline mt-8 space-y-8">
                {[
                  [UserPlus, 'Create your free account', 'Start with 20 AI chats and 10 code generations every day. No card needed.'],
                  [MousePointerClick, 'Pick a model, or let HARVOX route it', 'Choose Gemini, Groq, Cerebras or OpenRouter per conversation. If one slows down, failover switches for you.'],
                  [Sparkles, 'Chat, speak, build and study in one tab', 'Use voice, files, the terminal, memory and study tools without losing context between tools.'],
                ].map(([Icon, title, body], i) => (
                  <motion.div key={title} {...reveal} transition={{ duration: 0.55, delay: i * 0.08 }} className="timeline-item">
                    <span className="timeline-dot"><Icon size={17} /></span>
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">Step {i + 1}</p>
                    <h3 className="mt-1 font-hero text-2xl font-medium tracking-tight">{title}</h3>
                    <p className="mt-2 max-w-md leading-relaxed text-slate-400">{body}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Providers orbit — Magic UI OrbitingCircles + AnimatedBeam style */}
        <section className="relative overflow-hidden py-16">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-2 lg:px-10">
            <motion.div {...reveal} className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">One core, four providers</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight gsap-reveal">Every model, connected to the same core</h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-400">Gemini, Groq, Cerebras and OpenRouter orbit one HARVOX core. Pick a model per chat, or let failover switch for you when a provider slows down.</p>
            </motion.div>
            <motion.div {...reveal} aria-hidden className="orbit-stage">
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 300" fill="none">
                <line x1="150" y1="150" x2="150" y2="8" stroke="rgba(103,232,249,.45)" className="beam-pulse" />
                <line x1="150" y1="150" x2="292" y2="150" stroke="rgba(167,139,250,.45)" className="beam-pulse" />
                <line x1="150" y1="150" x2="150" y2="292" stroke="rgba(103,232,249,.4)" className="beam-pulse" />
                <line x1="150" y1="150" x2="8" y2="150" stroke="rgba(167,139,250,.4)" className="beam-pulse" />
              </svg>
              <div className="orbit-ring" /><div className="orbit-ring rev" />
              <span className="orbit-chip" style={{ left: '50%', top: '2%' }}><i style={{ background: '#38BDF8' }} />Gemini</span>
              <span className="orbit-chip" style={{ left: '98%', top: '50%' }}><i style={{ background: '#F59E0B' }} />Groq</span>
              <span className="orbit-chip" style={{ left: '50%', top: '98%' }}><i style={{ background: '#6EE7B7' }} />Cerebras</span>
              <span className="orbit-chip" style={{ left: '2%', top: '50%' }}><i style={{ background: '#A78BFA' }} />OpenRouter</span>
              <span className="orbit-chip" style={{ left: '84%', top: '16%' }}><i style={{ background: '#F9A8D4' }} />ElevenLabs</span>
              <span className="orbit-chip" style={{ left: '16%', top: '84%' }}><i style={{ background: '#34D399' }} />Supabase</span>
              <div className="orbit-core"><span className="font-hero text-sm font-semibold text-white">HARVOX</span><span className="font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-200">Core</span></div>
            </motion.div>
          </div>
        </section>

        {/* Providers — MotionSites style marquee strip */}
        <section className="border-y border-white/[0.07] py-6">
          <div className="marquee mx-auto max-w-7xl px-6 lg:px-10">
            <div className="marquee-track items-center gap-14 pr-14">
              {[0,1].map((dup) => (
                <div key={dup} aria-hidden={dup === 1} className="flex items-center gap-14">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">Powered by</span>
                  {['Google Gemini', 'Groq', 'Cerebras', 'OpenRouter', 'ElevenLabs', 'Supabase'].map((p) => (
                    <span key={p} className="whitespace-nowrap font-hero text-base font-medium text-slate-300">{p}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur-xl lg:grid-cols-4">
            {[[4,'AI providers in one chat'],[20,'free chats every day'],[500,'Pro chats every day'],[1,'tab for chat, voice, files']].map(([n,d])=>(
              <motion.div key={d} {...reveal} className="bg-[#070B16]/90 p-7 transition-colors hover:bg-[#0B1122]">
                <p className="font-hero text-5xl font-semibold text-white"><CountUp to={n} /></p>
                <p className="mt-2 text-sm text-slate-400">{d}</p>
              </motion.div>))}
          </div>
        </section>

        {/* Bento features */}
        <section id="product" className="relative mx-auto max-w-7xl px-6 pb-8 lg:px-10">
          <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[110px]" />
          <motion.div {...reveal} className="relative max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">Inside HARVOX</p>
            <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight gsap-reveal">Built like a workspace, feels like one tool</h2>
          </motion.div>
          <div className="relative mt-12 grid gap-5 md:grid-cols-3">
            {[
              ['Model failover','One provider slows down, HARVOX switches to another mid-chat. You keep working.','md:col-span-2',RefreshCw],
              ['Voice assistant','ElevenLabs voice, switch models and modes by speaking.','',Waves],
              ['Persistent memory','Context, tagging and conflict detection across every chat.','',Brain],
              ['Study tools','Flashcards, MCQs, notes and daily plans from your own material.','',GraduationCap],
              ['Document analysis','PDF and DOCX summarised, questioned and turned into notes.','',FileText],
            ].map(([t,d,span,Icon],i)=>(
              <motion.article key={t} {...reveal} transition={{duration:0.55,delay:i*0.06,ease:[0.22,1,0.36,1]}} onMouseMove={spot} className={`spotlight-card group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-white/[0.025] p-7 transition-colors duration-300 hover:border-white/[0.18] ${span}`}>                <div className="relative flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#7C3AED]/30 to-[#22D3EE]/20 text-cyan-200"><Icon size={20} /></span>
                  <span className="font-mono text-xs text-slate-500 group-hover:text-cyan-300">0{i+1}</span>
                </div>
                <h3 className="relative mt-5 font-hero text-2xl font-medium tracking-tight">{t}</h3>
                <p className="relative mt-3 leading-relaxed text-slate-400">{d}</p>
              </motion.article>))}
          </div>
        </section>


        {/* Comparison — real HARVOX features vs a typical single-model chat */}
        <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
          <motion.div {...reveal} className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Why one workspace</p>
            <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl gsap-reveal">HARVOX vs a single AI tool</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-400">The difference is not another chatbot. It is four providers, voice, files and study tools sharing one account and one memory.</p>
          </motion.div>
          <motion.div {...reveal} className="mt-10 overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.025] backdrop-blur-xl">
            <table className="compare-table w-full min-w-[640px] text-left text-sm">
              <thead><tr><th>Capability</th><th>HARVOX</th><th>Typical single-model chat</th></tr></thead>
              <tbody>
                {compareRows.map(([label, harvox, single]) => (
                  <tr key={label}>
                    <td className="font-medium text-slate-200">{label}</td>
                    <td>{harvox === true ? <span className="compare-yes"><Check size={16} /> Included</span> : harvox}</td>
                    <td>{single === false ? <span className="compare-no"><X size={16} /> Not included</span> : <span className="text-slate-400">{single}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        </section>

        {/* Use cases */}
        <section className="relative overflow-hidden border-y border-white/[0.07] bg-[#080D1A]">
          <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[110px]" />
          <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-10">
            <motion.div {...reveal} className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Use cases</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight gsap-reveal">One login, three kinds of work</h2>
            </motion.div>
            <UseCaseSlider />
          </div>
        </section>

        {/* What it does — numbered rows, not identical cards */}
        <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
          <motion.div {...reveal} className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Capabilities</p>
            <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">What HARVOX <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">actually does</span></h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-400">Four things, done properly, in one login.</p>
          </motion.div>
          <div className="mt-14">
            {rows.map((r) => (
              <motion.article key={r.n} {...reveal} className="group grid gap-6 border-t border-white/[0.07] px-2 py-10 transition-colors duration-300 hover:bg-white/[0.04] hover:shadow-[inset_0_0_60px_rgba(124,58,237,0.08)] md:grid-cols-[80px_1fr_1.2fr] md:gap-10">
                <span className="font-mono text-sm text-slate-500 transition-colors duration-300 group-hover:text-[#22D3EE]">{r.n}</span>
                <h3 className="font-hero text-2xl font-medium leading-snug tracking-tight">{r.title}</h3>
                <div>
                  <p className="leading-relaxed text-slate-400">{r.body}</p>
                  <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                    {r.detail.map((d) => (
                      <li key={d} className="flex items-center gap-2 text-sm text-slate-300"><Check size={14} className="text-[#22D3EE]" />{d}</li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* Workspace strip */}
        <section id="solutions" className="border-y border-white/[0.07] bg-[#080D1A]">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:px-10">
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Workspace OS</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl gsap-reveal">A workspace, not just a chatbot</h2>
              <p className="mt-5 max-w-lg leading-relaxed text-slate-400">
                Generate code, debug an error, analyse a PDF, scaffold a project, then open the terminal and run it — the tools share one account and one memory, so you stop re-explaining yourself to five different tabs.
              </p>
              <div className="mt-8 grid max-w-lg grid-cols-2 gap-x-8 gap-y-4 text-sm">
                {[['Code generation', 'Boilerplate to full components'], ['Debug assistant', 'Paste an error, get the fix'], ['Project architect', 'Scaffold a stack from one prompt'], ['Document analysis', 'PDF and DOCX, summarised']].map(([t, d]) => (
                  <div key={t}><p className="font-medium text-slate-100">{t}</p><p className="mt-1 text-slate-500">{d}</p></div>
                ))}
              </div>
            </motion.div>
            <motion.div {...reveal} className="overflow-hidden rounded-xl border border-white/10 bg-black/60">
              <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3 font-mono text-[11px] text-slate-500">
                <Terminal size={13} /> workspace — terminal
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-[1.9] text-slate-300">{`$ ls
api/  client/  notes/  README.md
$ npm run dev
  VITE ready in 412 ms
  Local: http://localhost:5173/
$ harvox "create a deploy checklist"
  ✓ build passes   ✓ env vars set
  ✓ routes tested  → ready to ship`}</pre>
              <div className="flex items-center gap-5 border-t border-white/[0.07] px-5 py-3.5 text-xs text-slate-500">
                <span className="flex items-center gap-1.5"><FolderOpen size={13} /> Files</span>
                <span className="flex items-center gap-1.5"><FileText size={13} /> Notes</span>
                <span className="flex items-center gap-1.5"><Mic size={13} /> Voice</span>
              </div>
            </motion.div>
          </div>
        </section>


        {/* Voice */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute left-0 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#7C3AED]/25 blur-[120px]" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:px-10">
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">Voice</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight gsap-reveal">Ask out loud. Hear the answer.</h2>
              <p className="mt-5 max-w-lg leading-relaxed text-slate-400">The ElevenLabs voice assistant answers while your hands stay on the keyboard. Change the model, the persona or the mode — Focus, Study or Meeting — without breaking the conversation.</p>
              <Link to="/register" className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,58,237,0.45)]">Try voice free <ArrowRight size={16} /></Link>
            </motion.div>
            <motion.div {...reveal} className="glass-look rounded-3xl p-7">
              <div className="flex items-end gap-1.5" aria-hidden>
                {[18,34,52,28,64,44,78,38,58,26,70,48,32,60,40,22,54,36,66,30].map((h,i)=>(
                  <span key={i} className="wave-bar w-2 origin-bottom rounded-full bg-gradient-to-t from-[#7C3AED] to-[#22D3EE]" style={{height:h, animationDelay:`${i*0.09}s`}} />))}
              </div>
              <p className="mt-7 text-slate-200">"HARVOX, switch to Groq and explain this error like I am five."</p>
              <p className="mt-3 font-mono text-xs uppercase tracking-widest text-slate-500">ElevenLabs · model switch by voice</p>
            </motion.div>
          </div>
        </section>


        {/* Globe — light CSS/SVG world section, no heavy library */}
        <section className="relative overflow-hidden border-t border-white/[0.07]">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7C3AED]/20 blur-[130px]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:px-10">
            <motion.div {...reveal}>
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-cyan-300"><Globe2 size={15} /> Built in Quetta</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl gsap-reveal">Made in Quetta. Open in any browser.</h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-400">HARVOX was designed and built by Muhammad Haris Khan in Quetta, Pakistan. There is nothing to install: chat, voice, files and the terminal run in the browser tab you already have open.</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                {['Quetta, Pakistan', 'Browser based', 'Nothing to install'].map((t) => <span key={t} className="rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-sm text-slate-300">{t}</span>)}
              </div>
            </motion.div>
            <motion.div {...reveal} aria-hidden className="globe-wrap">
              <svg viewBox="0 0 420 420" className="globe-svg" fill="none">
                <defs>
                  <radialGradient id="hv-globe" cx="35%" cy="30%"><stop stopColor="#A78BFA" stopOpacity=".55" /><stop offset=".55" stopColor="#7C3AED" stopOpacity=".22" /><stop offset="1" stopColor="#22D3EE" stopOpacity=".08" /></radialGradient>
                  <linearGradient id="hv-arc" x1="0" x2="1"><stop stopColor="#A78BFA" /><stop offset="1" stopColor="#22D3EE" /></linearGradient>
                </defs>
                <circle cx="210" cy="210" r="168" fill="url(#hv-globe)" stroke="rgba(167,139,250,.55)" />
                <ellipse cx="210" cy="210" rx="168" ry="58" stroke="rgba(103,232,249,.35)" />
                <ellipse cx="210" cy="210" rx="168" ry="112" stroke="rgba(255,255,255,.14)" />
                <ellipse cx="210" cy="210" rx="58" ry="168" stroke="rgba(103,232,249,.35)" />
                <ellipse cx="210" cy="210" rx="112" ry="168" stroke="rgba(255,255,255,.14)" />
                <line x1="42" y1="210" x2="378" y2="210" stroke="rgba(255,255,255,.16)" />
                <line x1="210" y1="42" x2="210" y2="378" stroke="rgba(255,255,255,.16)" />
                <path d="M118 272 Q210 118 318 150" stroke="url(#hv-arc)" strokeWidth="2" className="beam-pulse" />
                <path d="M96 164 Q210 318 330 268" stroke="url(#hv-arc)" strokeWidth="2" className="beam-pulse" />
                <circle cx="118" cy="272" r="5" fill="#22D3EE" /><circle cx="318" cy="150" r="5" fill="#A78BFA" />
                <circle cx="96" cy="164" r="4" fill="#A78BFA" /><circle cx="330" cy="268" r="4" fill="#22D3EE" />
                <circle cx="210" cy="210" r="7" fill="#fff" /><circle cx="210" cy="210" r="16" stroke="rgba(103,232,249,.7)" className="globe-ping" />
              </svg>
              <span className="globe-label">Quetta · HARVOX</span>
            </motion.div>
          </div>
        </section>

        {/* Pricing */}
        <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
          <motion.div {...reveal} className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Plans</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">Pricing</h2>
              <p className="mt-4 max-w-md text-lg text-slate-400">Start free. Upgrade when 20 chats a day stops being enough.</p>
            </div>
            <Link to="/pricing" className="flex items-center gap-2 text-sm font-medium text-[#22D3EE] hover:underline">Full comparison <ArrowRight size={15} /></Link>
          </motion.div>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <div className="billing-toggle" role="group" aria-label="Billing period">
              {[['monthly', 'Monthly'], ['yearly', 'Yearly']].map(([value, label]) => (
                <button key={value} type="button" onClick={() => setBilling(value)} aria-pressed={billing === value} className={billing === value ? 'is-active' : ''}>
                  {billing === value && <motion.span layoutId="landing-billing-pill" className="billing-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative z-10">{label}{value === 'yearly' ? ' · soon' : ''}</span>
                </button>
              ))}
            </div>
            {billing === 'yearly' && <p className="max-w-xl text-sm text-slate-400">Yearly billing is not live yet, so nothing changes here: Pro stays <span className="text-slate-100">PKR 500/month</span>. No yearly price is being charged or promised.</p>}
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              { name: 'Free', price: 'PKR 0', per: 'forever', feats: ['20 AI chats / day', '10 code generations / day', 'Basic project templates', 'Community support'], cta: 'Create free account', to: '/register', hot: false },
              { name: 'Pro', price: 'PKR 500', per: '/month', feats: ['500 AI chats / day', '200 code generations / day', 'Full project architect', 'Document analysis (PDF/DOCX)', 'Voice assistant', 'Priority support'], cta: 'Upgrade to Pro', to: '/app/billing', hot: true },
            ].map((p) => (
              <motion.div key={p.name} {...reveal} className={`rounded-2xl border p-8 transition-all duration-300 hover:-translate-y-1.5 ${p.hot ? 'border-beam border-[#22D3EE]/40 bg-[#0D1226]/80 backdrop-blur-xl shadow-[0_24px_70px_rgba(34,211,238,0.07)] hover:shadow-[0_32px_90px_rgba(124,58,237,0.45)]' : 'border-white/12 bg-white/[0.04] backdrop-blur-xl hover:border-white/25'}`}>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-hero text-xl font-medium">{p.name}</h3>
                  {p.hot && <span className="rounded-full bg-[#22D3EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-black">Most used</span>}
                </div>
                <p className="mt-6 font-hero text-4xl font-semibold tracking-tight">{p.price}<span className="ml-2 text-base font-normal text-slate-500">{p.per}</span></p>
                <ul className="mt-7 space-y-3 text-sm text-slate-300">
                  {p.feats.map((f) => <li key={f} className="flex items-center gap-2.5"><Check size={15} className="shrink-0 text-[#22D3EE]" />{f}</li>)}
                </ul>
                <Link to={p.to} className={`mt-9 block rounded-lg px-6 py-3 text-center text-sm font-semibold transition-colors ${p.hot ? 'bg-[#22D3EE] text-black hover:bg-[#67E8F9]' : 'border border-white/15 text-slate-100 hover:border-white/35'}`}>{p.cta}</Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">FAQ</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">Questions</h2>
              <p className="mt-4 text-slate-400">Anything else, ask inside the app — it is quite good at answering.</p>
            </motion.div>
            <motion.div {...reveal} className="trace-wrap">
              {faqs.map(([q, a], i) => (
                <div key={q} className="blur-fade border-t border-white/[0.07]" style={{ animationDelay: `${i * 70}ms` }}>
                  <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left">
                    <span className="font-hero text-lg font-medium">{q}</span>
                    <ChevronDown size={18} className={`shrink-0 text-slate-500 transition-transform duration-300 ${openFaq === i ? 'rotate-180' : ''}`} />
                  </button>
                  <motion.div initial={false} animate={{ height: openFaq === i ? 'auto' : 0, opacity: openFaq === i ? 1 : 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                    <p className="max-w-2xl pb-6 leading-relaxed text-slate-400">{a}</p>
                  </motion.div>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Creator — Muhammad Haris Khan */}
        <section className="relative overflow-hidden border-t border-white/[0.07]">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="blur-orb absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#7C3AED]/25 blur-[110px]" />
            <div className="blur-orb-slow absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-[#22D3EE]/20 blur-[110px]" />
          </div>
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:px-10 lg:py-24">
            <motion.div {...reveal} className="tilt-wrap relative mx-auto w-full max-w-md">
              <div aria-hidden className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[#7C3AED]/50 via-transparent to-[#22D3EE]/40 blur-xl" />
              <img src="/creator.jpg" alt="Muhammad Haris Khan, creator of HARVOX" loading="lazy" decoding="async"
                onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5; e.currentTarget.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = ''; }}
                className="tilt-card relative aspect-[4/5] w-full rounded-[1.8rem] border border-white/15 object-cover shadow-[0_30px_80px_rgba(0,0,0,0.5)]" />
              <span className="absolute bottom-5 left-5 rounded-full border border-white/20 bg-black/50 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-200 backdrop-blur-md">Creator · Quetta, Pakistan</span>
            </motion.div>
            <motion.div {...reveal}>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Meet the creator</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">Built by <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">Muhammad Haris Khan</span></h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-400">Full Stack Developer from Quetta, Pakistan. HARVOX is his AI workspace — four AI providers, voice, files and a terminal in one browser tab, designed and built end to end by Haris.</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                {['Full Stack Developer','React · Node.js','AI Products','Quetta, Pakistan'].map((t)=>(<span key={t} className="rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-sm text-slate-300 backdrop-blur-md">{t}</span>))}
              </div>
              <div className="mt-9 flex flex-wrap gap-4">
                <a href="https://portfolio-new-blush-phi-42.vercel.app" target="_blank" rel="noopener noreferrer" className="shimmer-btn inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#818CF8] to-[#38BDF8] px-7 py-3.5 font-semibold text-white shadow-[0_0_34px_rgba(124,58,237,0.5)] transition-all hover:-translate-y-0.5 hover:shadow-[0_0_50px_rgba(56,189,248,0.6)]">View portfolio <ArrowRight size={17} className="-rotate-45" /></a>
                <a href="https://github.com/hariskhan123786" target="_blank" rel="noopener noreferrer" className="glass-look inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 font-semibold text-slate-50 transition-all hover:-translate-y-0.5 hover:border-white/35"><Github size={17} /> GitHub · hariskhan123786</a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden border-t border-[#22D3EE]/20 bg-[linear-gradient(120deg,#0A0F24,#120A2E_55%,#06202B)]">
          <div aria-hidden className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[#22D3EE]/[0.07] blur-3xl" />
          <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-6 py-16 lg:px-10">
            <div><p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Start today</p><h2 className="mt-3 max-w-xl font-hero text-3xl font-semibold tracking-tight lg:text-5xl">Your first 20 chats today are <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">free.</span></h2></div>
            <Link to="/register" className="shimmer-btn inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,58,237,0.45)] transition-all hover:shadow-[0_0_45px_rgba(34,211,238,0.55)]">
              Create account <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
