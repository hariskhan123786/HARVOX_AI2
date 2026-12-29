import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Github, Linkedin, Menu, X } from 'lucide-react';

// Header/footer (design v9: inlined into existing page files, no new file)
const links = [['/#product', 'Product'], ['/#solutions', 'Solutions'], ['/pricing', 'Pricing'], ['/about', 'Docs'], ['/about#changelog', 'Changelog'], ['/about', 'Company']];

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

function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-3 z-50 px-3 sm:px-6">
      <nav className="mx-auto flex max-w-[1480px] items-center justify-between rounded-full px-6 py-3.5 glass-look shadow-[0_18px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl">
        <Logo />
        <div className="hidden items-center gap-9 lg:flex">
          {links.map(([to, label]) => (
            <Link key={label} to={to} className="text-sm text-slate-400 transition-colors hover:text-slate-50">{label}</Link>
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


const changelog = [
  {
    version: 'HARVOX v22',
    title: 'Study streaks, voice conversation and live code preview',
    items: [
      'Study page now tracks a daily goal, a day streak and a Monday-to-Sunday progress calendar on your device — focus sessions, reviewed flashcards and answered MCQs all count.',
      'Voice Assistant gains a one-screen conversation mode: speak, hear the reply, and HARVOX listens again automatically, with a clear turn indicator and tap-to-interrupt.',
      'Code Generator combines separate HTML, CSS and JavaScript blocks into one live preview that updates as you edit, runs sandboxed away from your account, and can switch between desktop and mobile widths.',
      'Dark, light and AMOLED themes get stronger contrast, clearer keyboard focus, and calmer motion when your device asks for reduced motion.',
    ],
  },
  {
    version: 'Earlier',
    title: 'A calmer, faster workspace',
    items: [
      'Premium dark surfaces with restrained glow across chat, dashboard, settings and admin.',
      'Lite performance mode for phones: the same look with cheaper paint and no backdrop-blur jank while scrolling.',
      'Study tools, notes, shared chats and daily plans brought together inside the workspace.',
    ],
  },
];

const facts = [
  ['Models', 'Gemini, Groq, Cerebras, OpenRouter — with automatic failover'],
  ['Voice', 'ElevenLabs voice assistant, switchable mid-conversation'],
  ['Workspace', 'Sandboxed files and an in-browser terminal (xterm.js)'],
  ['Memory', 'Long-term memory with tagging and conflict detection'],
  ['Study tools', 'Flashcards, MCQs, notes, daily plans, Focus/Study/Meeting modes'],
  ['Stack', 'React, Node/Express, Supabase PostgreSQL, deployed on Vercel'],
];

export default function About() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070D] font-body text-[#F2F2EF]"><div aria-hidden className="pointer-events-none absolute inset-0"><div className="blur-orb absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#7C3AED]/30 blur-[120px]" /><div className="blur-orb-slow absolute -right-32 top-24 h-[24rem] w-[24rem] rounded-full bg-[#22D3EE]/20 blur-[120px]" /></div>
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-6 pb-24 pt-16 lg:px-10 lg:pt-24">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">About HARVOX</p>
          <h1 className="mt-5 font-hero text-5xl font-semibold leading-[1.08] tracking-tight">One tab instead of twelve.</h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-400">
            HARVOX started as a simple frustration: the chat was in one tab, the code in another, the files somewhere else, and every tool forgot what the last one knew. So it became one workspace — four AI providers behind a single chat, a voice assistant, your files and a terminal, sharing one memory.
          </p>
          <p className="mt-4 leading-relaxed text-slate-400">
            It is built and maintained by Haris Khan, a full-stack developer in Quetta, Pakistan. The free plan is genuinely usable — 20 chats a day, no card — because that is how most people will first meet it.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.55 }} className="mt-16 max-w-4xl">
          {facts.map(([k, v]) => (
            <div key={k} className="grid gap-1 border-t border-white/[0.07] py-5 sm:grid-cols-[180px_1fr] sm:gap-8">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-500">{k}</span>
              <span className="text-slate-200">{v}</span>
            </div>
          ))}
        </motion.div>

        <motion.section id="changelog" aria-labelledby="changelog-heading" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.55 }} className="mt-20 max-w-4xl scroll-mt-28">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">Changelog</p>
          <h2 id="changelog-heading" className="mt-4 font-hero text-3xl font-semibold tracking-tight sm:text-4xl">What is new in HARVOX</h2>
          <p className="mt-4 leading-relaxed text-slate-400">
            HARVOX is an AI workspace that brings Gemini, Groq, Cerebras and OpenRouter together with voice conversation, study tools, notes, files, a terminal and a live HTML, CSS and JavaScript code preview — so one tab replaces twelve.
          </p>
          <div className="mt-10 space-y-10">
            {changelog.map((entry) => (
              <article key={entry.version} className="grid gap-3 border-t border-white/[0.07] pt-8 sm:grid-cols-[180px_1fr] sm:gap-8">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">{entry.version}</span>
                <div>
                  <h3 className="text-xl font-semibold text-slate-50">{entry.title}</h3>
                  <ul className="mt-4 space-y-3 leading-relaxed text-slate-400">
                    {entry.items.map((item) => (
                      <li key={item} className="flex gap-3"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#22D3EE]" /><span>{item}</span></li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-10 text-sm text-slate-500">
            New here? <Link to="/register" className="font-semibold text-cyan-300 underline decoration-cyan-300/40 underline-offset-4 hover:text-cyan-200">Create a free HARVOX account</Link>
            {' '}or compare plans on the <Link to="/pricing" className="font-semibold text-cyan-300 underline decoration-cyan-300/40 underline-offset-4 hover:text-cyan-200">pricing page</Link>.
          </p>
        </motion.section>

        <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.55 }}
          className="mt-16 flex flex-wrap items-center justify-between gap-8 border-t border-white/[0.07] pt-12">
          <h2 className="max-w-md font-hero text-3xl font-semibold tracking-tight">Try it with a real question, not a demo.</h2>
          <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,58,237,0.45)]">
            Start free <ArrowRight size={16} />
          </Link>
        </motion.div>
      </main>
      <PublicFooter />
    </div>
  );
}
