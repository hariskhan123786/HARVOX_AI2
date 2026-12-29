import { useState, useEffect, useRef } from 'react';
import { noteAPI, aiAPI, chatAPI } from '../../services/api';
import { useParams, Link } from 'react-router-dom';
import GlassCard from '../../components/ui/GlassCard';
import NeonButton from '../../components/ui/NeonButton';
import { FileText, Search, Plus, Trash2, Edit2, Check, X, Copy, Sparkles, BookOpen, Eye, Columns, Flame, Target, CalendarDays } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { formatDistanceToNow } from 'date-fns';


// Study progress is kept on this device only (localStorage), keyed by local date.
const STUDY_PROGRESS_KEY = 'harvox_study_progress_v1';
const studyDayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const emptyStudyDay = () => ({ minutes: 0, flashcards: 0, mcqs: 0, correct: 0, sessions: 0 });
function loadStudyProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STUDY_PROGRESS_KEY) || 'null');
    if (saved && typeof saved === 'object' && saved.days && typeof saved.days === 'object') {
      return { goalMinutes: [15, 30, 45, 60].includes(saved.goalMinutes) ? saved.goalMinutes : 30, days: saved.days };
    }
  } catch { /* corrupted storage falls back to a fresh record */ }
  return { goalMinutes: 30, days: {} };
}

