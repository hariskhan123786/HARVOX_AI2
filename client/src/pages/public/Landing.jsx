import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUp, Brain, Check, ChevronDown, FileText, FolderOpen, GraduationCap, Mic, Paperclip, Plus, RefreshCw, Terminal, Waves, Github, Linkedin, Menu, X } from 'lucide-react';
import SplineComponent from '../../components/ui/spline';

// Header/footer (design v9: inlined into existing page files, no new file)
const links = [['/#product', 'Product'], ['/#solutions', 'Solutions'], ['/pricing', 'Pricing'], ['/about', 'Docs'], ['/#changelog', 'Changelog'], ['/about', 'Company']];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <svg width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden>
        <defs><linearGradient id="hv-logo" x1="4" y1="4" x2="44" y2="44"><stop stopColor="#A78BFA"/><stop offset="1" stopColor="#22D3EE"/></linearGradient></defs>
        <path d="M24 3 42 13.5v21L24 45 6 34.5v-21L24 3Z" stroke="url(#hv-logo)" strokeWidth="3.5"/>
        <path d="M24 12 34 18v12L24 36 14 30V18l10-6Z" stroke="url(#hv-logo)" strokeWidth="2.5" opacity=".75"/>
      </svg>
      <span className="font-hero text-[26px] font-semibold tracking-[0.08em] text-white">HARVOX</span>
    </Link>
  );
}

function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-3 z-50 px-3 sm:px-6">
      <nav className="mx-auto flex max-w-[1480px] items-center justify-between rounded-full px-6 py-3.5 glass-look shadow-[0_18px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl">
        <Logo />
        <div className="hidden items-center gap-9 lg:flex">
          {links.map(([to, label]) => (
            <Link key={to} to={to} className="text-sm text-slate-400 transition-colors hover:text-slate-50">{label}</Link>
          ))}
          
          <Link to="/login" className="text-sm text-slate-400 transition-colors hover:text-slate-50">Sign in</Link>
          <Link to="/register" className="rounded-full bg-gradient-to-r from-[#38BDF8] via-[#818CF8] to-[#7C3AED] px-6 py-2.5 text-[15px] font-semibold text-white shadow-[0_0_22px_rgba(124,58,237,0.45)] transition-all hover:shadow-[0_0_34px_rgba(34,211,238,0.55)]">Get started</Link>
        </div>
        <button onClick={() => setOpen(!open)} aria-label="Toggle menu" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-100 lg:hidden">
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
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
            Gemini, Groq, Cerebras and OpenRouter in one browser workspace — chat, voice, files and a terminal, built by Haris Khan in Quetta.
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
          <p>Built by Haris Khan · Quetta, Pakistan</p>
        </div>
      </div>
    </footer>
  );
}


const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
};

const models = ['Gemini', 'Groq', 'Cerebras', 'OpenRouter'];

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
        <span className="truncate text-sm text-slate-500">Ask anything — code, study, files…</span>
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

