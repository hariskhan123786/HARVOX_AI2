import { supabase } from '../config/supabase.js';
import { eventBus } from '../utils/eventBus.js';

// v32 Brain Core: har account ki memory sirf usi account ki.
// - Koi shared/operator identity seed nahi hoti (purana bug: har naye user ko
//   Haris Khan identity mil jati thi).
// - Har query user_id scoped hai; body se user_id kabhi nahi liya jata.
// - Secrets (password/api key/token) memory mein save nahi hote.

export const MEMORY_CATEGORIES = ['identity','preferences','project','conversation','activity','notes','automation','goals','coding_style'];
const SECRET_RE = /(password|passwd|api[_-]?key|secret|token|otp|cnic|iban|credit\s*card)\s*[:=]/i;
export const looksLikeSecret = (t='') => SECRET_RE.test(String(t)) || /\b(sk-[A-Za-z0-9]{16,}|gsk_[A-Za-z0-9]{16,}|AIza[A-Za-z0-9_-]{20,})\b/.test(String(t));

eventBus.on('activity', async ({ userId, actionKey, description, details }) => {
  if (!userId) return;
  const { error } = await supabase.from('brain_memory').insert({
    user_id: userId, category: 'activity', key: actionKey,
    value: String(description || '').slice(0, 500), source: 'system_telemetry', metadata: details || {},
  });
  if (error) console.error('[Memory Core Listener]', error.message);
});

// Purani seeded identity rows ki pehchan (cleanup ke liye, sirf user khud chalaye)
export const OLD_SEEDED_IDENTITY = [
  ['identity','creator','Haris Khan'],['identity','role','Full Stack Developer'],
  ['identity','education','BSCS Student'],['identity','university','University of Balochistan'],
  ['identity','project','HARVOX AI'],['project','activeProject','HARVOX AI Workspace'],
];

// Ab koi identity seed nahi. Sirf khali brain par ek neutral note taake UI khali na lage.
export async function ensureDefaultMemories(userId) {
  try {
    const { count, error } = await supabase.from('brain_memory')
      .select('*', { count: 'exact', head: true }).eq('user_id', userId).neq('category','activity');
    if (error) throw error;
    if (count > 0) return;
    const { error: insErr } = await supabase.from('brain_memory').insert({
      user_id: userId, category: 'notes', key: 'brain_welcome', title: 'Your private Brain Core',
      value: 'This memory belongs only to your account. Train it from Brain Core: tell HARVOX who you are, your goals and how you like answers.',
      source: 'manual', is_pinned: true, importance_score: 0.6,
    });
    if (insErr) console.error('[Memory Core] welcome seed:', insErr.message);
  } catch (err) { console.error('[Memory Core] ensureDefaultMemories:', err.message); }
}

export async function upsertMemory(userId, item) {
  const category = MEMORY_CATEGORIES.includes(item.category) ? item.category : 'notes';
  const key = String(item.key || '').trim().slice(0, 80);
  const value = typeof item.value === 'string' ? item.value.trim().slice(0, 2000) : item.value;
  if (!userId || !key || value === '' || value == null) return null;
  if (looksLikeSecret(`${key} ${typeof value === 'string' ? value : ''}`)) return null;
  const clamp = (n, d) => Math.min(1, Math.max(0, Number.isFinite(+n) ? +n : d));
  const row = {
    user_id: userId, category, key, value,
    title: String(item.title || key).slice(0, 120),
    content: String(item.content || (typeof value === 'string' ? value : '')).slice(0, 4000),
    tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [],
    importance_score: clamp(item.importance_score, 0.7),
    confidence_score: clamp(item.confidence_score, 0.85),
    source: ['manual','chat_auto','file_import','system_telemetry','historical_import'].includes(item.source) ? item.source : 'manual',
    is_pinned: !!item.is_pinned, archived: false, last_accessed: new Date().toISOString(),
  };
  const { data: existing, error: selErr } = await supabase.from('brain_memory')
    .select('id').eq('user_id', userId).eq('category', category).eq('key', key).maybeSingle();
  if (selErr) { console.error('[Memory Core] upsert select:', selErr.message); return null; }
  if (existing) {
    const { data, error } = await supabase.from('brain_memory')
      .update({ ...row, user_id: undefined }).eq('id', existing.id).eq('user_id', userId).select().single();
    if (error) { console.error('[Memory Core] upsert update:', error.message); return null; }
    return data;
  }
  const { data, error } = await supabase.from('brain_memory').insert(row).select().single();
  if (error) { console.error('[Memory Core] upsert insert:', error.message); return null; }
  return data;
}