// Study page: flashcards, MCQs, a focus timer, streak, daily goal and week calendar.
function StudyPage() {
  const [subject, setSubject] = useState('Data Structures');
  const [cards, setCards] = useState([]);
  const [mcqs, setMcqs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [picked, setPicked] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preset, setPreset] = useState(25);
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [study, setStudy] = useState(loadStudyProgress);
  const reviewedCardsRef = useRef(new Set());
  useEffect(() => {
    try { localStorage.setItem(STUDY_PROGRESS_KEY, JSON.stringify(study)); } catch { /* storage full/blocked: progress stays in memory */ }
  }, [study]);
  const logStudy = (patch) => setStudy(prev => {
    const key = studyDayKey();
    const day = { ...emptyStudyDay(), ...(prev.days[key] || {}) };
    Object.entries(patch).forEach(([field, amount]) => { day[field] = Math.max(0, (day[field] || 0) + amount); });
    return { ...prev, days: { ...prev.days, [key]: day } };
  });
  const todayKey = studyDayKey();
  const today = { ...emptyStudyDay(), ...(study.days[todayKey] || {}) };
  const goalPct = Math.min(100, Math.round((today.minutes / study.goalMinutes) * 100));
  // Streak: consecutive active days ending today, or yesterday if today is not logged yet.
  const streak = (() => {
    const cursor = new Date();
    if (!(study.days[studyDayKey(cursor)]?.minutes > 0)) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (study.days[studyDayKey(cursor)]?.minutes > 0) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  })();
  const week = (() => {
    const monday = new Date(); monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday); date.setDate(monday.getDate() + i);
      const key = studyDayKey(date);
      return { key, label: 'MTWTFSS'[i], dateNum: date.getDate(), minutes: study.days[key]?.minutes || 0, isToday: key === todayKey };
    });
  })();
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (seconds === 0 && running) { setRunning(false); logStudy({ minutes: preset, sessions: 1 }); }
    // logStudy is intentionally read fresh when the timer reaches zero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, running, preset]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const progress = preset ? Math.round(((preset * 60 - seconds) / (preset * 60)) * 100) : 0;
  const generate = async () => {
    if (!subject.trim()) { setError('Enter a subject first, for example "Operating Systems".'); return; }
    setLoading(true); setError('');
    try {
      const { data } = await aiAPI.chat({ message: `Create study material for "${subject}". Reply ONLY valid JSON: {"flashcards":[{"front":"...","back":"..."}],"mcqs":[{"q":"...","options":["a","b","c","d"],"answer":0}]} with 6 flashcards and 5 MCQs.`, provider: 'groq', model: 'llama-3.1-8b-instant' });
      const text = data.reply || data.response || data.message || data.content || '';
      const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      setCards(json.flashcards || []); setMcqs(json.mcqs || []); setIdx(0); setFlipped(false); setPicked({}); reviewedCardsRef.current = new Set();
      if (!json.flashcards?.length) setError('No study material was generated. Please try again.');
    } catch { setError('Study material could not be generated right now. The model may be busy — please try again.'); }
    setLoading(false);
  };
  const answered = Object.keys(picked).length;
  const score = mcqs.filter((m, i) => picked[i] === m.answer).length;
  return (
    <div className="min-h-screen bg-transparent text-white p-4 sm:p-8 max-w-6xl mx-auto w-full">
      <p className="text-xs font-black tracking-[0.25em] text-cyan-300">HARVOX STUDY</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-2">Study smarter, one topic at a time</h1>
      <p className="text-slate-400 mt-2 max-w-2xl">Generate flashcards and MCQs for any subject, then practise with a focused timer.</p>

      <section aria-label="Study streak and daily goal" className="mt-8 rounded-3xl border border-white/10 bg-[#0B1020]/90 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300"><Flame size={22} /></span>
            <div>
              <p className="text-2xl font-black leading-none">{streak} day{streak === 1 ? '' : 's'} streak</p>
              <p className="mt-1.5 text-sm text-slate-400">{today.minutes} of {study.goalMinutes} min today · {today.flashcards} cards · {today.mcqs} MCQs ({today.correct} correct)</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Daily goal in minutes">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400"><Target size={14} /> DAILY GOAL</span>
            {[15, 30, 45, 60].map(m => (
              <button key={m} onClick={() => setStudy(prev => ({ ...prev, goalMinutes: m }))} aria-pressed={study.goalMinutes === m}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-bold transition ${study.goalMinutes === m ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200' : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'}`}>{m} min</button>
            ))}
            <button onClick={() => logStudy({ minutes: 10, sessions: 1 })} className="min-h-9 rounded-full border border-violet-400/40 bg-violet-500/10 px-3 py-1.5 text-xs font-bold text-violet-200 transition hover:bg-violet-500/20">Log 10 min</button>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily goal progress">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-violet-500 to-cyan-400 transition-all duration-500" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="mt-2 text-xs font-semibold text-slate-400">{goalPct >= 100 ? 'Daily goal complete. Keep the streak alive tomorrow.' : `${goalPct}% of today's goal — ${Math.max(0, study.goalMinutes - today.minutes)} minutes to go.`}</p>
        <div className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400"><CalendarDays size={14} /> THIS WEEK</p>
          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2">
            {week.map(day => (
              <div key={day.key} aria-label={`${day.key}: ${day.minutes} minutes${day.isToday ? ', today' : ''}`}
                className={`rounded-2xl border px-1 py-2.5 text-center ${day.isToday ? 'border-cyan-400/60 bg-cyan-400/10' : 'border-white/10 bg-white/[0.03]'}`}>
                <p className="text-[10px] font-black tracking-widest text-slate-500">{day.label}</p>
                <p className="mt-0.5 text-base font-black leading-none">{day.dateNum}</p>
                <p className={`mt-1.5 flex items-center justify-center gap-0.5 text-[10px] font-bold ${day.minutes >= study.goalMinutes ? 'text-emerald-300' : day.minutes > 0 ? 'text-cyan-300' : 'text-slate-600'}`}>
                  {day.minutes >= study.goalMinutes && <Check size={11} />}{day.minutes}m
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1fr_320px] gap-4 mt-8">
        <section className="rounded-3xl border border-violet-400/25 bg-[#0B1020]/90 p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
          <label className="text-xs font-bold tracking-wider text-slate-400">SUBJECT</label>
          <div className="flex flex-wrap gap-3 mt-2">
            <input value={subject} onChange={e => setSubject(e.target.value)} onKeyDown={e => e.key === 'Enter' && generate()} placeholder="e.g. Operating Systems, React, Physics"
              className="flex-1 min-w-[220px] px-4 py-3 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-cyan-400/60 placeholder:text-slate-500" />
            <button onClick={generate} disabled={loading} className="px-5 py-3 rounded-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-500 disabled:opacity-50 hover:brightness-110 transition">
              {loading ? 'Generating…' : 'Generate flashcards + MCQs'}</button>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {['Data Structures','Operating Systems','Database Systems','React','Computer Networks'].map(x => (
              <button key={x} onClick={() => setSubject(x)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${subject === x ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200' : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'}`}>{x}</button>
            ))}
          </div>
          {error && <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">{error}</p>}
          {cards.length === 0 && !loading && (
            <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-center">
              <p className="font-bold">Your study set will appear here</p>
              <p className="text-sm text-slate-400 mt-1">Choose a subject and generate 6 flashcards with 5 practice MCQs.</p>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-cyan-400/25 bg-[#0B1020]/90 p-5 sm:p-6">
          <p className="text-xs font-bold tracking-wider text-slate-400">FOCUS TIMER</p>
          <p className="font-mono text-5xl font-black mt-3 tabular-nums">{mm}:{ss}</p>
          <div className="h-2 rounded-full bg-white/10 mt-4 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500" style={{ width: `${progress}%` }} /></div>
          <div className="flex gap-2 mt-4">
            {[15,25,50].map(m => (
              <button key={m} onClick={() => { setPreset(m); setSeconds(m * 60); setRunning(false); }} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${preset === m ? 'border-violet-400/60 bg-violet-500/15 text-violet-200' : 'border-white/10 bg-white/5 text-slate-400'}`}>{m} min</button>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => { if (seconds === 0 && !running) setSeconds(preset * 60); setRunning(r => !r); }} className="flex-1 px-4 py-2.5 rounded-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-500">{running ? 'Pause' : seconds === 0 ? 'Restart' : 'Start focus'}</button>
            <button onClick={() => { setSeconds(preset * 60); setRunning(false); }} className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-slate-300">Reset</button>
          </div>
          {seconds === 0 && <p className="text-sm text-emerald-300 mt-3">Session complete. Take a short break.</p>}
        </section>
      </div>

      {cards.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Flashcards</h2>
            <span className="text-sm text-slate-400">{idx + 1} of {cards.length}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden"><div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${((idx + 1) / cards.length) * 100}%` }} /></div>
          <button onClick={() => { if (!flipped && !reviewedCardsRef.current.has(idx)) { reviewedCardsRef.current.add(idx); logStudy({ flashcards: 1 }); } setFlipped(f => !f); }} className="w-full min-h-[220px] rounded-3xl border border-violet-400/30 bg-gradient-to-br from-violet-600/20 via-[#0B1020] to-cyan-500/10 p-8 text-left mt-4 hover:border-cyan-400/50 transition">
            <span className="text-xs text-cyan-300 font-black tracking-wider">{flipped ? 'ANSWER' : 'QUESTION'} · Click to flip</span>
            <p className="text-2xl sm:text-3xl font-bold mt-4 leading-snug">{flipped ? cards[idx].back : cards[idx].front}</p>
          </button>
          <div className="flex gap-3 mt-3">
            <button onClick={() => { setIdx(i => Math.max(0, i - 1)); setFlipped(false); }} disabled={idx === 0} className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40">Previous</button>
            <button onClick={() => { setIdx(i => Math.min(cards.length - 1, i + 1)); setFlipped(false); }} disabled={idx === cards.length - 1} className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40">Next card</button>
          </div>
        </section>
      )}

      {mcqs.length > 0 && (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black">MCQ practice</h2>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm font-bold text-emerald-300">Score {score}/{mcqs.length} · Answered {answered}</span>
          </div>
          <div className="space-y-4 mt-4">
            {mcqs.map((m, i) => (
              <div key={i} className="rounded-2xl border border-white/10 bg-[#0B1020]/80 p-5">
                <p className="font-bold">{i + 1}. {m.q}</p>
                <div className="grid sm:grid-cols-2 gap-2 mt-3">
                  {m.options.map((o, j) => {
                    const state = picked[i] === undefined ? 'hover:border-cyan-400/50' : j === m.answer ? 'border-emerald-400/70 bg-emerald-400/10' : picked[i] === j ? 'border-rose-400/70 bg-rose-400/10' : 'opacity-60';
                    return <button key={j} onClick={() => { if (picked[i] === undefined) logStudy({ mcqs: 1, correct: j === m.answer ? 1 : 0 }); setPicked(p => ({ ...p, [i]: j })); }} className={`text-left px-4 py-3 rounded-xl border border-white/10 bg-white/5 transition ${state}`}><span className="font-black text-cyan-300 mr-2">{'ABCD'[j]}.</span>{o}</button>;
                  })}
                </div>
                {picked[i] !== undefined && <p className={`text-sm mt-3 font-semibold ${picked[i] === m.answer ? 'text-emerald-300' : 'text-rose-300'}`}>{picked[i] === m.answer ? 'Correct.' : `Not quite — the correct answer is ${'ABCD'[m.answer]}.`}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// Shared chat (public link)
function SharedChatPage() {
  const { token } = useParams();
  const [chat, setChat] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { chatAPI.shared(token).then(({ data }) => setChat(data.chat)).catch(() => setError('This share link has expired or is invalid.')); }, [token]);
  return (
    <div className="min-h-screen text-white p-4 sm:p-8 max-w-3xl mx-auto w-full">
      <p className="text-cyan-300 font-black tracking-widest text-xs">HARVOX AI · SHARED CHAT</p>
      <h1 className="text-3xl font-black mt-2">{chat?.title || 'Shared chat'}</h1>
      {error && <p className="mt-6 text-amber-300">{error}</p>}
      <div className="space-y-4 mt-8">
        {(chat?.messages || []).map((m, i) => (
          <div key={i} className={`rounded-2xl p-5 border ${m.role === 'user' ? 'border-violet-400/30 bg-violet-600/10' : 'border-white/10 bg-white/[0.03]'}`}>
            <p className="text-xs font-bold text-gray-400 mb-2">{m.role === 'user' ? 'USER' : 'HARVOX'}</p>
            <div className="prose prose-invert max-w-none"><ReactMarkdown>{m.content}</ReactMarkdown></div>
          </div>
        ))}
      </div>
      <Link to="/register" className="inline-block mt-10 px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-500">Create a free account</Link>
    </div>
  );
}

export default function Notes({ study, shared } = {}) {
  if (shared) return <SharedChatPage />;
  if (study) return <StudyPage />;

  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [activeNote, setActiveNote] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', content: '' });
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'ai', 'user'
  const [editorMode, setEditorMode] = useState('split'); // 'write', 'preview', 'split'
  const [noteCopied, setNoteCopied] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchNotes();
  }, [search]);

  const fetchNotes = async () => {
    try {
      const { data } = await noteAPI.list(search);
      setNotes(data.notes);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async () => {
    try {
      const { data } = await noteAPI.create({ title: 'New Note', content: '' });
      setNotes([data.note, ...notes]);
      setActiveNote(data.note);
      setEditForm({ title: data.note.title, content: data.note.content });
      setIsEditing(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdate = async () => {
    if (!activeNote) return;
    try {
      const { data } = await noteAPI.update(activeNote._id, editForm);
      setNotes(notes.map(n => n._id === data.note._id ? data.note : n));
      setActiveNote(data.note);
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await noteAPI.delete(id);
      setNotes(notes.filter(n => n._id !== id));
      if (activeNote?._id === id) {
        setActiveNote(null);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyNote = () => {
    if (!activeNote) return;
    navigator.clipboard.writeText(activeNote.content || '');
    setNoteCopied(true);
    setTimeout(() => setNoteCopied(false), 2000);
  };

  const handleAIRefactor = async () => {
    if (!editForm.content) return;
    setAiLoading(true);
    try {
      const prompt = `Please review, organize, expand slightly and format the following note as highly readable and clean markdown (using bold titles, clear bullet points or headers where appropriate). Do not change the core meaning, just improve the layout and clarity:\n\n${editForm.content}`;
      const { data } = await aiAPI.chat({ message: prompt });
      setEditForm({ ...editForm, content: data.reply });
    } catch (err) {
      console.error(err);
      alert('AI Refactor failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setAiLoading(false);
    }
  };

  const insertMarkdown = (syntaxBefore, syntaxAfter = '') => {
    const textarea = document.getElementById('note-editor-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = editForm.content;
    const selected = text.substring(start, end);
    const replacement = syntaxBefore + selected + syntaxAfter;
    const newContent = text.substring(0, start) + replacement + text.substring(end);
    setEditForm({ ...editForm, content: newContent });
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + syntaxBefore.length, start + syntaxBefore.length + selected.length);
    }, 0);
  };

  const getLineNumbers = (val, minLines = 10) => {
    const linesCount = Math.max(val.split('\n').length, minLines);
    return Array.from({ length: linesCount }, (_, i) => i + 1);
  };

  const filteredNotes = notes.filter(note => {
    if (activeTab === 'all') return true;
    if (activeTab === 'ai') return note.source === 'ai';
    return note.source !== 'ai';
  });

  const wordCount = activeNote?.content ? activeNote.content.split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="h-[calc(100vh-6rem)] flex gap-6">
      {/* Sidebar Archive */}
      <GlassCard hover={false} className="w-80 flex flex-col p-4 h-full border-white/10 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-orbitron font-bold tracking-widest flex items-center">
            <FileText className="w-4 h-4 mr-2 text-neon-blue animate-pulse" />
            NOTE ARCHIVE
          </h2>
          <NeonButton variant="outline" className="p-2 border-white/10 hover:border-neon-blue/40" onClick={handleCreate}>
            <Plus className="w-4 h-4" />
          </NeonButton>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted/50" />
          <input
            type="text"
            placeholder="Search notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#05070D]/50 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:border-neon-blue/50 outline-none text-white transition-all focus:ring-1 focus:ring-neon-blue/20"
          />
        </div>

        {/* Filter Source Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/5 border border-white/5 mb-4 select-none">
          {['all', 'ai', 'user'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-1 text-[9px] font-orbitron font-bold tracking-wider uppercase rounded-lg transition-all ${
                activeTab === tab 
                  ? 'bg-neon-blue/10 border border-neon-blue/30 text-neon-blue font-bold shadow-[0_0_8px_rgba(0,240,255,0.1)]' 
                  : 'border border-transparent text-muted/40 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Notes Archive List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 custom-scrollbar pr-1">
          {filteredNotes.map((note) => (
            <div
              key={note._id}
              onClick={() => {
                setActiveNote(note);
                setEditForm({ title: note.title, content: note.content });
                setIsEditing(false);
              }}
              className={`p-3.5 rounded-xl border relative cursor-pointer overflow-hidden transition-all duration-300 ${
                activeNote?._id === note._id 
                  ? 'bg-[#0a1324]/80 border-neon-blue/45 shadow-[0_0_12px_rgba(0,240,255,0.08)]' 
                  : 'bg-primary/20 border-white/5 hover:border-white/15 hover:bg-white/[0.01]'
              }`}
            >
              {/* Selected Glow Left bar */}
              {activeNote?._id === note._id && (
                <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-neon-blue shadow-[0_0_8px_#22D3EE] rounded-r" />
              )}
              <h3 className="font-semibold text-xs text-white/90 truncate pr-4">{note.title || 'Untitled Note'}</h3>
              <div className="flex items-center justify-between mt-2.5 text-[10px] text-muted/50 font-mono">
                <span>{formatDistanceToNow(new Date(note.updatedAt), { addSuffix: true })}</span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-orbitron font-bold uppercase tracking-wider ${
                  note.source === 'ai' 
                    ? 'bg-neon-purple/10 border border-neon-purple/20 text-neon-purple' 
                    : 'bg-white/5 border border-white/10 text-muted/70'
                }`}>
                  {note.source}
                </span>
              </div>
            </div>
          ))}
          {filteredNotes.length === 0 && (
            <div className="text-center py-8 text-muted/40 font-poppins text-[10px]">
              No documents found.
            </div>
          )}
        </div>
      </GlassCard>

      {/* Main Workspace */}
      <GlassCard hover={false} className="flex-1 p-6 flex flex-col h-full border-white/10 relative overflow-hidden">
        {activeNote ? (
          isEditing ? (
            /* Note Editor Mode */
            <div className="flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between gap-4 pb-2 border-b border-white/5">
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="text-lg font-bold bg-transparent border-b border-white/10 focus:border-neon-blue/50 outline-none pb-1 w-full mr-4 text-white font-orbitron uppercase tracking-wider"
                  placeholder="Note Title"
                />
                
                {/* Editor Mode Selector */}
                <div className="flex items-center gap-1.5 p-0.5 rounded-xl bg-white/5 border border-white/5 select-none shrink-0">
                  {[
                    { mode: 'write', icon: Eye, label: 'Write' },
                    { mode: 'preview', icon: BookOpen, label: 'Preview' },
                    { mode: 'split', icon: Columns, label: 'Split' },
                  ].map((item) => (
                    <button
                      key={item.mode}
                      onClick={() => setEditorMode(item.mode)}
                      className={`p-1.5 px-3 rounded-lg text-[9px] font-orbitron font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
                        editorMode === item.mode
                          ? 'bg-neon-blue/10 border border-neon-blue/20 text-neon-blue'
                          : 'border border-transparent text-muted/40 hover:text-white'
                      }`}
                    >
                      <item.icon className="w-3 h-3" />
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex space-x-2 shrink-0">
                  <NeonButton variant="acid" className="py-2.5 px-4 text-xs font-bold font-orbitron" onClick={handleUpdate}>
                    <Check className="w-3.5 h-3.5 mr-1.5" /> Save
                  </NeonButton>
                  <NeonButton variant="outline" className="py-2.5 px-4 text-xs font-bold font-orbitron border-white/10 hover:border-white/20" onClick={() => setIsEditing(false)}>
                    <X className="w-3.5 h-3.5" />
                  </NeonButton>
                </div>
              </div>

              {/* Text Formatting Toolbar */}
              {editorMode !== 'preview' && (
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white/5 border border-white/5 text-muted select-none">
                  <button onClick={() => insertMarkdown('**', '**')} className="p-1 px-2.5 text-[10px] font-bold rounded hover:bg-white/10 hover:text-white transition-all">B</button>
                  <button onClick={() => insertMarkdown('*', '*')} className="p-1 px-2.5 text-[10px] italic rounded hover:bg-white/10 hover:text-white transition-all">I</button>
                  <button onClick={() => insertMarkdown('`', '`')} className="p-1 px-2.5 text-[10px] font-mono rounded hover:bg-white/10 hover:text-white transition-all">Code</button>
                  <button onClick={() => insertMarkdown('### ')} className="p-1 px-2.5 text-[10px] rounded hover:bg-white/10 hover:text-white transition-all">H3</button>
                  <button onClick={() => insertMarkdown('> ')} className="p-1 px-2.5 text-[10px] rounded hover:bg-white/10 hover:text-white transition-all">Quote</button>
                  <button onClick={() => insertMarkdown('[', '](url)')} className="p-1 px-2.5 text-[10px] rounded hover:bg-white/10 hover:text-white transition-all">Link</button>
                  <button onClick={() => insertMarkdown('- ')} className="p-1 px-2.5 text-[10px] rounded hover:bg-white/10 hover:text-white transition-all">List</button>
                  
                  <div className="h-4 w-[1px] bg-white/10 mx-1" />

                  {/* AI Refactor Button */}
                  <button
                    onClick={handleAIRefactor}
                    disabled={aiLoading || !editForm.content}
                    className="ml-auto p-1 px-3 rounded border border-neon-purple/20 bg-neon-purple/5 hover:bg-neon-purple/15 text-neon-purple hover:text-neon-pink text-[9px] font-orbitron font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3 h-3 ${aiLoading ? 'animate-spin' : ''}`} />
                    {aiLoading ? 'Refactoring...' : 'AI Refactor'}
                  </button>
                </div>
              )}

              {/* Editor Workspace */}
              <div className="flex-1 overflow-hidden min-h-0 flex gap-4">
                {/* Write Panel */}
                {(editorMode === 'write' || editorMode === 'split') && (
                  <div className="flex-1 flex rounded-xl border border-white/10 bg-[#05070D]/50 overflow-hidden relative">
                    <div className="w-9 text-right pr-2 py-3.5 bg-black/20 text-muted/20 select-none border-r border-white/5 text-[11px] leading-6 font-mono">
                      {getLineNumbers(editForm.content, 12).map((ln) => (
                        <div key={ln}>{ln}</div>
                      ))}
                    </div>
                    <textarea
                      id="note-editor-textarea"
                      value={editForm.content}
                      onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                      className="flex-1 bg-transparent border-0 p-3.5 text-white font-mono text-xs leading-6 resize-none outline-none focus:ring-0 custom-scrollbar"
                      placeholder="Start typing your note here (Markdown supported)..."
                    />
                  </div>
                )}

                {/* Preview Panel */}
                {(editorMode === 'preview' || editorMode === 'split') && (
                  <div className="flex-1 rounded-xl border border-white/10 bg-[#05070D]/30 p-5 overflow-y-auto custom-scrollbar prose prose-invert max-w-none text-xs leading-relaxed text-muted font-poppins">
                    {editForm.content ? (
                      <ReactMarkdown
                        components={{
                          h1: ({children}) => <h2 className="font-orbitron font-bold text-white text-base mt-4 mb-2 uppercase">{children}</h2>,
                          h2: ({children}) => <h3 className="font-orbitron font-semibold text-white text-sm mt-3.5 mb-2 uppercase">{children}</h3>,
                          h3: ({children}) => <h4 className="font-orbitron font-medium text-white text-xs mt-3 mb-1.5 uppercase">{children}</h4>,
                          p: ({children}) => <p className="mb-3.5 text-muted/80">{children}</p>,
                          ul: ({children}) => <ul className="list-disc pl-5 mb-3.5 space-y-1">{children}</ul>,
                          ol: ({children}) => <ol className="list-decimal pl-5 mb-3.5 space-y-1">{children}</ol>,
                          blockquote: ({children}) => <blockquote className="border-l-2 border-neon-blue bg-white/[0.01] pl-4 py-1.5 my-3 rounded text-muted font-mono">{children}</blockquote>,
                          code: ({node, inline, children, ...props}) => (
                            inline ? (
                              <code className="bg-white/5 border border-white/10 rounded px-1 py-0.25 font-mono text-white text-[11px]" {...props}>{children}</code>
                            ) : (
                              <pre className="bg-black/40 border border-white/5 p-3.5 rounded-lg font-mono text-[10px] overflow-x-auto my-3"><code {...props}>{children}</code></pre>
                            )
                          )
                        }}
                      >
                        {editForm.content}
                      </ReactMarkdown>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted/30 italic">
                        Empty note preview
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Note View Mode */
            <div className="flex flex-col h-full">
              <div className="flex items-start justify-between border-b border-white/10 pb-4 mb-4">
                <div>
                  <h1 className="text-xl font-bold font-orbitron tracking-wider text-white mb-2">{activeNote.title}</h1>
                  <div className="flex items-center gap-3 text-[10px] text-muted/40 font-mono">
                    <span>Last updated: {new Date(activeNote.updatedAt).toLocaleString()}</span>
                    <span>•</span>
                    <span>{wordCount} words</span>
                    <span>•</span>
                    <span>{readingTime} min read</span>
                  </div>
                </div>
                
                <div className="flex space-x-2 shrink-0">
                  {/* Copy note */}
                  <button
                    onClick={handleCopyNote}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/15 text-muted hover:text-white transition-all cursor-pointer"
                    title="Copy Markdown"
                  >
                    {noteCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>

                  <NeonButton variant="outline" size="sm" className="border-white/10 hover:border-neon-blue/40 text-xs font-bold font-orbitron" onClick={() => setIsEditing(true)}>
                    <Edit2 className="w-3.5 h-3.5 mr-1.5" /> Edit
                  </NeonButton>
                  <button 
                    onClick={() => handleDelete(activeNote._id)}
                    className="p-2.5 rounded-xl bg-red-500/10 text-red-400 border border-red-500/10 hover:bg-red-500/20 hover:border-red-500/20 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 prose prose-invert max-w-none text-xs leading-relaxed text-muted font-poppins">
                <ReactMarkdown
                  components={{
                    h1: ({children}) => <h2 className="font-orbitron font-bold text-white text-base mt-4 mb-2 uppercase">{children}</h2>,
                    h2: ({children}) => <h3 className="font-orbitron font-semibold text-white text-sm mt-3.5 mb-2 uppercase">{children}</h3>,
                    h3: ({children}) => <h4 className="font-orbitron font-medium text-white text-xs mt-3 mb-1.5 uppercase">{children}</h4>,
                    p: ({children}) => <p className="mb-3.5 text-muted/80">{children}</p>,
                    ul: ({children}) => <ul className="list-disc pl-5 mb-3.5 space-y-1">{children}</ul>,
                    ol: ({children}) => <ol className="list-decimal pl-5 mb-3.5 space-y-1">{children}</ol>,
                    blockquote: ({children}) => <blockquote className="border-l-2 border-neon-blue bg-white/[0.01] pl-4 py-1.5 my-3 rounded text-muted font-mono">{children}</blockquote>,
                    code: ({node, inline, children, ...props}) => (
                      inline ? (
                        <code className="bg-white/5 border border-white/10 rounded px-1 py-0.25 font-mono text-white text-[11px]" {...props}>{children}</code>
                      ) : (
                        <pre className="bg-black/40 border border-white/5 p-3.5 rounded-lg font-mono text-[10px] overflow-x-auto my-3"><code {...props}>{children}</code></pre>
                      )
                    )
                  }}
                >
                  {activeNote.content || '*Empty note*'}
                </ReactMarkdown>
              </div>
            </div>
          )
        ) : (
          /* Empty Workspace State */
          <div className="h-full flex items-center justify-center flex-col text-muted opacity-80 py-10 relative">
            <div className="absolute inset-0 bg-grid opacity-5 pointer-events-none" />
            
            {/* Cyber Orb */}
            <div className="relative w-24 h-24 flex items-center justify-center mb-6">
              <div className="absolute inset-0 rounded-full border border-neon-blue/30 border-dashed animate-[spin_20s_linear_infinite]" />
              <div className="absolute inset-2 rounded-full border border-neon-purple/20 border-dotted animate-[spin_10s_linear_infinite_reverse]" />
              
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-neon-purple to-neon-blue p-[2px] shadow-[0_0_20px_rgba(0,240,255,0.3)] animate-pulse flex items-center justify-center">
                <div className="w-full h-full bg-[#05070D] rounded-full flex items-center justify-center">
                  <FileText className="w-4 h-4 text-neon-blue" />
                </div>
              </div>
            </div>
            
            <h3 className="font-orbitron font-bold text-white tracking-widest text-xs uppercase">Awaiting Neural Feed</h3>
            <p className="text-[10px] text-center max-w-[260px] mt-2 leading-relaxed font-poppins">
              Select a document from the sidebar archive or initialize a new record to begin visual synthesis.
            </p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
