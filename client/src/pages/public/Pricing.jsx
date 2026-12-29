import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Github, Linkedin, Menu, X } from 'lucide-react';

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


const plans = [
  {
    name: 'Free', price: 'PKR 0', per: 'forever', note: 'Enough to use HARVOX every day, with daily limits.',
    features: ['20 AI chats / day', '10 code generations / day', 'Basic project templates', 'Community support'],
    cta: 'Create free account', to: '/register', hot: false,
  },
  {
    name: 'Pro', price: 'PKR 500', per: '/month', note: 'For daily development work without watching the counter.',
    features: ['500 AI chats / day', '200 code generations / day', 'Full project architect', 'Document analysis (PDF/DOCX)', 'Voice assistant', 'Priority support'],
    cta: 'Upgrade to Pro', to: '/app/billing', hot: true,
  },
];

export default function Pricing() {
  const [billing, setBilling] = useState('monthly');
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070D] font-body text-[#F2F2EF]"><div aria-hidden className="pointer-events-none absolute inset-0"><div className="blur-orb absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#7C3AED]/30 blur-[120px]" /><div className="blur-orb-slow absolute -right-32 top-24 h-[24rem] w-[24rem] rounded-full bg-[#22D3EE]/20 blur-[120px]" /></div>
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-6 pb-24 pt-16 lg:px-10 lg:pt-24">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">Pricing</p>
          <h1 className="mt-5 font-hero text-5xl font-semibold tracking-tight">Two plans. No surprises.</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">Free covers 20 chats a day. Pro removes the ceiling and adds voice, document analysis and the project architect for PKR 500 a month.</p>
        </motion.div>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <div className="billing-toggle" role="group" aria-label="Billing period">
            {[['monthly', 'Monthly'], ['yearly', 'Yearly']].map(([value, label]) => (
              <button key={value} type="button" onClick={() => setBilling(value)} aria-pressed={billing === value} className={billing === value ? 'is-active' : ''}>
                {billing === value && <motion.span layoutId="pricing-billing-pill" className="billing-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative z-10">{label}{value === 'yearly' ? ' · soon' : ''}</span>
              </button>
            ))}
          </div>
          {billing === 'yearly' && <p className="max-w-xl text-sm text-slate-400">Yearly billing is not live yet, so nothing changes here: Pro stays <span className="text-slate-100">PKR 500/month</span>. No yearly price is being charged or promised.</p>}
        </div>
        <div className="mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
          {plans.map((p, i) => (
            <motion.div key={p.name} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: i * 0.08 }}
              className={`rounded-xl border p-8 ${p.hot ? 'border-[#22D3EE]/40 bg-[#0D1226]' : 'border-white/10 bg-[#0B0F1A]'}`}>
              <div className="flex items-baseline justify-between">
                <h2 className="font-hero text-xl font-medium">{p.name}</h2>
                {p.hot && <span className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">Most used</span>}
              </div>
              <p className="mt-6 font-hero text-4xl font-semibold tracking-tight">{p.price}<span className="ml-2 text-base font-normal text-slate-500">{p.per}</span></p>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">{p.note}</p>
              <ul className="mt-7 space-y-3 border-t border-white/[0.07] pt-7 text-sm text-slate-300">
                {p.features.map((f) => <li key={f} className="flex items-center gap-2.5"><Check size={15} className="shrink-0 text-[#22D3EE]" />{f}</li>)}
              </ul>
              <Link to={p.to} className={`mt-9 flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition-colors ${p.hot ? 'bg-gradient-to-r from-[#7C3AED] to-[#22D3EE] text-white shadow-[0_0_30px_rgba(124,58,237,0.45)]' : 'border border-white/15 text-slate-100 hover:border-white/35'}`}>
                {p.cta} <ArrowRight size={15} />
              </Link>
            </motion.div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-sm leading-relaxed text-slate-500">
          Daily limits reset every day. If a provider is down, HARVOX fails over to another model automatically — your chat keeps working either way.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