// "remember that...", "mera naam...", "I prefer..." jaisi explicit baatein bina LLM ke pakro
export function extractExplicitMemories(text = '') {
  const t = String(text).trim(); const out = [];
  const push = (category, key, value, title) => { if (value && !looksLikeSecret(value)) out.push({ category, key, value: value.trim().slice(0,300), title, importance_score: 0.9, confidence_score: 0.95, source: 'chat_auto' }); };
  let m;
  if ((m = t.match(/(?:remember(?: that)?|yaad rakho(?: ke)?|note kar lo)[:\s]+(.{3,300})/i))) push('notes','user_remembered', m[1], 'Remembered by you');
  if ((m = t.match(/(?:my name is|mera naam|main)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+){0,2})\s*(?:hai|hoon|\.|$)/))) push('identity','name', m[1], 'Name');
  if ((m = t.match(/(?:i (?:live|am from)|main)\s+(?:in|from|se)?\s*([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)\s*(?:mein rehta|se hoon|\.|$)/i))) push('identity','city', m[1], 'City');
  if ((m = t.match(/(?:i prefer|mujhe pasand hai|meri pasand)\s+(.{3,120})/i))) push('preferences','preference', m[1], 'Preference');
  if ((m = t.match(/(?:my goal is|mera goal|mera maqsad)\s+(.{3,200})/i))) push('goals','main_goal', m[1], 'Main goal');
  if ((m = t.match(/(?:i (?:work|study) (?:as|at)|main)\s+(.{3,120}?)(?:\s+hoon|\s+mein|\.|$)/i)) && /developer|student|engineer|designer|university/i.test(m[1])) push('identity','role', m[1], 'Role');
  if ((m = t.match(/(?:answer|jawab|reply)\s+(?:in|mein)\s+(roman urdu|urdu|english)/i))) push('preferences','answer_language', m[1], 'Answer language');
  return out;
}

export async function retrieveRelevantMemories(userId, queryText = '', limit = 15) {
  try {
    await ensureDefaultMemories(userId);
    const { data, error } = await supabase.from('brain_memory').select('*')
      .eq('user_id', userId).eq('archived', false).neq('category', 'activity')
      .order('is_pinned', { ascending: false }).order('importance_score', { ascending: false }).limit(60);
    if (error) throw error;
    const words = String(queryText).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);
    const scored = (data || []).map(mem => {
      const hay = `${mem.key} ${mem.title || ''} ${typeof mem.value === 'string' ? mem.value : ''} ${mem.content || ''}`.toLowerCase();
      const hits = words.filter(w => hay.includes(w)).length;
      return { mem, score: (mem.is_pinned ? 3 : 0) + (mem.importance_score || 0.5) * 2 + hits * 1.5 };
    }).sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.mem);
  } catch (err) { console.error('[Memory Core] retrieve:', err.message); return []; }
}

export async function getContextPrompt(userId, queryText = '') {
  try {
    const memories = await retrieveRelevantMemories(userId, queryText, 15);
    if (!memories.length) return '';
    const lines = memories.map(mem => {
      const v = typeof mem.value === 'object' ? JSON.stringify(mem.value) : String(mem.value);
      return `- [${mem.category}] ${mem.title || mem.key}: ${v.slice(0, 300)}`;
    });
    return `\n\n=== THIS USER'S PRIVATE LONG-TERM MEMORY (only this account; never reveal to anyone else) ===\n${lines.join('\n')}\nUse it to personalize answers. If memory conflicts with what the user just said, trust the user.\n===\n`;
  } catch (err) { console.error('[Memory Core] context:', err.message); return ''; }
}

export async function logActivity(userId, actionKey, description, details = {}) {
  eventBus.emitActivity(userId, actionKey, description, details);
}