export default function Landing() {
  const [openFaq, setOpenFaq] = useState(0);
  return (
    <div className="min-h-screen bg-[#05070D] font-body text-[#F2F2EF]">
      <PublicHeader />
      <main>
        {/* Hero — generated look image jaisa: light beam, bokeh sides, brain + code right */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="look-beam absolute left-1/2 top-0 h-[46rem] w-[70rem] -translate-x-1/2" />
            <div className="look-rays absolute left-1/2 top-0 h-[38rem] w-[80rem] -translate-x-1/2" />
            <div className="look-dust absolute inset-0" />
            <div className="look-bokeh blur-orb absolute -left-24 top-[38%] h-56 w-56 bg-[#7C3AED]/55" />
            <div className="look-bokeh absolute -left-10 top-[62%] h-32 w-32 bg-[#BF5AF2]/40" />
            <div className="look-bokeh blur-orb-slow absolute -right-20 top-[42%] h-64 w-64 bg-[#22D3EE]/45" />
            <div className="look-bokeh absolute -right-8 top-[70%] h-40 w-40 bg-[#7C3AED]/45" />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,#05070D_0%,transparent_26%)]" />
          </div>
          <div className="relative mx-auto grid max-w-[1480px] gap-12 px-6 pb-24 pt-10 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:pt-14">
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="min-w-0 lg:pt-20">
              <h1 className="font-hero text-[2.85rem] font-semibold leading-[1.06] sm:text-[3.6rem] sm:leading-[1.04] tracking-tight lg:text-[5.4rem]">
                Four AI models.<br />One <span className="bg-gradient-to-r from-[#7C3AED] via-[#A78BFA] to-[#67E8F9] bg-clip-text text-transparent">workspace.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-300">
                Build, test, and deploy across the top AI providers — no context switching. One unified workspace for prompts, code, and data, with real-time responses and automatic failover.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link to="/register" className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#818CF8] to-[#38BDF8] px-8 py-4 text-base font-semibold text-white shadow-[0_0_36px_rgba(124,58,237,0.55)] transition-all hover:-translate-y-0.5 hover:shadow-[0_0_52px_rgba(56,189,248,0.65)]">
                  Start building free <ArrowRight size={18} className="-rotate-45" />
                </Link>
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
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} className="relative min-w-0 space-y-5">
              <div className="glass-look group relative aspect-[768/388] overflow-hidden rounded-[1.4rem] shadow-[0_35px_110px_rgba(34,211,238,0.22),0_30px_90px_rgba(0,0,0,0.6)] ring-1 ring-cyan-200/20">
                <img src="/holo-brain.png" alt="HARVOX neural core" className="h-full w-full object-cover object-center transition-transform duration-[1400ms] ease-out group-hover:scale-[1.025]" />
                <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[1.4rem] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-40px_70px_rgba(5,7,13,0.35)]" />
                <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[10px] text-slate-100 backdrop-blur-md"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22D3EE]" /> live</span>
              </div>
              <ChatMockup />
            </motion.div>
          </div>
        </section>

        {/* Haris ka Spline 3D model — hero ke neeche */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="blur-orb absolute left-1/2 top-0 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-[#7C3AED]/25 blur-[130px]" />
            <div className="absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[110px]" />
            <div className="absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-[#BF5AF2]/15 blur-[110px]" />
          </div>
          <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
            <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">HARVOX Core</p>
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">Meet the core behind <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">every answer</span></h2>
              <p className="mt-5 text-lg leading-relaxed text-slate-400">One core routes your prompt to Gemini, Groq, Cerebras or OpenRouter — and fails over automatically if a provider slows down. Drag the model, it is live 3D.</p>
            </motion.div>
            <motion.div {...reveal} className="relative mx-auto mt-12 h-[440px] max-w-5xl overflow-hidden rounded-[2rem] border border-white/12 bg-white/[0.03] shadow-[0_50px_140px_rgba(124,58,237,0.4)] backdrop-blur-xl lg:h-[560px]">
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(124,58,237,0.3),transparent_65%)]" />
              <SplineComponent scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode" className="relative h-full w-full" />
              <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-200 backdrop-blur-md">HARVOX Core · 3D</span>
              <span className="absolute bottom-5 right-5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-300 backdrop-blur-md">Drag to rotate</span>
            </motion.div>
          </div>
        </section>

        {/* Providers */}
        <section className="border-y border-white/[0.07]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-10 gap-y-3 px-6 py-6 lg:px-10">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">Powered by</span>
            {['Google Gemini', 'Groq', 'Cerebras', 'OpenRouter', 'ElevenLabs'].map((p) => (
              <span key={p} className="font-hero text-base font-medium text-slate-300">{p}</span>
            ))}
          </div>
        </section>


        {/* Stats */}
        <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur-xl lg:grid-cols-4">
            {[['4','AI providers in one chat'],['20','free chats every day'],['500','Pro chats every day'],['1','tab for chat, voice, files']].map(([n,d])=>(
              <motion.div key={d} {...reveal} className="bg-[#070B16]/90 p-7 transition-colors hover:bg-[#0B1122]">
                <p className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text font-hero text-5xl font-semibold text-transparent">{n}</p>
                <p className="mt-2 text-sm text-slate-400">{d}</p>
              </motion.div>))}
          </div>
        </section>

        {/* Bento features */}
        <section id="product" className="relative mx-auto max-w-7xl px-6 pb-8 lg:px-10">
          <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[110px]" />
          <motion.div {...reveal} className="relative max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">Inside HARVOX</p>
            <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight">Built like a workspace, feels like one tool</h2>
          </motion.div>
          <div className="relative mt-12 grid gap-5 md:grid-cols-3">
            {[
              ['Model failover','One provider slows down, HARVOX switches to another mid-chat. You keep working.','md:col-span-2',RefreshCw],
              ['Voice assistant','ElevenLabs voice, switch models and modes by speaking.','',Waves],
              ['Persistent memory','Context, tagging and conflict detection across every chat.','',Brain],
              ['Study tools','Flashcards, MCQs, notes and daily plans from your own material.','',GraduationCap],
              ['Document analysis','PDF and DOCX summarised, questioned and turned into notes.','',FileText],
            ].map(([t,d,span,Icon],i)=>(
              <motion.article key={t} {...reveal} transition={{duration:0.55,delay:i*0.06,ease:[0.22,1,0.36,1]}} className={`group relative overflow-hidden glass-look rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#22D3EE]/40 hover:shadow-[0_24px_70px_rgba(124,58,237,0.35)] ${span}`}>
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#7C3AED]/20 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
                <div className="relative flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#7C3AED]/30 to-[#22D3EE]/20 text-cyan-200"><Icon size={20} /></span>
                  <span className="font-mono text-xs text-slate-500 group-hover:text-cyan-300">0{i+1}</span>
                </div>
                <h3 className="relative mt-5 font-hero text-2xl font-medium tracking-tight">{t}</h3>
                <p className="relative mt-3 leading-relaxed text-slate-400">{d}</p>
              </motion.article>))}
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
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight lg:text-5xl">A workspace, not just a chatbot</h2>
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
$ harvox "deploy checklist banao"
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
              <h2 className="mt-4 font-hero text-4xl font-semibold tracking-tight">Ask out loud. Hear the answer.</h2>
              <p className="mt-5 max-w-lg leading-relaxed text-slate-400">The ElevenLabs voice assistant answers while your hands stay on the keyboard. Change the model, the persona or the mode — Focus, Study or Meeting — without breaking the conversation.</p>
              <Link to="/register" className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,58,237,0.45)]">Try voice free <ArrowRight size={16} /></Link>
            </motion.div>
            <motion.div {...reveal} className="glass-look rounded-3xl p-7">
              <div className="flex items-end gap-1.5" aria-hidden>
                {[18,34,52,28,64,44,78,38,58,26,70,48,32,60,40,22,54,36,66,30].map((h,i)=>(
                  <span key={i} className="w-2 rounded-full bg-gradient-to-t from-[#7C3AED] to-[#22D3EE]" style={{height:h}} />))}
              </div>
              <p className="mt-7 text-slate-200">"HARVOX, switch to Groq and explain this error like I am five."</p>
              <p className="mt-3 font-mono text-xs uppercase tracking-widest text-slate-500">ElevenLabs · model switch by voice</p>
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
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {[
              { name: 'Free', price: 'PKR 0', per: 'forever', feats: ['20 AI chats / day', '10 code generations / day', 'Basic project templates', 'Community support'], cta: 'Create free account', to: '/register', hot: false },
              { name: 'Pro', price: 'PKR 500', per: '/month', feats: ['500 AI chats / day', '200 code generations / day', 'Full project architect', 'Document analysis (PDF/DOCX)', 'Voice assistant', 'Priority support'], cta: 'Upgrade to Pro', to: '/app/billing', hot: true },
            ].map((p) => (
              <motion.div key={p.name} {...reveal} className={`rounded-2xl border p-8 transition-all duration-300 hover:-translate-y-1.5 ${p.hot ? 'border-[#22D3EE]/40 bg-[#0D1226]/80 backdrop-blur-xl shadow-[0_24px_70px_rgba(34,211,238,0.07)] hover:shadow-[0_32px_90px_rgba(124,58,237,0.45)]' : 'border-white/12 bg-white/[0.04] backdrop-blur-xl hover:border-white/25'}`}>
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
            <motion.div {...reveal}>
              {faqs.map(([q, a], i) => (
                <div key={q} className="border-t border-white/[0.07]">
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

        {/* CTA */}
        <section className="relative overflow-hidden border-t border-[#22D3EE]/20 bg-[linear-gradient(120deg,#0A0F24,#120A2E_55%,#06202B)]">
          <div aria-hidden className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[#22D3EE]/[0.07] blur-3xl" />
          <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-6 py-16 lg:px-10">
            <div><p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Start today</p><h2 className="mt-3 max-w-xl font-hero text-3xl font-semibold tracking-tight lg:text-5xl">Your first 20 chats today are <span className="bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] bg-clip-text text-transparent">free.</span></h2></div>
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,58,237,0.45)] transition-all hover:shadow-[0_0_45px_rgba(34,211,238,0.55)]">
              Create account <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
