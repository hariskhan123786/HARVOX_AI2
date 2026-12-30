import { useState, useEffect, useRef, useCallback } from 'react';
import { aiAPI, settingsAPI, automationAPI, devicesAPI, imageAPI, webSearchAPI } from '../../services/api';
import VoiceOrb from '../../components/voice/VoiceOrb';
import ChatMessage from '../../components/chat/ChatMessage';
import { useAuthStore } from '../../store/authStore';
import PremiumLockOverlay from '../../components/ui/PremiumLockOverlay';
import {
  CheckCircle2, XCircle, Loader2, Zap, Mic, Brain, Activity,
  Clock, MessageSquare, Settings, ChevronDown, Shield, Volume2,
  BookOpen, FolderOpen, ListChecks, Cpu, RefreshCw, MicOff,
  Trash2, Sparkles, Radio, Paperclip, ImagePlus, X, Download, Globe, Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { VoiceProviderManager, getVoiceConfigStore } from '../../services/voice/index.js';

// ── Constants ──────────────────────────────────────────────────────────────────
const AGENT_BADGES = {
  ceo:      { label: 'CEO AGENT',        color: '#fbbf24' },
  ui:       { label: 'UI AGENT',         color: '#A78BFA' },
  dev:      { label: 'DEVELOPER AGENT',  color: '#22D3EE' },
  research: { label: 'RESEARCH AGENT',   color: '#34d399' },
  deploy:   { label: 'DEPLOYMENT AGENT', color: '#f87171' },
};

const AI_MODELS = [
  { provider: 'groq',       model: 'openai/gpt-oss-120b', label: 'Groq',       color: '#f97316', aliases: ['groq', 'llama', 'lama'] },
  { provider: 'gemini',     model: 'gemini-2.0-flash',         label: 'Gemini',     color: '#a78bfa', aliases: ['gemini', 'gemeni', 'gemny', 'jemini'] },
  { provider: 'openrouter', model: 'openrouter/free',          label: 'OpenRouter', color: '#2563eb', aliases: ['openrouter', 'router', 'free'] },
  { provider: 'openai',     model: 'gpt-4o',                   label: 'OpenAI',     color: '#10b981', aliases: ['openai', 'chatgpt', 'gpt'] },
];

// ── ElevenLabs Categorized Voice Catalog ─────────────────────────────────────
const ELEVENLABS_VOICES = [
  // Female Hindi Voices (Default)
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Hindi Female Premium (Priya)', category: 'Female Hindi (Default)', gender: 'F', style: 'Multilingual' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Hindi Female 1 (Rachel)',       category: 'Female Hindi',           gender: 'F', style: 'Multilingual' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Hindi Female 2 (Sarah)',        category: 'Female Hindi',           gender: 'F', style: 'Multilingual' },
  { id: 'XB0fDUnUDz4sSJJ5qy5z', name: 'Hindi Female 3 (Charlotte)',    category: 'Female Hindi',           gender: 'F', style: 'Multilingual' },

  // Male Hindi Voices
  { id: 'pNInz6obpgfrhhF2E4DY', name: 'Hindi Male 1 (Adam)',           category: 'Male Hindi',             gender: 'M', style: 'Multilingual' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Hindi Male 2 (Antoni)',         category: 'Male Hindi',             gender: 'M', style: 'Multilingual' },
  { id: 'onwF48T1CtxCmqQRPOHJ', name: 'Hindi Male 3 (Daniel)',         category: 'Male Hindi',             gender: 'M', style: 'Multilingual' },

  // Urdu Voices
  { id: 'ohvvU75FpBEB8fdaLOMh', name: 'Female Urdu Voice 1',          category: 'Urdu Voices',            gender: 'F', style: 'Urdu / Multilingual' },
  { id: 'VG7gYikNQ71LJ52W9fAD', name: 'Female Urdu Voice 2 (Priya)',   category: 'Urdu Voices',            gender: 'F', style: 'Urdu / Multilingual' },
  { id: 'CYZATuZ1tjgW8es1QfPG', name: 'Male Urdu Voice',              category: 'Urdu Voices',            gender: 'M', style: 'Urdu / Multilingual' },

  // English Voices
  { id: 'Lcfc5ZowlhAlwG5vBb22', name: 'English Female (Emily)',       category: 'English Voices',         gender: 'F', style: 'Calm' },
  { id: 'IKne3meq5aKbA1x0m7Ed', name: 'English Male (Charlie)',        category: 'English Voices',         gender: 'M', style: 'Conversational' },
];


// ── HARVOX voice menu (Haris-approved 2026-12-30) ─────────────────────────
// Basic/default = Emma (first approved sample), used most of the time.
// Second recommended = Kokoro Beta (third approved sample). The user can
// change to any English/Urdu voice below; the choice is saved in settings.
const HARVOX_VOICES = [
  { id: 'harvox:emma', name: 'Emma — Recommended (Default)', group: 'Recommended' },
  { id: 'harvox:kokoro-beta', name: 'Kokoro Beta — Recommended Urdu', group: 'Recommended' },
  { id: 'harvox:kokoro-alpha', name: 'Kokoro Alpha — Urdu', group: 'Urdu Voices' },
  { id: 'harvox:neerja', name: 'Neerja — Roman Urdu', group: 'Urdu Voices' },
  { id: 'harvox:swara', name: 'Swara — Hindi / Urdu', group: 'Urdu Voices' },
  { id: 'harvox:gul', name: 'Gul — Urdu', group: 'Urdu Voices' },
  { id: 'harvox:uzma', name: 'Uzma — Urdu (Pakistan)', group: 'Urdu Voices' },
  { id: 'harvox:gemini-aoede', name: 'Aoede — Natural Urdu (Gemini)', group: 'Urdu Voices' },
  { id: 'harvox:gemini-kore', name: 'Kore — Natural Urdu (Gemini)', group: 'Urdu Voices' },
  { id: 'harvox:asad', name: 'Asad — Urdu Male', group: 'Urdu Voices' },
  { id: 'harvox:prabhat', name: 'Prabhat — Roman Urdu Male', group: 'Urdu Voices' },
  { id: 'harvox:madhur', name: 'Madhur — Hindi Male', group: 'Urdu Voices' },
  { id: 'harvox:ava', name: 'Ava — English', group: 'English Voices' },
  { id: 'harvox:aria', name: 'Aria — English', group: 'English Voices' },
  { id: 'harvox:jenny', name: 'Jenny — English', group: 'English Voices' },
  { id: 'harvox:andrew', name: 'Andrew — English Male', group: 'English Voices' },
  { id: 'harvox:christopher', name: 'Christopher — English Male', group: 'English Voices' },
];
const OLD_DEFAULT_VOICE_IDS = new Set(['cgSgspJ2msm6clMCkdW9', 'female', '', null, undefined]);

// Kokoro Beta/Alpha are Hindi female voices: they read Devanagari best, so
// Urdu-script and Roman-Urdu text is transliterated before synthesis.
const URDU_TO_DEVANAGARI = { 'ا':'अ','آ':'आ','ب':'ब','پ':'प','ت':'त','ٹ':'ट','ث':'स','ج':'ज','چ':'च','ح':'ह','خ':'ख़','د':'द','ڈ':'ड','ذ':'ज़','ر':'र','ڑ':'ड़','ز':'ज़','ژ':'झ','س':'स','ش':'श','ص':'स','ض':'ज़','ط':'त','ظ':'ज़','ع':'अ','غ':'ग़','ف':'फ़','ق':'क़','ک':'क','گ':'ग','ل':'ल','م':'म','ن':'न','ں':'ं','و':'व','ہ':'ह','ھ':'ह','ے':'े','ی':'ी','ئ':'ई','ء':'','ؤ':'ओ','َ':'','ِ':'ि','ُ':'ु','ّ':'','ْ':'्','ٰ':'ा','۔':'.','،':',','؟':'?' };
const ROMAN_URDU_WORDS = { assalamualaikum:'अस्सलामुअलैकुम', walaikum:'वालैकुम', bhai:'भाई', main:'मैं', mein:'में', hoon:'हूँ', hai:'है', hain:'हैं', aap:'आप', tum:'तुम', kya:'क्या', kaise:'कैसे', kaisa:'कैसा', theek:'ठीक', acha:'अच्छा', accha:'अच्छा', nahi:'नहीं', karo:'करो', kar:'कर', mera:'मेरा', meri:'मेरी', chahiye:'चाहिए', batao:'बताओ', sunao:'सुनाओ', kholo:'खोलो', chalao:'चलाओ', yeh:'यह', ye:'ये', woh:'वह', wo:'वो', aur:'और', bhi:'भी', raha:'रहा', rahi:'रही', gaya:'गया', kuch:'कुछ', sab:'सब', abhi:'अभी', phir:'फिर', kyun:'क्यों', matlab:'मतलब', samajh:'समझ', shukriya:'शुक्रिया', harvox:'हारवॉक्स', haris:'हारिस', awaaz:'आवाज़', awaz:'आवाज़', urdu:'उर्दू', english:'इंग्लिश', aaj:'आज', kal:'कल', kaam:'काम', baat:'बात', suno:'सुनो', dekho:'देखो', bolo:'बोलो', jawab:'जवाब', sawal:'सवाल', madad:'मदद', dost:'दोस्त', ghar:'घर', waqt:'वक़्त', time:'टाइम', video:'वीडियो', coding:'कोडिंग', website:'वेबसाइट', phone:'फ़ोन', laptop:'लैपटॉप' };
function toDevanagariForKokoro(text) {
  if (/[\u0900-\u097F]/.test(text)) return text;
  if (/[\u0600-\u06FF]/.test(text)) return [...text].map((c) => URDU_TO_DEVANAGARI[c] ?? c).join('');
  const cons = { kh:'ख', gh:'घ', chh:'छ', ch:'च', jh:'झ', th:'थ', dh:'ध', ph:'फ', bh:'भ', sh:'श', zh:'झ', b:'ब', c:'क', d:'द', f:'फ़', g:'ग', h:'ह', j:'ज', k:'क', l:'ल', m:'म', n:'न', p:'प', q:'क़', r:'र', s:'स', t:'त', v:'व', w:'व', x:'क्स', y:'य', z:'ज़' };
  const vow = { aa:'ा', ee:'ी', ii:'ी', oo:'ू', uu:'ू', ai:'ै', au:'ौ', a:'', e:'े', i:'ि', o:'ो', u:'ु' };
  const vowStart = { aa:'आ', ee:'ई', ii:'ई', oo:'ऊ', uu:'ऊ', ai:'ऐ', au:'औ', a:'अ', e:'ए', i:'इ', o:'ओ', u:'उ' };
  return text.split(/(\s+)/).map((word) => {
    const lower = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!lower) return word;
    if (ROMAN_URDU_WORDS[lower]) return ROMAN_URDU_WORDS[lower];
    let out = ''; let i = 0; let prevCons = false;
    while (i < lower.length) {
      const three = lower.slice(i, i + 3); const two = lower.slice(i, i + 2); const one = lower[i];
      if (cons[three]) { out += (prevCons ? '्' : '') + cons[three]; i += 3; prevCons = true; continue; }
      if (vow[two] !== undefined && two.length === 2 && /aa|ee|ii|oo|uu|ai|au/.test(two)) { out += prevCons ? vow[two] : vowStart[two]; i += 2; prevCons = false; continue; }
      if (cons[two]) { out += (prevCons ? '्' : '') + cons[two]; i += 2; prevCons = true; continue; }
      if (vow[one] !== undefined) { out += prevCons ? vow[one] : vowStart[one]; i += 1; prevCons = false; continue; }
      if (cons[one]) { out += (prevCons ? '्' : '') + cons[one]; i += 1; prevCons = true; continue; }
      i += 1;
    }
    return out || word;
  }).join('');
}
let kokoroPromise = null;
async function speakWithKokoro(text, voiceId, speed) {
  kokoroPromise ??= import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js')
    .then(({ KokoroTTS }) => KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm' }));
  const tts = await kokoroPromise;
  const audio = await tts.generate(toDevanagariForKokoro(text).slice(0, 500), {
    voice: voiceId === 'harvox:kokoro-alpha' ? 'hf_alpha' : 'hf_beta',
    speed: speed || 1,
  });
  const url = URL.createObjectURL(audio.toBlob());
  try {
    await new Promise((resolve, reject) => {
      const el = new Audio(url);
      el.onended = resolve; el.onerror = reject;
      el.play().catch(reject);
    });
  } finally { URL.revokeObjectURL(url); }
}

const DEFAULT_VOICE_ID = 'harvox:emma'; // Emma — basic/default voice

// ElevenLabs voice IDs as a Set for O(1) lookup
const ELEVENLABS_IDS = new Set(ELEVENLABS_VOICES.map((v) => v.id));

const MAX_HISTORY = 20;

const COMMAND_GROUPS = [
  { title: 'Device control (paired laptop / phone)', items: ['Open WhatsApp', 'YouTube kholo', 'Laptop par Chrome kholo', 'Phone par Instagram chalao', 'Laptop par search karo ...', 'Screenshot bhejo'] },
  { title: 'Play and message (multi-step)', items: ['YouTube par Vida Loca chalao', 'Play Vida Loca on YouTube', 'Gaana chalao Vida Loca', 'WhatsApp par Ahmed ko message bhejo: hello', 'Send hello to Ahmed on WhatsApp', 'YouTube par coding tutorial search karo'] },
  { title: 'Window and clipboard', items: ['Window band karo', 'Minimize window', 'Maximize window', 'Window switch karo (Alt+Tab)', 'Copy karo', 'Paste karo', 'Select all karo', 'Copy karo ye text: Assalamualaikum'] },
  { title: 'Click, drag and reminders', items: ['Folder par double click karo', 'Right click on desktop', 'File ko folder par drag karo', '5 minute baad yaad dilao pani pina', 'Timer lagao 10 minute', 'Remind me in 15 minutes to call Ahmed'] },
  { title: 'Image generation', items: ['Generate an image of a futuristic city', 'Ek tasveer banao paharon ki', 'Draw a logo for my shop'] },
  { title: 'Attached file', items: ['Attach a PDF, Word, text or image file below', 'Is file ka summary batao', 'What does this document say about ...?'] },
  { title: 'Web search', items: ['Search the web for latest AI news', 'Internet par search karo ...'] },
  { title: 'Model and voice', items: ['Switch to Gemini', 'Use Groq model', 'Stop speaking', 'Repeat that'] },
  { title: 'General help', items: ['What can you do?', 'Commands batao', 'What time is it?', 'Aaj ki date kya hai?'] },
];

// ── Device command planner (v31) ─────────────────────────────────────────────
// Turns one voice/chat command (Roman Urdu or English) into ordered device
// steps. Every step carries expect_text: what the companion should verify on
// screen after running it (empty string = nothing to verify, e.g. wait).
// Pure function, no I/O — identical copy lives in server.js and
// VoiceAssistant.jsx so client preview and server planning never diverge.
const HARVOX_APPS = {
  whatsapp: 'WhatsApp', youtube: 'YouTube', instagram: 'Instagram',
  tiktok: 'TikTok', facebook: 'Facebook', chrome: 'Chrome', gmail: 'Gmail',
  telegram: 'Telegram', spotify: 'Spotify', settings: 'Settings',
  camera: 'Camera', gallery: 'Gallery', maps: 'Maps', notepad: 'Notepad',
  calculator: 'Calculator', files: 'Files', zoom: 'Zoom', teams: 'Teams',
};
const HARVOX_APP_RE = Object.keys(HARVOX_APPS).join('|');
const HARVOX_NUM_WORDS = { ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, four: 4, panch: 5, paanch: 5, five: 5, das: 10, ten: 10, pandrah: 15, fifteen: 15, bees: 20, twenty: 20, tees: 30, thirty: 30 };

function planDeviceCommand(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;
  const lower = text.toLowerCase();
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').replace(/^["'“”]+|["'“”]+$/g, '').trim();
  const step = (type, extra = {}) => ({ type, expect_text: '', ...extra });
  const openApp = (app) => step('open_app', { text: app, label: `Open ${HARVOX_APPS[app] || app}`, expect_text: HARVOX_APPS[app] || app });
  const wait = (ms) => step('wait', { ms, label: 'Wait for the app to load' });

  // 1) Reminder / timer: "5 minute baad yaad dilao X", "timer lagao 10 minute",
  //    "remind me in 5 minutes to X", "set a timer for 10 minutes".
  const dur = lower.match(/(\d+|ek|one|do|two|teen|three|char|four|panch|paanch|five|das|ten|pandrah|fifteen|bees|twenty|tees|thirty)\s*(second|sec|minute|min|ghanta|ghante|hour|hr)s?\b/);
  if (dur && /\b(yaad dilao|yaad dila|remind|reminder|timer|alarm)\b/.test(lower)) {
    const n = /^\d+$/.test(dur[1]) ? Number(dur[1]) : (HARVOX_NUM_WORDS[dur[1]] || 1);
    const unitMs = /second|sec/.test(dur[2]) ? 1000 : /ghanta|ghante|hour|hr/.test(dur[2]) ? 3600000 : 60000;
    const delayMs = Math.min(n * unitMs, 24 * 3600000);
    let label = clean(text
      .replace(/\b(\d+|ek|one|do|two|teen|three|char|four|panch|paanch|five|das|ten|pandrah|fifteen|bees|twenty|tees|thirty)\s*(seconds?|secs?|minutes?|mins?|ghanta|ghante|hours?|hrs?)\b/gi, '')
      .replace(/\b(yaad dilao|yaad dila do|yaad dila|remind me|reminder|timer lagao|timer|alarm lagao|alarm|set a|set|baad|in|for|to|ke liye|karo|please)\b/gi, ''));
    if (!label) label = 'Timer finished';
    return { kind: 'reminder', delayMs, minutes: Math.round(delayMs / 60000), text: label,
      steps: [step('reminder', { text: label, delay_ms: delayMs, label: `Reminder: ${label}`, expect_text: label })] };
  }

  // 2) Screenshot: "screenshot bhejo/lo", "take a screenshot".
  if (/\b(screenshot|screen shot)\b/.test(lower)) {
    return { kind: 'screenshot', steps: [step('screenshot', { label: 'Take a screenshot', expect_text: 'screenshot' })] };
  }

  // 3) Window control.
  if (/\b(alt\s*\+?\s*tab|window switch|switch window|dusri window|doosri window|window badlo)\b/.test(lower)) {
    return { kind: 'window', steps: [step('window_switch', { label: 'Switch window (Alt+Tab)' })] };
  }
  const winApp = lower.match(new RegExp(`\\b(${HARVOX_APP_RE})\\b`));
  if (/\b(minimi[sz]e|chhoti karo|choti karo)\b/.test(lower) && /\b(window|screen)\b|\bminimi[sz]e\b/.test(lower)) {
    return { kind: 'window', steps: [step('window_minimize', { text: winApp ? winApp[1] : '', label: 'Minimize window' })] };
  }
  if (/\b(maximi[sz]e|full screen karo|bari karo|badi karo)\b/.test(lower)) {
    return { kind: 'window', steps: [step('window_maximize', { text: winApp ? winApp[1] : '', label: 'Maximize window' })] };
  }
  if (/\b(window|app)\s+(band|close)\b|\b(close|band karo|band kar do)\s+(the\s+)?(window|app)\b/.test(lower)
      || (winApp && new RegExp(`\\b${winApp[1]}\\s+(band karo|band kar do|close karo|close)\\b`).test(lower))) {
    return { kind: 'window', steps: [step('window_close', { text: winApp ? winApp[1] : '', label: 'Close window' })] };
  }

  // 4) Clipboard set: "copy karo ye text: X", "copy this text X".
  const clipSet = text.match(/(?:copy karo ye text|copy this text|clipboard (?:mein|me|par)|copy karo|copy)\s*[:\-]?\s*(.+)$/i);
  if (clipSet && /[:\-]/.test(text.slice(0, text.length - clipSet[1].length)) && clean(clipSet[1])) {
    const value = clean(clipSet[1]);
    return { kind: 'clipboard', steps: [step('clipboard_set', { text: value, label: 'Copy text to clipboard', expect_text: value.slice(0, 60) })] };
  }
  if (/\b(select all|sab select|poora select|pura select|ctrl\s*\+?\s*a)\b/.test(lower)) {
    return { kind: 'clipboard', steps: [step('select_all', { label: 'Select all (Ctrl+A)' })] };
  }
  if (/\b(paste karo|paste kar do|paste|chipkao|ctrl\s*\+?\s*v)\b/.test(lower)) {
    return { kind: 'clipboard', steps: [step('clipboard_paste', { label: 'Paste (Ctrl+V)' })] };
  }
  if (/\b(copy karo|copy kar do|copy|ctrl\s*\+?\s*c)\b/.test(lower)) {
    return { kind: 'clipboard', steps: [step('clipboard_copy', { label: 'Copy selection (Ctrl+C)' })] };
  }

  // 5) Drag: "X ko Y par drag karo", "drag X to Y".
  const dragUr = text.match(/^(.+?)\s+ko\s+(.+?)\s+(?:par|pe|tak)\s+drag\s*(?:karo|kar do)?$/i);
  const dragEn = text.match(/\bdrag\s+(.+?)\s+to\s+(.+)$/i);
  const drag = dragUr || dragEn;
  if (drag) {
    const from = clean(drag[1].replace(/\b(laptop|phone|mobile|par)\b/gi, ''));
    const to = clean(drag[2]);
    return { kind: 'drag', steps: [step('drag', { from_text: from, to_text: to, label: `Drag ${from} to ${to}`, expect_text: to })] };
  }

  // 6) Double / right click: "X par double click karo", "right click on X".
  const dbl = text.match(/(?:(.+?)\s+par\s+)?double\s*click\s*(?:karo|kar do)?\s*(?:on\s+)?(.*)$/i);
  if (/\bdouble\s*click\b/.test(lower)) {
    const target = clean((dbl && (dbl[1] || dbl[2])) || '');
    return { kind: 'click', steps: [step('double_click', { text: target, target, label: `Double click ${target}`.trim(), expect_text: target })] };
  }
  const rgt = text.match(/(?:(.+?)\s+par\s+)?right\s*click\s*(?:karo|kar do)?\s*(?:on\s+)?(.*)$/i);
  if (/\bright\s*click\b/.test(lower)) {
    const target = clean((rgt && (rgt[1] || rgt[2])) || '');
    return { kind: 'click', steps: [step('right_click', { text: target, target, label: `Right click ${target}`.trim(), expect_text: target })] };
  }

  // 7) WhatsApp / Telegram message: "WhatsApp par Ahmed ko message bhejo: hello",
  //    "send hello to Ahmed on WhatsApp".
  const msgUr = text.match(new RegExp(`\\b(whatsapp|telegram)\\s+par\\s+(.+?)\\s+ko\\s+(?:message\\s+)?(?:bhejo|bhej do|likho)\\s*[:\\-]?\\s*(.*)$`, 'i'));
  const msgEn = text.match(/\bsend\s+(?:a\s+message\s+)?["']?(.+?)["']?\s+to\s+(.+?)\s+on\s+(whatsapp|telegram)\b/i);
  if (msgUr || msgEn) {
    const app = (msgUr ? msgUr[1] : msgEn[3]).toLowerCase();
    const contact = clean(msgUr ? msgUr[2] : msgEn[2]);
    const body = clean(msgUr ? msgUr[3] : msgEn[1]);
    const steps = [openApp(app), wait(2500),
      step('click', { text: 'Search', target: 'Search', label: 'Tap search', expect_text: 'Search' }),
      step('type_text', { text: contact, label: `Type contact ${contact}`, expect_text: contact }),
      wait(1200),
      step('click', { text: contact, target: contact, label: `Open chat with ${contact}`, expect_text: contact })];
    if (body) steps.push(
      step('type_text', { text: body, label: 'Type the message', expect_text: body.slice(0, 60) }),
      step('press_key', { key: 'enter', label: 'Send message', expect_text: body.slice(0, 60) }));
    return { kind: 'message', app, contact, steps };
  }

  // 8) Play / search inside an app: "YouTube par Vida Loca chalao",
  //    "play Vida Loca on YouTube", "gaana chalao Vida Loca".
  const playUr = text.match(new RegExp(`\\b(${HARVOX_APP_RE})\\s+par\\s+(.+?)\\s+(?:chalao|chala do|play karo|lagao|laga do)\\s*$`, 'i'));
  const playEn = text.match(new RegExp(`\\bplay\\s+(.+?)\\s+on\\s+(${HARVOX_APP_RE})\\b`, 'i'));
  const song = text.match(/\b(?:gaana|gana|song|video)\s+(?:chalao|chala do|lagao|play karo)\s*[:\-]?\s*(.+)$/i)
    || text.match(/^(.+?)\s+(?:gaana|gana|song)\s+(?:chalao|chala do|lagao)\s*$/i);
  if (playUr || playEn || song) {
    const app = playUr ? playUr[1].toLowerCase() : playEn ? playEn[2].toLowerCase() : 'youtube';
    const query = clean(playUr ? playUr[2] : playEn ? playEn[1] : song[1]);
    if (query) return { kind: 'play', app, query, steps: [
      openApp(app), wait(2500),
      step('click', { text: 'Search', target: 'Search', label: 'Tap search', expect_text: 'Search' }),
      step('type_text', { text: query, label: `Search ${query}`, expect_text: query }),
      step('press_key', { key: 'enter', label: 'Submit search', expect_text: query }),
      wait(2000),
      step('click', { text: query, target: query, label: 'Play the first result', expect_text: 'playing' }),
    ] };
  }

  // 9) Search inside an app without play: "YouTube par X search karo".
  const searchApp = text.match(new RegExp(`\\b(${HARVOX_APP_RE})\\s+par\\s+(.+?)\\s+search\\s*(?:karo|kar do)?\\s*$`, 'i'));
  if (searchApp) {
    const app = searchApp[1].toLowerCase(); const query = clean(searchApp[2]);
    return { kind: 'search', app, query, steps: [
      openApp(app), wait(2500),
      step('click', { text: 'Search', target: 'Search', label: 'Tap search', expect_text: 'Search' }),
      step('type_text', { text: query, label: `Search ${query}`, expect_text: query }),
      step('press_key', { key: 'enter', label: 'Submit search', expect_text: query }),
    ] };
  }

  // 10) Web search: "laptop par search karo X", "search X on my laptop".
  const webSearch = text.match(/\bsearch\s*(?:karo|kar do)?\s*[:\-]?\s+(.+)$/i);
  if (webSearch && /\b(laptop|computer|pc|phone|mobile|google|web|internet)\b/.test(lower)) {
    const query = clean(webSearch[1].replace(/\b(on my|on the|laptop|computer|pc|phone|mobile)\b/gi, ''));
    if (query) return { kind: 'search', query, steps: [
      step('search_web', { query, text: query, label: `Search the web for ${query}`, expect_text: query })] };
  }

  // 11) Type text: "type karo hello", "likho hello".
  const typeM = text.match(/\b(?:type karo|type kar do|type|likho|likh do)\s*[:\-]?\s+(.+)$/i);
  if (typeM && /\b(laptop|computer|pc|phone|mobile)\b/.test(lower) || (typeM && /^(type|likho)\b/i.test(text))) {
    const value = clean(typeM[1].replace(/\b(laptop par|phone par|mobile par)\b/gi, ''));
    if (value) return { kind: 'type', steps: [step('type_text', { text: value, label: 'Type text', expect_text: value.slice(0, 60) })] };
  }

  // 12) Click: "X par click karo", "click on X".
  const clickUr = text.match(/^(.+?)\s+par\s+click\s*(?:karo|kar do)?$/i);
  const clickEn = text.match(/\bclick\s+(?:on\s+)?(.+)$/i);
  if (clickUr || clickEn) {
    const target = clean((clickUr ? clickUr[1] : clickEn[1]).replace(/\b(laptop|phone|mobile)\b/gi, ''));
    if (target) return { kind: 'click', steps: [step('click', { text: target, target, label: `Click ${target}`, expect_text: target })] };
  }

  // 13) Open app: "Open WhatsApp", "YouTube kholo", "laptop par Chrome kholo".
  const openM = lower.match(new RegExp(`\\b(?:(?:open|kholo|chalao|launch|start)\\s+(${HARVOX_APP_RE})|(${HARVOX_APP_RE})\\s+(?:kholo|chalao|open karo|open))\\b`));
  if (openM) {
    const app = openM[1] || openM[2];
    return { kind: 'open_app', app, steps: [openApp(app), wait(1500)] };
  }

  return null;
}

function detectModelSwitch(text) {
  const lower = text.toLowerCase().trim();
  const switchPatterns = [
    /switch(?:ing)?\s+to\s+(\w+)/i,
    /use\s+(\w+)(?:\s+model)?/i,
    /change\s+(?:model\s+)?to\s+(\w+)/i,
    /activate\s+(\w+)/i,
    /enable\s+(\w+)/i,
    /set\s+model\s+(?:to\s+)?(\w+)/i,
  ];
  for (const pattern of switchPatterns) {
    const m = lower.match(pattern);
    if (m) {
      const word = (m[1]||m[2]).toLowerCase();
      for (let i = 0; i < AI_MODELS.length; i++) {
        if (AI_MODELS[i].aliases.some(alias => word.includes(alias) || alias.includes(word))) return i;
      }
    }
  }
  return null;
}

// ── Toggle Component ───────────────────────────────────────────────────────────
function Toggle({ value, onChange, color = 'bg-neon-blue' }) {
  const glowStyle = value
    ? { boxShadow: color === 'bg-neon-blue' ? '0 0 10px rgba(34, 211, 238, 0.4)' : '0 0 10px rgba(167, 139, 250, 0.4)' }
    : {};
  return (
    <button
      onClick={() => onChange(!value)}
      style={glowStyle}
      className={`relative w-8 h-4 rounded-full transition-all duration-300 flex items-center px-0.5 shrink-0 ${value ? color : 'bg-[#111118] border border-white/10'}`}
    >
      <motion.div layout className="w-2.5 h-2.5 bg-white rounded-full shadow" />
    </button>
  );
}

// ── HUD Card wrapper ───────────────────────────────────────────────────────────
const HudCard = ({ children, className = '', glow = '#7C3AED' }) => (
  <div
    className={`relative rounded-2xl border border-white/8 bg-[#05070D]/90 backdrop-blur-xl overflow-hidden ${className}`}
    style={{ boxShadow: `0 0 30px ${glow}18` }}
  >
    <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(to right, transparent, ${glow}60, transparent)` }} />
    <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-white/10 rounded-tl-2xl" />
    <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-white/10 rounded-tr-2xl" />
    {children}
  </div>
);

// ── Audio Level Meter ──────────────────────────────────────────────────────────
function AudioLevelMeter({ level = 0, active }) {
  const bars = 16;
  return (
    <div className="flex items-end justify-center gap-0.5 h-8">
      {Array.from({ length: bars }).map((_, i) => {
        const threshold = (i / bars) * 100;
        const lit = active && level > threshold;
        const color = lit
          ? i < bars * 0.5 ? '#34d399' : i < bars * 0.75 ? '#fbbf24' : '#f87171'
          : 'rgba(255,255,255,0.06)';
        return (
          <div
            key={i}
            className="w-1 rounded-full transition-all duration-75"
            style={{
              height: lit ? `${Math.max(20, 20 + (level / 100) * 80)}%` : '20%',
              background: color,
              boxShadow: lit ? `0 0 4px ${color}` : 'none',
            }}
          />
        );
      })}
    </div>
  );
}


// ── Conversation History Item ──────────────────────────────────────────────────
function HistoryItem({ item, onReplay }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className="border border-white/5 rounded-xl bg-white/2 overflow-hidden"
    >
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-white/3 transition-colors"
      >
        <div
          className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
          style={{
            background: item.isError ? '#f8717120' : '#22D3EE15',
            border: `1px solid ${item.isError ? '#f8717130' : '#22D3EE20'}`,
          }}
        >
          {item.isError
            ? <XCircle size={10} className="text-rose-400" />
            : <MessageSquare size={10} className="text-cyan-400" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-mono text-gray-400 truncate">{item.query}</p>
          <p className="text-[11px] font-mono text-gray-700 mt-0.5">{item.time} · {item.model}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onReplay(item.query); }}
            className="text-[11px] font-mono text-cyan-600 hover:text-cyan-400 transition-colors px-1.5 py-0.5 rounded border border-cyan-900/40 hover:border-cyan-600/40"
          >
            Replay
          </button>
          <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={10} className="text-gray-600" />
          </motion.div>
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 border-t border-white/5">
              <p className="text-[9px] font-mono text-gray-300 leading-relaxed whitespace-pre-wrap">
                {item.response}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Voice Task Runner ──────────────────────────────────────────────────────────
function VoiceTaskRunner({ plan, onDone, speakRef }) {
  const [steps, setSteps] = useState(plan.steps.map(s => ({ ...s, status: 'pending' })));
  const [logs, setLogs] = useState([]);
  const hasRun = useRef(false);

  const addLog = (text, type = 'info') =>
    setLogs(prev => [...prev, { text, type, time: new Date().toLocaleTimeString() }]);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;
    runAll();
  }, []);

  const runAll = async () => {
    speakRef.current?.(`Starting execution of: ${plan.title}`);
    addLog(`Executing plan: ${plan.title}`, 'success');
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: 'running' } : s));
      addLog(`Step ${i + 1}: ${step.description}...`, 'info');
      try {
        const normalizedStep = { ...step };
        if (!Array.isArray(normalizedStep.args))
          normalizedStep.args = normalizedStep.target ? [String(normalizedStep.target)] : [];
        const { data } = await automationAPI.executeStep(normalizedStep);
        setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: 'completed' } : s));
        addLog(`✓ ${data.message || 'Done.'}`, 'success');
      } catch (err) {
        const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed';
        setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: 'failed' } : s));
        addLog(`✗ ${msg}`, 'error');
        speakRef.current?.(`Sorry, step ${i + 1} failed. ${msg}`);
        onDone?.();
        return;
      }
    }
    speakRef.current?.(`System update complete. ${plan.title} completed successfully.`);
    addLog('All steps completed.', 'success');
    onDone?.();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <HudCard glow="#fbbf24" className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap size={11} className="text-yellow-400 animate-pulse" />
          <span className="text-[9px] font-orbitron font-black tracking-[0.2em] text-yellow-400 uppercase">
            Automation Pipeline Running
          </span>
        </div>
        <p className="text-xs font-orbitron font-bold text-white mb-3">{plan.title}</p>
        <div className="space-y-1.5 mb-3">
          {steps.map((step, i) => {
            const badge = step.agent && AGENT_BADGES[step.agent.toLowerCase()];
            return (
              <div key={step.id || i} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/3 border border-white/5">
                <span className="text-[9px] font-mono text-gray-600 w-5 shrink-0">0{i + 1}</span>
                <div className="flex-1 flex items-center gap-2 flex-wrap min-w-0">
                  <p className="text-[10px] text-gray-300 leading-none truncate">{step.description}</p>
                  {badge && (
                    <span
                      className="text-[6px] font-orbitron font-black px-1.5 py-0.5 rounded border shrink-0"
                      style={{ color: badge.color, borderColor: `${badge.color}40`, background: `${badge.color}10` }}
                    >
                      {badge.label}
                    </span>
                  )}
                </div>
                {step.status === 'pending'   && <span className="text-[11px] text-gray-600 font-mono shrink-0">QUEUED</span>}
                {step.status === 'running'   && <Loader2 size={11} className="text-neon-blue animate-spin shrink-0" />}
                {step.status === 'completed' && <CheckCircle2 size={11} className="text-emerald-400 shrink-0" />}
                {step.status === 'failed'    && <XCircle size={11} className="text-rose-400 shrink-0" />}
              </div>
            );
          })}
        </div>
        {logs.length > 0 && (
          <div className="bg-black/60 border border-white/5 rounded-xl p-2.5 max-h-24 overflow-y-auto font-mono text-[9px] space-y-0.5" style={{ scrollbarWidth: 'thin' }}>
            {logs.map((log, i) => (
              <div key={i} className={log.type === 'success' ? 'text-emerald-400' : log.type === 'error' ? 'text-rose-400' : 'text-gray-400'}>
                <span className="text-gray-700 mr-1">[{log.time}]</span>{log.text}
              </div>
            ))}
          </div>
        )}
      </HudCard>
    </motion.div>
  );
}

// ── Brain Core Stats Panel ─────────────────────────────────────────────────────
function BrainCorePanel({ activeModel, sessionStats, listening, thinking, speaking }) {
  const uptime = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - uptime.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const coreState =
    thinking  ? { label: 'PROCESSING', color: '#facc15' } :
    listening ? { label: 'LISTENING',  color: '#22d3ee' } :
    speaking  ? { label: 'SPEAKING',   color: '#a78bfa' } :
                { label: 'STANDBY',    color: '#22c55e' };

  return (
    <HudCard glow={activeModel.color} className="w-full">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Brain size={11} style={{ color: activeModel.color }} />
          <span className="text-[9px] font-orbitron font-black tracking-[0.2em] text-white/50 uppercase">Brain Core</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: coreState.color, boxShadow: `0 0 6px ${coreState.color}` }}
          />
          <span className="text-[11px] font-mono font-black" style={{ color: coreState.color }}>{coreState.label}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-white/5">
        {[
          { icon: MessageSquare, label: 'Queries',  value: sessionStats.queries,   color: '#60a5fa' },
          { icon: Clock,         label: 'Uptime',   value: fmt(elapsed),            color: '#34d399' },
          { icon: Activity,      label: 'Model',    value: activeModel.label,       color: activeModel.color },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="flex flex-col items-center py-3 px-1 gap-1">
            <Icon size={10} style={{ color }} className="opacity-60" />
            <span className="text-[11px] font-orbitron font-black" style={{ color }}>{value}</span>
            <span className="text-[11px] font-mono text-white/25 uppercase tracking-wider">{label}</span>
          </div>
        ))}
      </div>
      <div
        className="flex items-center gap-2 px-4 py-2 border-t border-white/5"
        style={{ background: `linear-gradient(90deg, ${activeModel.color}10, transparent)` }}
      >
        <span className="w-1 h-1 rounded-full animate-pulse" style={{ backgroundColor: activeModel.color }} />
        <span className="text-[11px] font-mono" style={{ color: `${activeModel.color}bb` }}>
          {activeModel.provider.toUpperCase()} · {activeModel.model}
        </span>
      </div>
    </HudCard>
  );
}

// ── Daily Operator HUD Panel ───────────────────────────────────────────────────
const BSCS_SUBJECTS = [
  { key: 'AI',                   label: 'Artificial Intelligence', color: '#22D3EE' },
  { key: 'Database',             label: 'Database Systems',         color: '#a78bfa' },
  { key: 'Software Engineering', label: 'Software Engineering',     color: '#34d399' },
  { key: 'Assembly Language',    label: 'Assembly Language',        color: '#fbbf24' },
];

function DailyAssistantPanel() {
  const [open,          setOpen]          = useState(false);
  const [loading,       setLoading]       = useState(false);
  const [data,          setData]          = useState(null);
  const [lastFetched,   setLastFetched]   = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, studyRes] = await Promise.all([
        automationAPI.getDashboard(),
        automationAPI.getLearning(),
      ]);
      setData({ ...dashRes.data, studyTrack: studyRes.data });
      setLastFetched(new Date());
    } catch { /* informational only */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadDashboard();
    const id = setInterval(loadDashboard, 90_000);
    return () => clearInterval(id);
  }, [open, loadDashboard]);

  const tasks       = data?.tasks       || [];
  const studyTrack  = data?.studyTrack  || [];
  const projects    = data?.projects    || [];
  const activities  = data?.activities  || [];
  const doneTasks    = tasks.filter(t => t.status === 'done' || t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status !== 'done' && t.status !== 'completed').length;
  const totalStudyHrs = studyTrack.reduce((s, t) => s + (t.hours || 0), 0);

  return (
    <div className="w-full max-w-sm">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-white/8 bg-white/3 hover:bg-white/5 transition-colors text-[10px] font-orbitron font-bold tracking-widest text-gray-500 uppercase"
      >
        <div className="flex items-center gap-2">
          <Cpu size={10} />
          Daily Operator HUD
        </div>
        <div className="flex items-center gap-2">
          {loading && <Loader2 size={9} className="animate-spin text-neon-blue" />}
          <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={12} />
          </motion.div>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <HudCard glow="#22D3EE" className="mt-2 p-4 space-y-5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { icon: ListChecks, label: 'Pending', value: pendingTasks, color: '#fbbf24' },
                  { icon: CheckCircle2, label: 'Done',  value: doneTasks,    color: '#34d399' },
                  { icon: BookOpen,    label: 'Study Hrs', value: `${totalStudyHrs}h`, color: '#22D3EE' },
                ].map(({ icon: Icon, label, value, color }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl"
                    style={{ background: `${color}08`, border: `1px solid ${color}18` }}
                  >
                    <Icon size={11} style={{ color }} />
                    <span className="font-orbitron font-black text-sm" style={{ color }}>{value}</span>
                    <span className="text-[11px] font-mono text-white/25 uppercase tracking-wider">{label}</span>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                  <ListChecks size={8} /> Active Tasks
                </p>
                {tasks.length === 0 ? (
                  <p className="text-[9px] font-mono text-white/20 text-center py-2">No tasks found. Create one via voice.</p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                    {tasks.slice(0, 8).map((task) => {
                      const isDone = task.status === 'done' || task.status === 'completed';
                      const priColor = task.priority === 'high' ? '#f87171' : task.priority === 'medium' ? '#fbbf24' : '#6b7280';
                      return (
                        <div
                          key={task._id}
                          className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
                          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}
                        >
                          {isDone
                            ? <CheckCircle2 size={10} className="text-emerald-400 shrink-0" />
                            : <div className="w-2.5 h-2.5 rounded-full border shrink-0" style={{ borderColor: priColor }} />
                          }
                          <p className={`flex-1 text-[10px] font-mono leading-none truncate ${isDone ? 'line-through text-white/25' : 'text-white/70'}`}>
                            {task.title}
                          </p>
                          {task.priority && (
                            <span className="text-[11px] font-orbitron font-black uppercase shrink-0" style={{ color: priColor }}>
                              {task.priority}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <p className="text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                  <BookOpen size={8} /> BSCS Study Track
                </p>
                <div className="space-y-2.5">
                  {BSCS_SUBJECTS.map(({ key, label, color }) => {
                    const track = studyTrack.find(t => t.subject === key);
                    const hrs   = track?.hours || 0;
                    const pct   = Math.min(100, Math.round((hrs / 50) * 100));
                    return (
                      <div key={key}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[11px] font-mono text-white/40">{label}</span>
                          <span className="text-[11px] font-orbitron font-black" style={{ color }}>{hrs}h</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full"
                            style={{ background: `linear-gradient(90deg, ${color}60, ${color})`, boxShadow: `0 0 8px ${color}40` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {projects.length > 0 && (
                <div>
                  <p className="text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                    <FolderOpen size={8} /> Active Projects
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {projects.slice(0, 5).map((proj) => (
                      <span
                        key={proj._id}
                        className="text-[11px] font-mono px-2 py-1 rounded-lg"
                        style={{ background: 'rgba(138,43,226,0.08)', border: '1px solid rgba(138,43,226,0.2)', color: '#a78bfa' }}
                      >
                        {proj.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                  <Activity size={8} /> Recent Activity
                </p>
                {activities.length === 0 ? (
                  <p className="text-[9px] font-mono text-white/20 text-center py-2">No recent activity logged.</p>
                ) : (
                  <div className="space-y-1 max-h-28 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                    {activities.slice(0, 8).map((act, i) => (
                      <div key={act._id || i} className="flex items-start gap-2">
                        <span className="w-1 h-1 mt-1.5 rounded-full bg-neon-purple/50 shrink-0" />
                        <span className="text-[11px] font-mono text-white/35 leading-relaxed">{act.content}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {lastFetched && (
                <button
                  onClick={loadDashboard}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-1.5 text-[11px] font-mono text-white/20 hover:text-white/40 transition-colors py-1"
                >
                  <RefreshCw size={8} className={loading ? 'animate-spin' : ''} />
                  Last updated {lastFetched.toLocaleTimeString()}
                </button>
              )}
            </HudCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const Particles = () => {
  const pts = useRef(Array.from({ length: 25 }).map(() => ({
    w: Math.random() * 2 + 1,
    left: Math.random() * 100,
    top: Math.random() * 100,
    delay: Math.random() * 5,
    dur: Math.random() * 6 + 4,
  }))).current;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {pts.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full animate-pulse"
          style={{
            width: `${p.w}px`, height: `${p.w}px`,
            left: `${p.left}%`, top: `${p.top}%`,
            background: ['rgba(138,43,226,0.15)', 'rgba(0,240,255,0.1)', 'rgba(255,0,200,0.08)'][i % 3],
            animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
          }}
        />
      ))}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-3xl bg-neon-purple/5" />
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export default function VoiceAssistant() {
  const { user } = useAuthStore();
  const isPro = user?.subscription === 'pro' || user?.role === 'admin';
  // NOTE: Do NOT put an early return here — all hooks must run unconditionally
  // (React Rules of Hooks). The isPro gate is applied in the JSX return below.

  // ── Mobile Detection ──────────────────────────────────────────────────────
  const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const isIOSDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const browserSupported = (() => {
    const hasSR = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
    const hasMR = 'MediaRecorder' in window;
    const hasGUM = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    // iOS Safari doesn't support SpeechRecognition, needs MediaRecorder
    if (isIOSDevice) return hasMR && hasGUM;
    // Android/Desktop needs at least one method
    return hasSR || (hasMR && hasGUM);
  })();

  // ── State ──────────────────────────────────────────────────────────────────
  const [listening,           setListening]           = useState(false);
  const [thinking,            setThinking]            = useState(false);
  const [speaking,            setSpeaking]            = useState(false);
  const [hasError,            setHasError]            = useState(false);
  const [errorMsg,            setErrorMsg]            = useState('');
  const [transcript,          setTranscript]          = useState('');
  const [response,            setResponse]            = useState('');
  const [taskPlan,            setTaskPlan]            = useState(null);
  const [executingPlan,       setExecutingPlan]       = useState(null);
  const [pendingPlanApproval, setPendingPlanApproval] = useState(false);
  const [supported,           setSupported]           = useState(browserSupported);
  const [selectedModelIdx,    setSelectedModelIdx]    = useState(0);
  const [switchToast,         setSwitchToast]         = useState(null);
  const [sessionStats,        setSessionStats]        = useState({ queries: 0 });
  const [showControls,        setShowControls]        = useState(false);
  const [audioLevel,          setAudioLevel]          = useState(0);
  const [conversationHistory, setConversationHistory] = useState([]);
  // Voice chat session: one chatId is reused for every turn so the server
  // keeps conversation context instead of starting a new chat each turn.
  // Persisted so a page reload continues the same session; clearing the
  // history (or saying "new conversation") starts a fresh one.
  const [voiceChatId, setVoiceChatId] = useState(() => {
    try { return localStorage.getItem('harvox_voice_chat_id') || null; } catch { return null; }
  });
  // Sensitive device command awaiting explicit confirmation. Nothing is
  // queued to a device while this is set.
  const [pendingDeviceConfirm, setPendingDeviceConfirm] = useState(null);
  const [showHistory,         setShowHistory]         = useState(false);
  const [retryCount,          setRetryCount]          = useState(0);
  const [attachedFile,        setAttachedFile]        = useState(null);
  const [attaching,           setAttaching]           = useState(false);
  const [genImage,            setGenImage]            = useState('');
  const [imageBusy,           setImageBusy]           = useState(false);
  const [showCommands,        setShowCommands]        = useState(false);
  const [typedCommand,        setTypedCommand]        = useState('');
  const fileInputRef = useRef(null);
  const attachedRef = useRef(null);
  attachedRef.current = attachedFile;
  const [voiceConfidence,     setVoiceConfidence]     = useState(0);
  const [ambientNoise,        setAmbientNoise]        = useState(0);
  const [voices,              setVoices]              = useState([]);
  const [selectedVoice,       setSelectedVoice]       = useState(() => { try { const v = localStorage.getItem('harvox_voice_selection'); return OLD_DEFAULT_VOICE_IDS.has(v) ? DEFAULT_VOICE_ID : v; } catch { return DEFAULT_VOICE_ID; } });
  const [voiceSpeed,          setVoiceSpeed]          = useState(1.0);
  const [voiceLanguage,       setVoiceLanguage]       = useState('en-US');

  const [continuousMode, setContinuousMode] = useState(() => {
    const val = localStorage.getItem('harvox_voice_continuous');
    return val !== null ? JSON.parse(val) : true;
  });
  // Conversation mode: one-screen speak → reply → listen loop, reusing the
  // existing STT (startListening) and TTS (speak) paths via continuousMode.
  const [conversationMode, setConversationMode] = useState(() => {
    try { return JSON.parse(localStorage.getItem('harvox_voice_conversation_mode') || 'false') === true; }
    catch { return false; }
  });
  const [autoApprove, setAutoApprove] = useState(false);

  // ── Mutable refs (avoid stale closures) ───────────────────────────────────
  const srClassRef              = useRef(null);  // SpeechRecognition constructor class
  const recognitionRef          = useRef(null);  // current LIVE SR instance (new each session)
  const silenceTimerRef         = useRef(null);
  const restartTimerRef         = useRef(null);
  const isRestartingRef         = useRef(false);
  const manualStopRef           = useRef(false); // true = user intentionally stopped
  const finalTranscriptRef      = useRef('');
  const isProcessingRef         = useRef(false);
  const canvasRef               = useRef(null);
  const elevenLabsAudioRef      = useRef(null);
  const mediaRecorderRef        = useRef(null);
  const mediaStreamRef          = useRef(null);
  const recordingTimerRef       = useRef(null);

  // ── Voice Provider Manager ─────────────────────────────────────────────────
  const voiceProviderManagerRef = useRef(null);
  const voiceConfigStoreRef     = useRef(null);

  // Initialize voice provider manager and config store
  useEffect(() => {
    try {
      if (!voiceConfigStoreRef.current) {
        voiceConfigStoreRef.current = getVoiceConfigStore();
      }
      
      if (!voiceProviderManagerRef.current) {
        const config = voiceConfigStoreRef.current.getConfig();
        voiceProviderManagerRef.current = new VoiceProviderManager(config);
        
        // Expose to window for testing (development only)
        if (import.meta.env.DEV) {
          window.__HARVOX_VOICE_MANAGER__ = voiceProviderManagerRef.current;
          window.__HARVOX_VOICE_CONFIG__ = voiceConfigStoreRef.current;
          console.log('[VoiceAssistant] Voice Provider Manager initialized');
          console.log('[VoiceAssistant] Testing: Access via window.__HARVOX_VOICE_MANAGER__');
        }
      }
    } catch (error) {
      console.error('[VoiceAssistant] Voice Provider Manager initialization failed:', error);
      // Continue without voice provider manager - fallback to legacy mode
    }

    // Cleanup on unmount
    return () => {
      try {
        if (voiceProviderManagerRef.current) {
          voiceProviderManagerRef.current.cleanup();
          voiceProviderManagerRef.current = null;
        }
        if (import.meta.env.DEV) {
          delete window.__HARVOX_VOICE_MANAGER__;
          delete window.__HARVOX_VOICE_CONFIG__;
        }
      } catch (error) {
        console.error('[VoiceAssistant] Cleanup error:', error);
      }
    };
  }, []);


  // State refs — keep up-to-date so callbacks always see fresh values
  const continuousRef           = useRef(continuousMode);
  const autoApproveRef          = useRef(autoApprove);
  const pendingPlanApprovalRef  = useRef(pendingPlanApproval);
  const taskPlanRef             = useRef(taskPlan);
  const executingPlanRef        = useRef(executingPlan);
  const selectedModelIdxRef     = useRef(selectedModelIdx);
  const voicesRef               = useRef(voices);
  const selectedVoiceRef        = useRef(selectedVoice);
  const voiceSpeedRef           = useRef(voiceSpeed);
  const voiceLanguageRef        = useRef(voiceLanguage);
  const voiceChatIdRef          = useRef(voiceChatId);
  const conversationHistoryRef  = useRef(conversationHistory);
  const pendingDeviceConfirmRef = useRef(pendingDeviceConfirm);
  const thinkingRef             = useRef(thinking);
  const speakingRef             = useRef(speaking);

  // Forward refs to break circular deps between speak / startListening
  const startListeningRef = useRef(null);
  const speakRef          = useRef(null);  // used by VoiceTaskRunner

  useEffect(() => { continuousRef.current          = continuousMode; },      [continuousMode]);
  useEffect(() => { autoApproveRef.current         = autoApprove; },         [autoApprove]);
  useEffect(() => { pendingPlanApprovalRef.current = pendingPlanApproval; }, [pendingPlanApproval]);
  useEffect(() => { taskPlanRef.current            = taskPlan; },            [taskPlan]);
  useEffect(() => { executingPlanRef.current       = executingPlan; },       [executingPlan]);
  useEffect(() => { selectedModelIdxRef.current    = selectedModelIdx; },    [selectedModelIdx]);
  useEffect(() => { voicesRef.current              = voices; },              [voices]);
  useEffect(() => { selectedVoiceRef.current       = selectedVoice; },       [selectedVoice]);
  useEffect(() => { voiceSpeedRef.current          = voiceSpeed; },          [voiceSpeed]);
  useEffect(() => { voiceLanguageRef.current       = voiceLanguage; },       [voiceLanguage]);
  useEffect(() => { voiceChatIdRef.current         = voiceChatId; },         [voiceChatId]);
  useEffect(() => { conversationHistoryRef.current = conversationHistory; }, [conversationHistory]);
  useEffect(() => { pendingDeviceConfirmRef.current = pendingDeviceConfirm; }, [pendingDeviceConfirm]);
  useEffect(() => { thinkingRef.current            = thinking; },            [thinking]);
  useEffect(() => { speakingRef.current            = speaking; },            [speaking]);

  const activeModel = AI_MODELS[selectedModelIdx];

  // ── speak — Multi-Provider TTS with automatic fallback ────────────────────
  const speak = useCallback(async (text, onEnd) => {
    // Stop any ongoing audio
    if (elevenLabsAudioRef.current) {
      elevenLabsAudioRef.current.pause();
      elevenLabsAudioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    const clean = (text || '').replace(/[#*`\->_]/g, '').slice(0, 800).trim();
    if (!clean) { onEnd?.(); return; }

    const afterSpeak = () => {
      setSpeaking(false);
      if (onEnd) {
        onEnd();
      } else if (continuousRef.current && !pendingPlanApprovalRef.current && !executingPlanRef.current) {
        setTimeout(() => startListeningRef.current?.(), 200);
      }
    };

    // Kokoro Beta/Alpha run in the browser (first use downloads the model,
    // then it is cached). If that fails, Emma server voice speaks instead.
    if (String(selectedVoiceRef.current || '').startsWith('harvox:kokoro-')) {
      try {
        setSpeaking(true);
        await speakWithKokoro(clean, selectedVoiceRef.current, voiceSpeedRef.current);
        afterSpeak();
        return;
      } catch (e) {
        console.warn('[VoiceAssistant] Kokoro failed, falling back to Emma:', e);
      }
    }

    // Server free neural voice first (Edge → Google) so every device gets
    // the same good voice; browser native is only the last emergency.
    try {
      setSpeaking(true);
      const { data } = await aiAPI.tts({ text: clean, language: voiceLanguageRef.current, voiceId: selectedVoiceRef.current });
      if (data?.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || "audio/mpeg"};base64,${data.audioBase64}`);
        audio.playbackRate = voiceSpeedRef.current || 1;
        elevenLabsAudioRef.current = audio;
        audio.onended = afterSpeak;
        audio.onerror = () => speakNative(clean, afterSpeak);
        await audio.play();
        return;
      }
      throw new Error('No server audio');
    } catch {
      // fall through to provider manager / native below
    }

    // Use Voice Provider Manager if available
    if (voiceProviderManagerRef.current) {
      try {
        setSpeaking(true);

        // Update voice config with current settings
        voiceProviderManagerRef.current.updateVoiceConfig({
          voiceId: selectedVoiceRef.current,
          speed: voiceSpeedRef.current,
          language: voiceLanguageRef.current
        });

        // Synthesize with automatic fallback
        const result = await voiceProviderManagerRef.current.synthesize(clean);

        if (import.meta.env.DEV) {
          console.log('[VoiceAssistant] TTS Success:', {
            provider: result.provider,
            cached: result.cached
          });
        }

        // Handle audio playback based on provider type
        if (result.audio instanceof Audio) {
          // ElevenLabs provider returns Audio object
          elevenLabsAudioRef.current = result.audio;
          result.audio.onended = afterSpeak;
          result.audio.onerror = afterSpeak;
          await result.audio.play();
        } else {
          // Edge/Browser providers handle playback internally; estimate
          // duration so conversation mode restarts listening instead of hanging.
          const estMs = Math.max(1200, (clean.length / 14) * 1000 / (voiceSpeedRef.current || 1));
          setTimeout(afterSpeak, estMs);
        }

      } catch (error) {
        console.error('[VoiceAssistant] TTS failed:', error);
        // All providers failed, fallback to basic native speech
        speakNative(clean, afterSpeak);
      }
    } else {
      // Fallback to legacy implementation if manager not initialized
      const sel = selectedVoiceRef.current;
      const isElevenLabs = sel && ELEVENLABS_IDS.has(sel);

      if (isElevenLabs) {
        setSpeaking(true);
        aiAPI.tts({ text: clean, voiceId: sel })
          .then(({ data }) => {
            if (data.audioBase64) {
              const audio = new Audio(`data:${data.mimeType || "audio/mpeg"};base64,${data.audioBase64}`);
              audio.playbackRate = voiceSpeedRef.current;
              elevenLabsAudioRef.current = audio;
              audio.onended  = afterSpeak;
              audio.onerror  = () => {
                console.warn('[ElevenLabs] Playback error — falling back to native TTS');
                elevenLabsAudioRef.current = null;
                speakNative(clean, afterSpeak);
              };
              audio.play().catch(() => speakNative(clean, afterSpeak));
            } else {
              speakNative(clean, afterSpeak);
            }
          })
          .catch(() => {
            console.warn('[ElevenLabs] API call failed — falling back to native TTS');
            speakNative(clean, afterSpeak);
          });
      } else {
        speakNative(clean, afterSpeak);
      }
    }
  }, []); // intentionally empty — reads via refs

  // ── speakNative — browser Web Speech API helper ───────────────────────────
  const speakNative = useCallback((clean, afterSpeak) => {
    if (!('speechSynthesis' in window)) { afterSpeak(); return; }
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate  = voiceSpeedRef.current;

    const isUrdu = voiceLanguageRef.current === 'ur-PK' || /[\u0600-\u06FF]/.test(clean);
    if (isUrdu) {
      const urduVoice = voicesRef.current.find(v => v.lang.startsWith('ur') || v.name.toLowerCase().includes('urdu'));
      if (urduVoice) utter.voice = urduVoice;
      utter.lang = 'ur-PK';
    } else {
      const sel = selectedVoiceRef.current;
      if (sel && sel !== 'female' && sel !== 'male' && !ELEVENLABS_IDS.has(sel)) {
        const matched = voicesRef.current.find(v => v.name === sel);
        if (matched) utter.voice = matched;
      }
    }
    utter.onstart = () => setSpeaking(true);
    utter.onend   = afterSpeak;
    utter.onerror = afterSpeak;
    window.speechSynthesis.speak(utter);
  }, []);

  speakRef.current = speak;

  // ── startListening — stable callback ──────────────────────────────────────
  const startFallbackRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      setListening(true);
      setTranscript('Recording voice… tap again to send.');
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        clearTimeout(recordingTimerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        setListening(false);
        const audio = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (!audio.size) return;
        try {
          setThinking(true);
          const formData = new FormData();
          formData.append('file', audio, 'harvox-voice.webm');
          const { data } = await aiAPI.transcribe(formData);
          const text = data?.text?.trim();
          if (!text) throw new Error('No speech was detected.');
          setTranscript(text);
          isProcessingRef.current = true;
          askAIRef.current(text);
        } catch (error) {
          setThinking(false);
          setHasError(true);
          setErrorMsg(error.response?.data?.message || error.message || 'Voice transcription failed.');
          if (continuousRef.current) {
            setTimeout(() => {
              if (continuousRef.current && !thinkingRef.current && !speakingRef.current) {
                startListeningRef.current?.();
              }
            }, 1500);
          }
        }
      };
      recorder.start();
      recordingTimerRef.current = setTimeout(() => recorder.state === 'recording' && recorder.stop(), 12000);
    } catch (error) {
      setListening(false);
      setHasError(true);
      setErrorMsg('Microphone access is required for voice input.');
    }
  }, []);

  // ── createNewSRSession: creates a FRESH SR instance and starts it ───────────
  // SpeechRecognition instances are single-use — once onend fires, they are dead.
  // Every listening session MUST use a new instance.
  const createNewSRSession = useCallback(() => {
    const SR = srClassRef.current;
    if (!SR) return false;

    // GUARD: Prevent creating a new session if already restarting
    if (isRestartingRef.current) {
      console.log('[SR] Already restarting, ignoring duplicate session request');
      return false;
    }

    // GUARD: Prevent creating a new session if one is already active
    if (recognitionRef.current) {
      console.log('[SR] Active session exists, aborting it first');
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }

    const rec = new SR();
    rec.continuous      = true;   // IMPROVED: Continuous mode for better detection
    rec.interimResults  = true;
    rec.lang            = voiceLanguageRef.current;
    rec.maxAlternatives = 1;
    

    rec.onresult = (e) => {
      let interim = '', final = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final   += r[0].transcript;
        else           interim += r[0].transcript;
      }
      const full = (final + interim).trim();
      if (full) {
        setTranscript(full);
        finalTranscriptRef.current = full;
      }
      
      // IMPROVED: Faster silence detection (1.5s instead of 3s)
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        const captured = finalTranscriptRef.current.trim();
        if (captured && !isProcessingRef.current) {
          // Quick process on silence
          console.log('[SR] Silence detected, processing:', captured);
          isProcessingRef.current = true;
          try { rec.stop(); } catch {}
          askAIRef.current(captured);
        }
      }, 1500); // FASTER: 1.5s instead of 3s
    };

    rec.onend = () => {
      console.log('[SR] onend fired');
      clearTimeout(silenceTimerRef.current);
      clearTimeout(restartTimerRef.current);
      recognitionRef.current = null;
      setListening(false);

      const captured = finalTranscriptRef.current.trim();
      if (manualStopRef.current) { manualStopRef.current=false; isRestartingRef.current=false; return; }
      if (captured && !isProcessingRef.current) {
        console.log('[SR] Processing captured speech:', captured);
        isProcessingRef.current = true;
        isRestartingRef.current = false;
        askAIRef.current(captured);
      } else if (
        continuousRef.current &&
        !isProcessingRef.current &&
        !thinkingRef.current &&
        !speakingRef.current &&
        !isRestartingRef.current
      ) {
        // IMPROVED: Faster restart (300ms instead of 800ms)
        console.log('[SR] No speech captured, scheduling restart in 300ms');
        isRestartingRef.current = true;
        restartTimerRef.current = setTimeout(() => {
          if (
            continuousRef.current &&
            !isProcessingRef.current &&
            !thinkingRef.current &&
            !speakingRef.current
          ) {
            console.log('[SR] Executing scheduled restart');
            startListeningRef.current?.();
          } else {
            console.log('[SR] Restart cancelled - conditions no longer met');
            isRestartingRef.current = false;
          }
        }, 300); // FASTER: 300ms instead of 800ms
      } else {
        console.log('[SR] No restart needed');
        isRestartingRef.current = false;
      }
    };

    rec.onerror = (e) => {
      console.log('[SR] onerror fired:', e.error);
      clearTimeout(silenceTimerRef.current);
      clearTimeout(restartTimerRef.current);
      recognitionRef.current = null;
      
      if (e.error === 'no-speech' || e.error === 'aborted') {
        // Benign errors — restart quickly for better responsiveness
        setListening(false);
        if (
          continuousRef.current &&
          !isProcessingRef.current &&
          !isRestartingRef.current
        ) {
          console.log('[SR] Benign error, scheduling restart in 500ms');
          isRestartingRef.current = true;
          restartTimerRef.current = setTimeout(() => {
            if (
              continuousRef.current &&
              !isProcessingRef.current &&
              !thinkingRef.current &&
              !speakingRef.current
            ) {
              console.log('[SR] Executing benign error restart');
              startListeningRef.current?.();
            } else {
              console.log('[SR] Benign error restart cancelled');
              isRestartingRef.current = false;
            }
          }, 500); // FASTER: 500ms instead of 1200ms
        } else {
          console.log('[SR] Benign error - restart already scheduled or not in continuous mode');
          isRestartingRef.current = false;
        }
        return;
      }

      // Non-benign errors
      console.warn('[SR] Non-benign error:', e.error);
      setListening(false);
      isRestartingRef.current = false;
      
      if (e.error === 'not-allowed' || e.error === 'permission-denied') {
        setHasError(true);
        setErrorMsg('Microphone permission denied. Please allow mic access in your browser.');
        setSupported(false);
      } else if (continuousRef.current && !isProcessingRef.current) {
        // Non-benign errors get moderate delay before retry
        console.log('[SR] Non-benign error, scheduling recovery restart in 1500ms');
        isRestartingRef.current = true;
        restartTimerRef.current = setTimeout(() => {
          if (
            continuousRef.current &&
            !isProcessingRef.current &&
            !thinkingRef.current &&
            !speakingRef.current
          ) {
            console.log('[SR] Executing recovery restart');
            startListeningRef.current?.();
          } else {
            console.log('[SR] Recovery restart cancelled');
            isRestartingRef.current = false;
          }
        }, 1500); // FASTER: 1500ms instead of 2500ms
      }
    };

    // Assign ref AFTER start() succeeds to avoid dead instances in ref
    try {
      rec.start();
      console.log('[SR] Recognition started successfully');
      recognitionRef.current = rec;
      return true;
    } catch (e) {
      console.warn('[SR] start() threw error:', e.message);
      // Don't assign to ref if start failed
      setListening(false);
      isRestartingRef.current = false;
      
      // Handle "already started" error specifically
      if (e.message && e.message.includes('already started')) {
        console.log('[SR] Recognition already started - ignoring');
        return false;
      }
      
      return false;
    }
  }, []); // empty deps — reads everything via refs

  const startListening = useCallback(() => {
    console.log('[SR] startListening called');
    
    // Clear all pending timers
    clearTimeout(restartTimerRef.current);
    clearTimeout(silenceTimerRef.current);

    // Cancel any ongoing TTS
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (elevenLabsAudioRef.current) {
      try { elevenLabsAudioRef.current.pause(); } catch {}
      elevenLabsAudioRef.current = null;
    }
    setSpeaking(false);
    
    // Reset state
    finalTranscriptRef.current = '';
    isProcessingRef.current    = false;
    setTranscript('');
    setResponse('');
    setHasError(false);
    setErrorMsg('');
    setThinking(false);

    isRestartingRef.current = false;
    manualStopRef.current = false;
    // Use SpeechRecognition if available, else fall back to MediaRecorder
    const isMobileBrowser = /Android|iPhone|iPad/i.test(navigator.userAgent || '');
    if (srClassRef.current && !isMobileBrowser) {
      // Set listening AFTER successful start
      const ok = createNewSRSession();
      if (ok) {
        console.log('[SR] Session created, setting listening=true');
        setListening(true);
        // Clear restart flag only after successful start
        isRestartingRef.current = false;
      } else {
        console.log('[SR] Session creation failed, setting listening=false');
        setListening(false);
        isRestartingRef.current = false;
      }
    } else {
      // Fallback: MediaRecorder + Whisper transcription
      isRestartingRef.current = false;
      if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
      else startFallbackRecording();
    }
  }, [createNewSRSession, startFallbackRecording]);


  const toggleListening = useCallback(() => {
    if (listening) {
      console.log('[SR] Manual stop requested');
      // Manual stop — cancel all pending restarts
      clearTimeout(restartTimerRef.current);
      clearTimeout(silenceTimerRef.current);
      manualStopRef.current = true;
      isRestartingRef.current = false;
      isProcessingRef.current = false;
      finalTranscriptRef.current = '';
      setListening(false);
      if (recognitionRef.current) {
        try { 
          recognitionRef.current.abort(); 
          console.log('[SR] Recognition aborted');
        } catch {}
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current?.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch {}
      }
    } else {
      console.log('[SR] Manual start requested');
      startListening();
    }
  }, [listening, startListening]);


  const toggleConversationMode = useCallback(() => {
    if (conversationMode) {
      setConversationMode(false);
      localStorage.setItem('harvox_voice_conversation_mode', 'false');
      setContinuousMode(false);
      continuousRef.current = false;
      localStorage.setItem('harvox_voice_continuous', 'false');
      if (listening) toggleListening();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (elevenLabsAudioRef.current) { elevenLabsAudioRef.current.pause(); elevenLabsAudioRef.current = null; }
      setSpeaking(false);
    } else {
      setConversationMode(true);
      localStorage.setItem('harvox_voice_conversation_mode', 'true');
      setContinuousMode(true);
      continuousRef.current = true;
      localStorage.setItem('harvox_voice_continuous', 'true');
      // If idle, start listening now; if busy, speak()'s afterSpeak hook
      // restarts listening when the reply finishes (continuousRef is on).
      if (!listening && !thinking && !speaking && supported) startListening();
    }
  }, [conversationMode, listening, thinking, speaking, supported, startListening, toggleListening]);

  startListeningRef.current = startListening;


  const handleAttach = async (file) => {
    if (!file) return;
    setAttaching(true); setHasError(false); setErrorMsg('');
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await aiAPI.analyzeFile(fd);
      const info = { name: data.file?.fileName || file.name, extractedText: data.file?.extractedText || '', analysis: data.analysis || '' };
      setAttachedFile(info);
      const msg = info.extractedText
        ? `File attached: ${info.name}. I have read it. Ask me anything about this file.`
        : `File attached: ${info.name}. ${info.analysis || 'Ask me about it.'}`;
      setResponse(msg); speak(msg);
    } catch (e) {
      const msg = e.response?.data?.message || 'I could not read that file. Try a PDF, Word, text or image file.';
      setHasError(true); setErrorMsg(msg); speak(msg);
    } finally { setAttaching(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const generateImage = async (prompt) => {
    setImageBusy(true); setThinking(true); setHasError(false);
    try {
      const { data } = await imageAPI.generate(prompt);
      if (!data.image) throw new Error('no image');
      setGenImage(data.image);
      const msg = 'Your image is ready. You can download it below.';
      setResponse(msg); speak(msg);
    } catch (e) {
      const msg = e.response?.data?.message || 'Image generation is not available right now. Please try again.';
      setHasError(true); setErrorMsg(msg); setResponse(msg); speak(msg);
    } finally { setImageBusy(false); setThinking(false); isProcessingRef.current = false; }
  };

  // ── Reminders / timers (v31): localStorage + browser notification + voice.
  const reminderTimersRef = useRef([]);
  const armReminder = useCallback((reminder) => {
    const delay = Math.max(0, reminder.at - Date.now());
    const id = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem('harvox_reminders') || '[]')
          .filter((r) => r.id !== reminder.id);
        localStorage.setItem('harvox_reminders', JSON.stringify(saved));
      } catch { /* storage unavailable */ }
      const msg = `Reminder: ${reminder.text}`;
      setResponse(msg); speak(msg);
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('HARVOX reminder', { body: reminder.text });
        }
      } catch { /* notifications unavailable */ }
    }, Math.min(delay, 2147483647));
    reminderTimersRef.current.push(id);
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('harvox_reminders') || '[]');
      const future = saved.filter((r) => r && r.at > Date.now());
      localStorage.setItem('harvox_reminders', JSON.stringify(future));
      future.forEach(armReminder);
    } catch { /* storage unavailable */ }
    return () => reminderTimersRef.current.forEach(clearTimeout);
  }, [armReminder]);


  // ── Voice session helpers ────────────────────────────────────────────────
  const rememberVoiceChatId = useCallback((id) => {
    if (!id || id === voiceChatIdRef.current) return;
    voiceChatIdRef.current = id;
    setVoiceChatId(id);
    try { localStorage.setItem('harvox_voice_chat_id', id); } catch { /* storage unavailable */ }
  }, []);

  const startNewVoiceSession = useCallback(() => {
    voiceChatIdRef.current = null;
    setVoiceChatId(null);
    setConversationHistory([]);
    try { localStorage.removeItem('harvox_voice_chat_id'); } catch { /* storage unavailable */ }
  }, []);

  // Sensitive = sends something to another person, exposes the screen,
  // types/pastes content, closes a window, or deletes/installs/downloads.
  // These always need explicit confirmation and are never queued first.
  // Auto-approve does not bypass this check.
  const describeSensitiveCommand = (plan, text) => {
    if (plan?.kind === 'message') {
      const app = plan.app === 'telegram' ? 'Telegram' : 'WhatsApp';
      const body = plan.steps?.find((st) => st.type === 'type_text' && st.text !== plan.contact)?.text;
      return body
        ? `send "${body}" to ${plan.contact} on ${app}`
        : `open your ${app} chat with ${plan.contact} and send a message`;
    }
    if (plan?.kind === 'screenshot') return 'take a screenshot of your paired device';
    if (plan?.kind === 'clipboard') return 'change or paste clipboard content on your paired device';
    if (plan?.kind === 'type') return 'type text on your paired device';
    if (plan?.kind === 'window' && plan.steps?.some((st) => st.type === 'window_close')) return 'close a window on your paired device';
    if (/\b(delete|remove|uninstall|install|download|send|bhejo|hatao|mitao)\b/i.test(text || '')) {
      return `run this device command: "${String(text).slice(0, 120)}"`;
    }
    return null;
  };

  const isSensitiveTaskPlan = (plan) => {
    const haystack = JSON.stringify(plan?.steps || []).toLowerCase();
    return /whatsapp|telegram|send_message|send message|delete|remove|uninstall|install|download|screenshot|clipboard|type_text/.test(haystack);
  };

  // Queues a device command. Callers must confirm sensitive commands first;
  // this function is only reached directly for non-sensitive commands or
  // after the user confirms.
  const queueDeviceCommand = useCallback(async (text, plan, deviceWord) => {
    try {
      setThinking(true);
      const { data: devData } = await devicesAPI.list();
      const rawDevices = devData?.devices || devData || [];
      const devices = Array.isArray(rawDevices) ? rawDevices : [];
      const wantMobile = deviceWord ? /phone|mobile/i.test(deviceWord) : true;
      const typeMatch = (d) => (wantMobile ? d.type === 'mobile' : d.type !== 'mobile');
      // Prefer an online device of the asked type; if it is offline,
      // still queue the task on it — it runs when the device returns.
      const target = devices.find(d => d.online && typeMatch(d))
        || devices.find(d => d.online)
        || devices.find(typeMatch)
        || devices[0];
      if (!target) {
        const msg = 'No device is paired yet. Open Devices, pair your laptop or phone, then try again.';
        setResponse(msg); speak(msg);
      } else {
        await devicesAPI.createTask({ deviceId: target.id, title: text.slice(0, 120), instruction: text, steps: plan ? plan.steps : [], source: 'voice' });
        const label = target.name || target.type || 'device';
        const stepNote = plan && plan.steps.length > 1 ? ` I planned ${plan.steps.length} steps.` : '';
        const shotNote = plan?.kind === 'screenshot' ? ' The screenshot will appear in Devices and task history.' : '';
        const msg = target.online
          ? `Sent to your ${label}.${stepNote}${shotNote} I will report when it finishes.`
          : `Your ${label} is offline, so I queued this task. It will run as soon as the device comes online.`;
        setResponse(msg); speak(msg);
      }
    } catch (e) {
      const msg = 'I could not send that to your device. Check the Devices page and try again.';
      setResponse(msg); setHasError(true); setErrorMsg(msg); speak(msg);
    } finally { setThinking(false); isProcessingRef.current = false; setTranscript(''); }
  }, [speak]);

  const confirmPendingDeviceCommand = useCallback(() => {
    const pending = pendingDeviceConfirmRef.current;
    if (!pending) return;
    setPendingDeviceConfirm(null);
    pendingDeviceConfirmRef.current = null;
    if (Date.now() - pending.requestedAt > 120000) {
      const msg = 'That confirmation expired, so nothing was sent. Please repeat the command if you still want it.';
      setResponse(msg); speak(msg);
      isProcessingRef.current = false; setTranscript('');
      return;
    }
    queueDeviceCommand(pending.text, pending.plan, pending.deviceWord);
  }, [queueDeviceCommand, speak]);

  const cancelPendingDeviceCommand = useCallback(() => {
    if (!pendingDeviceConfirmRef.current) return;
    setPendingDeviceConfirm(null);
    pendingDeviceConfirmRef.current = null;
    const msg = 'Cancelled. Nothing was sent or queued.';
    setResponse(msg); speak(msg);
    isProcessingRef.current = false; setTranscript('');
  }, [speak]);

  // ── askAI — reads model + speak via refs; wrapped in useCallback ──────────
  const askAI = useCallback(async (text) => {
    if (!text?.trim()) { isProcessingRef.current = false; return; }

    // Handle pending sensitive-device confirmation via voice. Until the
    // user clearly says yes, the command is not queued anywhere.
    if (pendingDeviceConfirmRef.current) {
      const lower = text.toLowerCase().trim();
      const approve = ['yes','approve','execute','run','confirm','send it','okay','ok','haji','haan','han','bhej do','bhejo','kar do','kar lo','theek','thek'];
      const reject  = ['no','cancel','stop','reject','nah','nhi','nahi','roko','ruk','rehne do','rehn do','mat',"don't",'do not','never'];
      const saidWord = (words) => words.some((p) =>
        new RegExp(`\\b${p.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\b`).test(lower));
      if (saidWord(reject)) {
        cancelPendingDeviceCommand();
      } else if (saidWord(approve)) {
        confirmPendingDeviceCommand();
      } else {
        speak('Please say yes to confirm, or no to cancel. Nothing has been sent yet.', () => {
          if (continuousRef.current) setTimeout(() => startListeningRef.current?.(), 600);
        });
        isProcessingRef.current = false;
        setTranscript('');
      }
      return;
    }

    // Handle pending plan approval via voice
    if (pendingPlanApprovalRef.current && taskPlanRef.current) {
      const lower = text.toLowerCase().trim();
      const approve = ['yes','approve','execute','run','confirm','okay','ok','haji','haan','han','chalao','kar do','kar lo','theek','thek'];
      const reject  = ['no','cancel','stop','reject','nah','nhi','nahi','roko','ruk','rehne do','rehn do','mat',"don't",'do not','never'];
      const saidWord = (words) => words.some((p) =>
        new RegExp(`\\b${p.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\b`).test(lower));
      if (saidWord(reject)) {
        setPendingPlanApproval(false);
        setTaskPlan(null);
        speak('Operation aborted. Automation plan has been rejected.');
      } else if (saidWord(approve)) {
        const plan = taskPlanRef.current;
        setPendingPlanApproval(false);
        setExecutingPlan(plan);
        setTaskPlan(null);
      } else {
        speak('Please say yes to execute the plan, or no to reject.');
      }
      isProcessingRef.current = false;
      setTranscript('');
      return;
    }


    const lowerText = text.toLowerCase().trim();
    // Start a fresh voice session (new chatId, context reset)
    if (/\b(new conversation|new chat|start over|nayi baat|nai baat|naya chat)\b/.test(lowerText)) {
      startNewVoiceSession();
      const msg = 'Started a new conversation. Previous voice context cleared.';
      setResponse(msg); speak(msg); isProcessingRef.current = false; setTranscript(''); return;
    }
    // Help / commands list
    if (/\b(what can you do|commands|help|kya kar sakte|kya kya kar)\b/.test(lowerText)) {
      setShowCommands(true);
      const msg = 'I can control your paired laptop and phone, generate images, read attached files, search the web, switch models, and answer questions. The full command list is open below.';
      setResponse(msg); speak(msg); isProcessingRef.current = false; setTranscript(''); return;
    }
    // Image generation
    const imgMatch = text.match(/(?:generate|create|make|draw|banao|bana do|bana)\s+(?:an?\s+)?(?:image|picture|photo|tasveer|tasvir|logo|poster|wallpaper)?\s*(?:of\s+)?(.+)?/i);
    if (/\b(image|picture|photo|tasveer|tasvir|wallpaper|poster)\b/i.test(text) && /\b(generate|create|make|draw|banao|bana)\b/i.test(text)) {
      const prompt = (imgMatch?.[1] || text).trim();
      setTranscript(''); generateImage(prompt); return;
    }
    // Web search
    if (/\b(search the web|web search|internet par search|online search|google karo)\b/i.test(text)) {
      setThinking(true);
      try {
        const q = text.replace(/search the web( for)?|web search|internet par search( karo)?|online search|google karo/gi, '').trim() || text;
        const { data } = await webSearchAPI.ask(q);
        const msg = (data.reply || data.answer || 'No results found.').trim();
        setResponse(msg); speak(msg.slice(0, 600));
      } catch { const msg = 'Web search failed. Please try again.'; setResponse(msg); speak(msg); }
      finally { setThinking(false); isProcessingRef.current = false; setTranscript(''); }
      return;
    }
    // Attached file question -> document chat
    if (attachedRef.current?.extractedText && !/\b(laptop|phone|mobile|whatsapp|youtube)\b/i.test(text)) {
      setThinking(true);
      try {
        const { data } = await aiAPI.documentChat({ question: text, documentText: attachedRef.current.extractedText, history: [] });
        const msg = (data.reply || '').trim() || 'I could not find that in the attached file.';
        setResponse(msg); speak(msg.slice(0, 800));
      } catch { const msg = 'I could not answer from the attached file. Please try again.'; setResponse(msg); speak(msg); }
      finally { setThinking(false); isProcessingRef.current = false; setTranscript(''); }
      return;
    }

    // Model switch
    const switchIdx = detectModelSwitch(text);
    const curIdx    = selectedModelIdxRef.current;
    if (switchIdx !== null && switchIdx !== curIdx) {
      const target = AI_MODELS[switchIdx];
      setSelectedModelIdx(switchIdx);
      const msg = `Switched to ${target.label}.`;
      setSwitchToast(msg);
      speak(msg);
      setTimeout(() => setSwitchToast(null), 2500);
      isProcessingRef.current = false;
      setTranscript('');
      return;
    }

    // Device command (v31 planner): multi-step play/message, window,
    // clipboard, drag/click, screenshot, reminders — Roman Urdu + English.
    const plan = planDeviceCommand(text);
    const deviceMatch = text.match(/\b(laptop|computer|pc|phone|mobile)\b/i);
    if (plan?.kind === 'reminder') {
      const reminder = { id: `${Date.now()}`, text: plan.text, at: Date.now() + plan.delayMs };
      try {
        const saved = JSON.parse(localStorage.getItem('harvox_reminders') || '[]');
        saved.push(reminder);
        localStorage.setItem('harvox_reminders', JSON.stringify(saved));
        if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      } catch { /* storage unavailable; timer below still runs */ }
      armReminder(reminder);
      // Also send a reminder step to an online paired device, best effort.
      try {
        const { data: devData } = await devicesAPI.list();
        const devices = Array.isArray(devData?.devices) ? devData.devices : [];
        const online = devices.find((d) => d.online);
        if (online) await devicesAPI.createTask({ deviceId: online.id, title: text.slice(0, 120), instruction: text, steps: plan.steps, source: 'voice' });
      } catch { /* local reminder already set */ }
      const mins = Math.max(1, Math.round(plan.delayMs / 60000));
      const msg = plan.delayMs < 60000
        ? `Timer set. I will remind you in ${Math.round(plan.delayMs / 1000)} seconds: ${plan.text}.`
        : `Reminder set for ${mins} minute${mins === 1 ? '' : 's'} from now: ${plan.text}.`;
      setResponse(msg); speak(msg);
      isProcessingRef.current = false; setTranscript('');
      return;
    }
    const actionMatch = text.match(/\b(open|close|click|type|search|play|pause|scroll|download|install|delete|send|kholo|band karo|chalao|likho|bhejo)\b/i);
    if (plan || (actionMatch && deviceMatch)) {
      const sensitiveSummary = describeSensitiveCommand(plan, text);
      if (sensitiveSummary) {
        // Confirm first — do not queue anything to the device yet.
        const pending = {
          text,
          plan,
          deviceWord: deviceMatch ? deviceMatch[1] : null,
          summary: sensitiveSummary,
          requestedAt: Date.now(),
        };
        pendingDeviceConfirmRef.current = pending;
        setPendingDeviceConfirm(pending);
        const msg = `Please confirm: should I ${sensitiveSummary}? Say yes to confirm or no to cancel. Nothing has been sent yet.`;
        setResponse(msg);
        speak(msg, () => {
          if (continuousRef.current) setTimeout(() => startListeningRef.current?.(), 600);
        });
        isProcessingRef.current = false;
        setTranscript('');
        return;
      }
      await queueDeviceCommand(text, plan, deviceMatch ? deviceMatch[1] : null);
      return;
    }

    setThinking(true);
    setHasError(false);
    setErrorMsg('');
    setRetryCount(0);

    const attemptRequest = async (attempt = 0) => {
      try {
        const model = AI_MODELS[selectedModelIdxRef.current];
        const { data } = await aiAPI.chat({
          message: text,
          // Continue the same voice session every turn. On the first turn
          // this is undefined and the server creates the chat; its id is
          // captured below and reused from then on.
          chatId: voiceChatIdRef.current || undefined,
          // Fallback context if the server does not return/use a chatId.
          history: [...conversationHistoryRef.current].reverse().slice(-10)
            .flatMap((h) => [
              { role: 'user', content: h.query },
              ...(h.response ? [{ role: 'assistant', content: h.response }] : []),
            ]),
          provider: model.provider,
          model: model.model,
        });
        rememberVoiceChatId(data?.chatId || data?.chat?._id || data?.chat?.id || null);

        // ── Auto model switching detection ──
        if (data.isFailover) {
          const matchedIdx = AI_MODELS.findIndex(
            (m) => m.provider === data.provider && m.model === data.model
          );
          if (matchedIdx !== -1) {
            setSelectedModelIdx(matchedIdx);
            const targetModel = AI_MODELS[matchedIdx];
            const switchMsg = `Auto Switch: Limit reached. Migrated to ${targetModel.label}.`;
            setSwitchToast(switchMsg);
            speak(`Limit reached. Automatically switched model to ${targetModel.label}`);
            setTimeout(() => setSwitchToast(null), 6000);
          }
        }

        const reply = (data.reply || '').trim();
        if (!reply) throw new Error('Empty response received from AI. Please try again.');

        setSessionStats(s => ({ ...s, queries: s.queries + 1 }));

        const planRegex = /---TASK_PLAN_START---([\s\S]*?)---TASK_PLAN_END---/;
        const match = reply.match(planRegex);

        if (match) {
          try {
            const plan     = JSON.parse(match[1].trim());
            const cleanTxt = reply.replace(planRegex, '').trim();
            setResponse(cleanTxt);
            setTaskPlan(plan);
            if (autoApproveRef.current && !isSensitiveTaskPlan(plan)) {
              setExecutingPlan(plan);
              if (cleanTxt) speak(cleanTxt);
            } else {
              setPendingPlanApproval(true);
              const confirmTxt = cleanTxt
                ? `${cleanTxt}. I have prepared a task plan. Do you want to execute it?`
                : 'I have prepared a task plan. Do you want to execute it?';
              speak(confirmTxt, () => {
                if (continuousRef.current) setTimeout(() => startListeningRef.current?.(), 600);
              });
            }
          } catch {
            setResponse(reply);
            speak(reply);
          }
        } else {
          setResponse(reply);
          speak(reply);
        }

        // Store in session history
        setConversationHistory(prev => [
          {
            id: Date.now(),
            query: text,
            response: reply.replace(/---TASK_PLAN_START---[\s\S]*?---TASK_PLAN_END---/g, '').trim(),
            time: new Date().toLocaleTimeString(),
            isError: false,
            model: AI_MODELS[selectedModelIdxRef.current].label,
          },
          ...prev,
        ].slice(0, MAX_HISTORY));

        setThinking(false);
      } catch (err) {
        const status = err.response?.status;
        const isRetryable = !status || status >= 500;
        if (isRetryable && attempt < 2) {
          setRetryCount(attempt + 1);
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
          return attemptRequest(attempt + 1);
        }

        setThinking(false);
        setHasError(true);
        const msg = err.response?.data?.message || err.message || 'Could not get a response. Please try again.';
        setErrorMsg(msg);
        setResponse('');

        setConversationHistory(prev => [
          {
            id: Date.now(),
            query: text,
            response: msg,
            time: new Date().toLocaleTimeString(),
            isError: true,
            model: AI_MODELS[selectedModelIdxRef.current].label,
          },
          ...prev,
        ].slice(0, MAX_HISTORY));

        speak('Sorry, I encountered an error. Please try again.');
      } finally {
        isProcessingRef.current = false;
      }
    };

    await attemptRequest();
  }, [speak, queueDeviceCommand, confirmPendingDeviceCommand, cancelPendingDeviceCommand, startNewVoiceSession, rememberVoiceChatId]);

  // keep a ref to askAI so the SR onend handler always calls the latest version
  const askAIRef = useRef(askAI);
  useEffect(() => { askAIRef.current = askAI; }, [askAI]);

  // ── Plan approve / reject ──────────────────────────────────────────────────
  const handleApprovePlan = useCallback((planToRun) => {
    const plan = planToRun || taskPlanRef.current;
    if (!plan) return;
    setPendingPlanApproval(false);
    setExecutingPlan(plan);
    setTaskPlan(null);
  }, []);

  const handleRejectPlan = useCallback(() => {
    setPendingPlanApproval(false);
    setTaskPlan(null);
    speak('Operation aborted. Automation plan has been rejected.');
  }, [speak]);

  // ── Speech recognition: detect SR class + cleanup on unmount ───────────────
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      srClassRef.current = SR;
    } else {
      // No SR support — check if MediaRecorder fallback is available
      srClassRef.current = null;
      setSupported(Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder));
    }
    // Cleanup: abort any live session on unmount
    return () => {
      clearTimeout(silenceTimerRef.current);
      clearTimeout(restartTimerRef.current);
      isRestartingRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
        recognitionRef.current = null;
      }
    };
  }, []);


  // ── Voice list ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = () => { if ('speechSynthesis' in window) setVoices(window.speechSynthesis.getVoices()); };
    load();
    if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = load;
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  // ── Load settings ──────────────────────────────────────────────────────────
  useEffect(() => {
    settingsAPI.get().then(({ data }) => {
      if (data?.settings?.voice) {
        const savedVoice = data.settings.voice.voiceSelection; setSelectedVoice(OLD_DEFAULT_VOICE_IDS.has(savedVoice) ? DEFAULT_VOICE_ID : savedVoice);
        setVoiceSpeed(data.settings.voice.speed || 1.0);
        setVoiceLanguage(data.settings.voice.language || 'en-US');
      }
    }).catch(() => {});
  }, []);

  // ── Canvas waveform + audio level ──────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId, audioCtx, source, stream;

    const resize = () => {
      canvas.width  = canvas.offsetWidth  * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    if (listening) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
        stream = s;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx  = new Ctx();
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        const bufLen  = analyser.frequencyBinCount;
        const data    = new Uint8Array(bufLen);
        source = audioCtx.createMediaStreamSource(s);
        source.connect(analyser);

        const draw = () => {
          animId = requestAnimationFrame(draw);
          const w = canvas.offsetWidth, h = canvas.offsetHeight;
          ctx.clearRect(0, 0, w, h);
          analyser.getByteTimeDomainData(data);

          let sum = 0;
          for (let i = 0; i < bufLen; i++) { const v = data[i] / 128.0 - 1.0; sum += v * v; }
          const rms = Math.sqrt(sum / bufLen);
          setAmbientNoise(Math.max(30, Math.min(90, 30 + Math.round(rms * 100))));
          setAudioLevel(Math.min(100, rms * 600));
          if (rms > 0.01) setVoiceConfidence(Math.min(99, Math.round(rms * 900)));

          ctx.lineWidth = 2; ctx.strokeStyle = '#22D3EE';
          ctx.shadowBlur = 10; ctx.shadowColor = '#22D3EE';
          ctx.beginPath();
          const sw = w / bufLen; let x = 0;
          for (let i = 0; i < bufLen; i++) {
            const y = (data[i] / 128.0) * h / 2;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            x += sw;
          }
          ctx.lineTo(w, h / 2); ctx.stroke();
        };
        draw();
      }).catch(() => runSimulated());
    } else {
      setAudioLevel(0);
      runSimulated();
    }

    function runSimulated() {
      let t = 0;
      const draw = () => {
        animId = requestAnimationFrame(draw);
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        ctx.clearRect(0, 0, w, h);
        t += 0.05;
        ctx.lineWidth = 1.5; ctx.shadowBlur = 5;
        if (speaking) {
          ctx.strokeStyle = '#A78BFA'; ctx.shadowColor = '#A78BFA';
          for (let j = 0; j < 3; j++) {
            ctx.beginPath();
            const amp = (14 - j * 3) * Math.abs(Math.sin(t * 0.5 + j));
            for (let i = 0; i < w; i++) {
              const y = h / 2 + Math.sin(i * 0.025 + t + j) * amp;
              if (i === 0) ctx.moveTo(i, y); else ctx.lineTo(i, y);
            }
            ctx.stroke();
          }
        } else if (thinking) {
          ctx.strokeStyle = '#fbbf24'; ctx.shadowColor = '#fbbf24';
          ctx.beginPath();
          for (let i = 0; i < w; i++) {
            const noise = Math.sin(i * 0.08 + t * 2.5) * 5 * Math.cos(i * 0.04 + t);
            if (i === 0) ctx.moveTo(i, h / 2 + noise); else ctx.lineTo(i, h / 2 + noise);
          }
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.shadowBlur = 0;
          ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
        }
      };
      draw();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      stream?.getTracks().forEach(t => t.stop());
      audioCtx?.close();
    };
  }, [listening, speaking, thinking]);

  // ── Derived UI state ───────────────────────────────────────────────────────
  const statusText =
    listening && (pendingPlanApproval || pendingDeviceConfirm) ? 'Waiting for voice confirmation… "Yes" or "No"' :
    listening ? 'Listening… speak your command.' :
    thinking  ? 'Processing your request…' :
    speaking  ? 'AI is responding…' :
    hasError  ? errorMsg || 'System error encountered.' :
    executingPlan ? 'Executing task plan…' :
    pendingDeviceConfirm ? 'Confirmation needed — nothing sent yet' :
    pendingPlanApproval ? 'Waiting for approval…' :
    retryCount > 0 ? `Retrying… (attempt ${retryCount + 1})` :
    'Tap the orb to speak';

  const statusColor =
    listening ? '#22D3EE' : thinking ? '#fbbf24' : speaking ? '#A78BFA' :
    hasError ? '#f87171' : executingPlan ? '#fbbf24' : '#6b7280';

  // ── Replay ─────────────────────────────────────────────────────────────────
  const replayQuery = useCallback((query) => {
    if (isProcessingRef.current || listening || thinking || speaking) return;
    isProcessingRef.current = true;
    setTranscript(query);
    setResponse('');
    setHasError(false);
    setErrorMsg('');
    askAI(query);
  }, [askAI, listening, thinking, speaking]);

  // ══════════════════════════════════════════════════════════════════════════
  // isPro gate MUST be here — after all hooks, not before them
  if (!isPro) {
    return (
      <PremiumLockOverlay
        featureName="Voice Assistant System"
        description="Initiate voice reactive holograms, text-to-speech feedback, and wake-word telemetry links."
      />
    );
  }

  return (
    <div className="relative min-h-screen pb-10">
      <Particles />


      <div className="relative z-10 mx-auto max-w-2xl flex flex-col items-center gap-6 pt-4">

        {/* ── Header ── */}
        <div className="text-center w-full">
          <p className="text-[9px] font-orbitron font-black tracking-[0.3em] text-neon-purple/50 uppercase mb-2">HARVOX Voice OS</p>
          <h1 className="font-orbitron text-3xl font-black tracking-wider">
            Voice <span className="gradient-text">Assistant</span>
          </h1>
          <p className="text-[10px] text-gray-600 mt-1.5 font-mono tracking-widest">
            PHASE 9 · {autoApprove ? 'AUTO-EXECUTE MODE ACTIVE' : 'SECURE VERIFICATION MODE ACTIVE'}
          </p>
        </div>

        {/* ── Model Toggle ── */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/4 border border-white/8 backdrop-blur-md">
          {AI_MODELS.map((m, idx) => {
            const isActive = selectedModelIdx === idx;
            return (
              <button
                key={m.provider}
                id={`voice-model-${m.provider}`}
                onClick={() => setSelectedModelIdx(idx)}
                className="relative px-5 py-2 rounded-xl font-orbitron text-[10px] font-black tracking-wider transition-all duration-300"
                style={isActive
                  ? { background: `${m.color}18`, boxShadow: `0 0 16px ${m.color}40`, border: `1px solid ${m.color}40`, color: m.color }
                  : { color: 'rgba(255,255,255,0.25)', border: '1px solid transparent' }
                }
              >
                {isActive && (
                  <motion.span layoutId="model-pill" className="absolute inset-0 rounded-xl"
                    style={{ background: `${m.color}08` }} transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
                )}
                <span className="relative z-10 flex items-center gap-1.5 font-bold">
                  {isActive && <Radio size={8} className="animate-pulse" />}
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Model switch toast ── */}
        <AnimatePresence>
          {switchToast && (
            <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              className="flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-orbitron font-black tracking-wider"
              style={{ color: activeModel.color, borderColor: `${activeModel.color}40`, backgroundColor: `${activeModel.color}10`, boxShadow: `0 0 20px ${activeModel.color}30` }}>
              <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: activeModel.color }} />
              {switchToast}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Unsupported warning ── */}
        {!supported && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-yellow-500/30 bg-yellow-500/8 text-yellow-400 text-xs font-mono">
            <MicOff size={13} /> Speech recognition not supported. Use Chrome or Edge.
          </div>
        )}

        {/* ── Conversation mode: speak / listen on one screen ── */}
        <section aria-label="Voice conversation mode" className={`w-full max-w-sm rounded-3xl border p-4 backdrop-blur-md transition-colors ${conversationMode ? 'border-cyan-400/40 bg-cyan-400/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white"><MessageSquare size={15} className="shrink-0 text-cyan-300" /> Conversation mode</h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-400">Speak, hear the reply, and HARVOX listens again automatically — no repeated tapping.</p>
            </div>
            <button type="button" role="switch" aria-checked={conversationMode} aria-label="Toggle conversation mode"
              onClick={toggleConversationMode} disabled={!supported && !conversationMode}
              className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${conversationMode ? 'border-cyan-400/60 bg-gradient-to-r from-violet-600 to-cyan-500' : 'border-white/15 bg-white/10'}`}>
              <span className={`absolute top-1 h-[22px] w-[22px] rounded-full bg-white shadow transition-all ${conversationMode ? 'left-[26px]' : 'left-1'}`} />
            </button>
          </div>
          <p aria-live="polite" className="mt-3 flex items-center gap-2 text-[11px] font-mono font-semibold tracking-wider" style={{ color: statusColor }}>
            <span className={`h-2 w-2 shrink-0 rounded-full ${conversationMode && (listening || speaking) ? 'animate-pulse' : ''}`} style={{ background: statusColor }} />
            {!conversationMode ? 'OFF — TAP THE ORB FOR EACH TURN'
              : listening ? 'YOUR TURN — SPEAK NOW'
              : thinking ? 'HARVOX IS THINKING…'
              : speaking ? 'HARVOX IS SPEAKING — TAP THE ORB TO INTERRUPT'
              : 'ON — READY WHEN YOU ARE'}
          </p>
        </section>

        {/* ── Orb ── */}
        <div className="relative flex flex-col items-center gap-4">
          <div className="relative">
            <motion.div animate={{ scale: [1, 1.05, 1], opacity: [0.15, 0.3, 0.15] }}
              transition={{ duration: 3, repeat: Infinity }} className="absolute inset-0 rounded-full"
              style={{ background: `radial-gradient(circle, ${listening ? '#22D3EE' : thinking ? '#fbbf24' : '#7C3AED'}20, transparent 70%)`, margin: '-30px' }} />
            <button
              onClick={() => {
                if (speaking) {
                  if (elevenLabsAudioRef.current) { elevenLabsAudioRef.current.pause(); elevenLabsAudioRef.current = null; }
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  setSpeaking(false);
                  startListening();
                } else {
                  toggleListening();
                }
              }}
              disabled={thinking || !supported}
              className="focus:outline-none disabled:cursor-not-allowed relative z-10"
              title={listening ? 'Stop listening' : speaking ? 'Interrupt' : 'Click to speak'}
            >
              <VoiceOrb isListening={listening} isSpeaking={speaking} isThinking={thinking} isError={hasError} />
            </button>
          </div>

          {/* Status */}
          <div className="flex flex-col items-center gap-2">
            <motion.p key={statusText} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className="text-sm font-mono font-medium text-center" style={{ color: statusColor }}>
              {statusText}
            </motion.p>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <div className="flex items-center gap-1 text-[9px] font-mono text-cyan-400/80 bg-cyan-400/5 border border-cyan-400/10 px-3 py-1 rounded-full">
                <Volume2 size={9} /> CONFIDENCE: {voiceConfidence}%
              </div>
              <div className="flex items-center gap-1 text-[9px] font-mono text-purple-400/80 bg-purple-400/5 border border-purple-400/10 px-3 py-1 rounded-full">
                <Activity size={9} /> NOISE: {ambientNoise}dB
              </div>
              {retryCount > 0 && (
                <div className="flex items-center gap-1 text-[9px] font-mono text-amber-400/80 bg-amber-400/5 border border-amber-400/10 px-3 py-1 rounded-full">
                  <RefreshCw size={9} className="animate-spin" /> RETRY {retryCount}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Audio Level Meter ── */}
        <div className="w-full max-w-sm">
          <AudioLevelMeter level={audioLevel} active={listening} />
        </div>

        {/* ── Canvas Waveform ── */}
        <div className="w-full max-w-sm px-2">
          <canvas ref={canvasRef} className="w-full h-10 rounded-xl border border-white/5 bg-black/40 shadow-inner" />
        </div>

        {/* ── Transcript bubble ── */}
        <AnimatePresence>
          {transcript && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="text-center bg-neon-blue/5 border border-neon-blue/20 px-5 py-3 rounded-2xl backdrop-blur-md max-w-sm w-full mx-auto shadow-[0_0_20px_rgba(0,240,255,0.08)]">
              <p className="text-[9px] font-orbitron font-black tracking-widest text-cyan-600/80 uppercase mb-1">You said</p>
              <p className="text-xs text-neon-blue font-mono italic">"{transcript}"</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Error banner ── */}
        <AnimatePresence>
          {hasError && errorMsg && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="w-full max-w-sm flex items-start gap-3 px-4 py-3 rounded-xl border border-rose-500/25 bg-rose-500/6 text-rose-400">
              <XCircle size={13} className="shrink-0 mt-0.5" />
              <p className="text-[10px] font-mono leading-relaxed">{errorMsg}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Brain Core ── */}
        <div className="w-full max-w-sm">
          <BrainCorePanel activeModel={activeModel} sessionStats={sessionStats}
            listening={listening} thinking={thinking} speaking={speaking} />
        </div>

        {/* ── Action buttons ── */}
        <div className="flex items-center gap-3 w-full max-w-sm">
          <motion.button
            onClick={() => {
              if (speaking) {
                if (elevenLabsAudioRef.current) { elevenLabsAudioRef.current.pause(); elevenLabsAudioRef.current = null; }
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                setSpeaking(false);
                startListening();
              } else {
                toggleListening();
              }
            }}
            disabled={thinking || !supported}
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            className="flex-1 relative flex items-center justify-center gap-2.5 py-3.5 rounded-2xl font-orbitron font-black text-sm tracking-widest uppercase overflow-hidden transition-all disabled:opacity-50 group"
            style={{
              background: listening || thinking ? 'linear-gradient(135deg, #1e0a3c, #0a1e3c)' : 'linear-gradient(135deg, #7C3AED, #22D3EE)',
              boxShadow: '0 0 30px rgba(138,43,226,0.35)',
            }}
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 overflow-hidden transition-opacity duration-300">
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-[200%] transition-transform duration-700" />
            </div>
            <span className="relative flex items-center gap-2">
              {listening  ? <><Loader2 size={15} className="animate-spin" /> Listening…</>
              : thinking  ? <><Brain size={15} className="animate-pulse" /> Thinking…</>
              : speaking  ? <><Volume2 size={15} className="animate-bounce" /> Speaking…</>
              :              <><Mic size={15} /> Tap to Speak</>}
            </span>
          </motion.button>

          {speaking && (
            <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => {
                window.speechSynthesis?.cancel();
                if (elevenLabsAudioRef.current) { elevenLabsAudioRef.current.pause(); elevenLabsAudioRef.current = null; }
                setSpeaking(false);
              }}
              className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/8 text-rose-400 hover:bg-rose-500/15 transition-all"
              title="Stop speaking">
              <MicOff size={15} />
            </motion.button>
          )}
        </div>


        {/* ── Attach / Image / Commands ── */}
        <div className="w-full max-w-sm flex flex-col gap-3">
          <input ref={fileInputRef} type="file" className="hidden"
            accept=".pdf,.doc,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
            onChange={(e) => handleAttach(e.target.files?.[0])} />
          <div className="flex gap-2">
            <button onClick={() => fileInputRef.current?.click()} disabled={attaching}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-cyan-400/30 bg-cyan-400/5 text-cyan-300 text-xs font-bold hover:bg-cyan-400/10 disabled:opacity-50">
              {attaching ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />} Attach file
            </button>
            <button onClick={() => { const q = window.prompt('Describe the image'); if (q) generateImage(q); }} disabled={imageBusy}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-violet-400/30 bg-violet-400/5 text-violet-300 text-xs font-bold hover:bg-violet-400/10 disabled:opacity-50">
              {imageBusy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Generate image
            </button>
            <button onClick={() => setShowCommands(v => !v)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/15 bg-white/5 text-gray-200 text-xs font-bold hover:bg-white/10">
              <ListChecks size={14} /> Commands
            </button>
          </div>

          {attachedFile && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-emerald-400/30 bg-emerald-400/5 text-emerald-300 text-xs">
              <Paperclip size={13} className="shrink-0" />
              <span className="flex-1 truncate">{attachedFile.name} — attached, ask me about this file</span>
              <button onClick={() => setAttachedFile(null)} aria-label="Remove attached file" className="shrink-0 hover:text-white"><X size={14} /></button>
            </div>
          )}

          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typedCommand.trim()) { const t = typedCommand.trim(); setTypedCommand(''); setTranscript(t); askAI(t); } }}>
            <input value={typedCommand} onChange={(e) => setTypedCommand(e.target.value)}
              placeholder="Type a command… e.g. Open WhatsApp"
              className="flex-1 px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400/50" />
            <button type="submit" aria-label="Send command"
              className="px-3.5 rounded-xl text-white" style={{ background: 'linear-gradient(135deg,#7C3AED,#22D3EE)' }}>
              <Send size={15} />
            </button>
          </form>

          {genImage && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <img src={genImage} alt="Generated by HARVOX" className="rounded-xl w-full" />
              <a href={genImage} download="harvox-image.png"
                className="mt-2 flex items-center justify-center gap-2 py-2 rounded-xl border border-cyan-400/30 text-cyan-300 text-xs font-bold hover:bg-cyan-400/10">
                <Download size={14} /> Download image
              </a>
            </div>
          )}

          {showCommands && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-col gap-3">
              <p className="text-xs font-black tracking-wider text-cyan-300">WHAT HARVOX CAN DO</p>
              {COMMAND_GROUPS.map(g => (
                <div key={g.title}>
                  <p className="text-[11px] font-bold text-white">{g.title}</p>
                  <ul className="mt-1 flex flex-col gap-0.5">
                    {g.items.map(i => <li key={i} className="text-[11px] text-gray-400">“{i}”</li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Voice Controls Accordion ── */}
        <div className="w-full max-w-sm">
          <button onClick={() => setShowControls(v => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-white/8 bg-white/3 hover:bg-white/5 transition-colors text-[10px] font-orbitron font-bold tracking-widest text-gray-500 uppercase">
            <div className="flex items-center gap-2"><Settings size={10} />Voice Controls</div>
            <motion.div animate={{ rotate: showControls ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={12} />
            </motion.div>
          </button>
          <AnimatePresence>
            {showControls && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <HudCard glow="#7C3AED" className="mt-2 p-4 space-y-4">
                  {/* Language */}
                  <div>
                    <label className="block text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2">Language</label>
                    <div className="flex gap-2">
                      {[{ id: 'en-US', label: 'EN 🇬🇧' }, { id: 'ur-PK', label: 'UR 🇵🇰' }].map((lang) => {
                        const isActive = voiceLanguage === lang.id;
                        return (
                          <button key={lang.id}
                            onClick={() => { setVoiceLanguage(lang.id); settingsAPI.update({ voice: { language: lang.id } }).catch(() => {}); }}
                            className="flex-1 py-2 rounded-xl font-orbitron text-[10px] font-black tracking-wider transition-all border"
                            style={isActive
                              ? { borderColor: 'rgba(255,0,200,0.4)', color: '#A78BFA', background: 'rgba(255,0,200,0.08)', boxShadow: '0 0 12px rgba(255,0,200,0.2)' }
                              : { borderColor: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.25)' }}>
                            {lang.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {/* Voice */}
                  <div>
                    <label className="block text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2">
                      Voice {ELEVENLABS_IDS.has(selectedVoice) && <span className="ml-1 text-amber-400/80">⚡ ElevenLabs</span>}
                    </label>
                    <select value={selectedVoice}
                      onChange={(e) => { setSelectedVoice(e.target.value); try { localStorage.setItem('harvox_voice_selection', e.target.value); } catch {} settingsAPI.update({ voice: { voiceSelection: e.target.value, speed: voiceSpeed } }).catch(() => {}); }}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-gray-200 outline-none focus:border-neon-purple/40 transition-all">
                      {['Recommended', 'Urdu Voices', 'English Voices'].map((group) => (
                        <optgroup key={group} label={`── ${group} ──`}>
                          {HARVOX_VOICES.filter((v) => v.group === group).map((v) => (
                            <option key={v.id} value={v.id}>{v.name}</option>
                          ))}
                        </optgroup>
                      ))}
                      <optgroup label="── Premium ElevenLabs ──">
                        {ELEVENLABS_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </optgroup>
                      <optgroup label="── Native Browser Fallbacks ──">
                        <option value="female">System Browser — Female</option>
                        <option value="male">System Browser — Male</option>
                        {voices.map((v) => (<option key={v.name} value={v.name}>{v.name} [{v.lang}]</option>))}
                      </optgroup>
                    </select>
                    <p className="text-[11px] font-mono text-gray-500 mt-1">
                      {selectedVoice === 'harvox:emma' && 'Emma is the basic voice used most of the time.'}
                      {String(selectedVoice).startsWith('harvox:kokoro-') && 'Kokoro runs in your browser — first use downloads the voice model once, then it is cached.'}
                      {String(selectedVoice).startsWith('harvox:gemini-') && 'Natural Gemini voice — free daily quota is limited, Emma speaks after that.'}
                      {ELEVENLABS_IDS.has(selectedVoice) && 'Premium ElevenLabs voice — free monthly quota is limited.'}
                    </p>
                  </div>
                  {/* Speed */}
                  <div>
                    <label className="block text-[9px] font-orbitron font-black tracking-widest text-gray-500 uppercase mb-2">
                      Speed — {voiceSpeed.toFixed(1)}×
                    </label>
                    <input type="range" min="0.5" max="2.0" step="0.1" value={voiceSpeed}
                      onChange={(e) => { const v = parseFloat(e.target.value); setVoiceSpeed(v); settingsAPI.update({ voice: { speed: v } }).catch(() => {}); }}
                      className="w-full accent-neon-purple" />
                  </div>
                  {/* Toggles */}
                  <div className="space-y-3 pt-3 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-orbitron text-[10px] font-bold text-white tracking-wider">CONTINUOUS MODE</p>
                        <p className="text-[11px] text-gray-500">Auto-restarts voice detection after speaking</p>
                      </div>
                      <Toggle value={continuousMode} onChange={(v) => { setContinuousMode(v); localStorage.setItem('harvox_voice_continuous', JSON.stringify(v)); if (!v) { setConversationMode(false); localStorage.setItem('harvox_voice_conversation_mode', 'false'); } }} color="bg-neon-pink" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-orbitron text-[10px] font-bold text-white tracking-wider">AUTO-APPROVE ACTIONS</p>
                        <p className="text-[11px] text-gray-500">Autopilot mode is strictly enforced</p>
                      </div>
                      <span className="text-[11px] font-orbitron font-black text-neon-blue bg-neon-blue/10 border border-neon-blue/20 px-2 py-1 rounded">
                        ACTIVE
                      </span>
                    </div>
                  </div>
                </HudCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DailyAssistantPanel />

        {/* ── AI Response ── */}
        <AnimatePresence>
          {response && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full">
              <HudCard glow="#7C3AED" className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles size={10} className="text-neon-purple" />
                    <p className="text-[9px] font-orbitron font-black tracking-widest text-neon-purple/60 uppercase">AI Response</p>
                  </div>
                  <span className="text-[11px] font-mono text-gray-700">{activeModel.label}</span>
                </div>
                <ChatMessage role="assistant" content={response} compact />
                {speaking && (
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                    <Volume2 size={9} className="text-purple-400 animate-pulse" />
                    <span className="text-[11px] font-mono text-purple-400/70">Speaking response…</span>
                    <div className="flex items-end gap-0.5 h-4 ml-auto">
                      {[1,2,3,4].map(i => (
                        <motion.div key={i} animate={{ height: ['30%', '100%', '30%'] }}
                          transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                          className="w-0.5 rounded-full bg-purple-400" />
                      ))}
                    </div>
                  </div>
                )}
              </HudCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Task Runner ── */}
        <AnimatePresence>
          {executingPlan && (
            <div className="w-full">
              <VoiceTaskRunner
                key={executingPlan.title}
                plan={executingPlan}
                speakRef={speakRef}
                onDone={() => {
                  setExecutingPlan(null);
                  if (continuousRef.current) setTimeout(() => startListeningRef.current?.(), 800);
                }}
              />
            </div>
          )}
        </AnimatePresence>

        {/* ── Conversation History ── */}
        {conversationHistory.length > 0 && (
          <div className="w-full max-w-sm">
            <button onClick={() => setShowHistory(v => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-white/8 bg-white/3 hover:bg-white/5 transition-colors text-[10px] font-orbitron font-bold tracking-widest text-gray-500 uppercase">
              <div className="flex items-center gap-2"><Clock size={10} />Session History ({conversationHistory.length})</div>
              <div className="flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); startNewVoiceSession(); }}
                  className="text-[11px] font-mono text-gray-600 hover:text-rose-400 transition-colors" title="Clear history">
                  <Trash2 size={8} />
                </button>
                <motion.div animate={{ rotate: showHistory ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={12} />
                </motion.div>
              </div>
            </button>
            <AnimatePresence>
              {showHistory && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} className="overflow-hidden mt-2">
                  <div className="space-y-1.5 max-h-80 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                    {conversationHistory.map(item => (
                      <HistoryItem key={item.id} item={item} onReplay={replayQuery} />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}


        {/* ── Sensitive Device Command Confirmation ── */}
        <AnimatePresence>
          {pendingDeviceConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                className="w-full max-w-lg overflow-hidden border border-white/10 rounded-2xl bg-[#0b0a14]/95 shadow-2xl p-6 relative" style={{ boxShadow: '0 0 40px rgba(251, 191, 36, 0.2)' }}>
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-rose-400" />
                <h2 className="font-orbitron font-bold text-lg text-white mb-2 tracking-wider flex items-center gap-2">
                  <Shield className="text-amber-400 shrink-0 animate-pulse" size={18} />
                  CONFIRM BEFORE SENDING
                </h2>
                <p className="text-sm text-gray-300 mb-3">
                  Should I {pendingDeviceConfirm.summary}?
                </p>
                <p className="text-xs text-muted mb-6 font-mono">
                  Nothing has been sent or queued yet. Say{' '}
                  <span className="text-neon-blue font-bold">"Yes"</span> or click{' '}
                  <span className="text-neon-blue font-bold">"Confirm"</span> to continue, or{' '}
                  <span className="text-rose-400 font-bold">"No"</span> to cancel.
                  This confirmation expires after 2 minutes.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button onClick={cancelPendingDeviceCommand} className="px-5 py-2.5 rounded-xl font-orbitron text-xs font-bold tracking-wider text-rose-400 border border-rose-500/20 hover:border-rose-500/40 bg-rose-950/10 hover:bg-rose-950/20 transition-all duration-300">Cancel</button>
                  <button onClick={confirmPendingDeviceCommand} className="px-6 py-2.5 rounded-xl font-orbitron text-xs font-bold tracking-wider text-white border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 transition-all duration-300">Confirm</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Safety Confirmation Modal ── */}
        <AnimatePresence>
          {pendingPlanApproval && taskPlan && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                className="w-full max-w-lg overflow-hidden border border-white/10 rounded-2xl bg-[#0b0a14]/95 shadow-2xl p-6 relative" style={{ boxShadow: '0 0 40px rgba(34, 211, 238, 0.2)' }}>
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink" />
                <h2 className="font-orbitron font-bold text-lg text-white mb-2 tracking-wider flex items-center gap-2">
                  <Shield className="text-neon-blue shrink-0 animate-pulse" size={18} />
                  CONFIRM OPERATION PLAN
                </h2>
                <p className="text-xs text-muted mb-4 font-mono">
                  Review the queued automation sequence. Say{' '}
                  <span className="text-neon-blue font-bold">"Yes"</span> or click{' '}
                  <span className="text-neon-blue font-bold">"Approve"</span> to run, or{' '}
                  <span className="text-rose-400 font-bold">"No"</span> to reject.
                </p>
                <div className="space-y-2 mb-6 max-h-60 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                  {taskPlan.steps.map((step, i) => {
                    const badge = step.agent && AGENT_BADGES[step.agent.toLowerCase()];
                    return (
                      <div key={step.id || i} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/3 border border-white/5">
                        <span className="text-[10px] font-mono text-gray-500 w-5 shrink-0">0{i + 1}</span>
                        <div className="flex-1 flex flex-col min-w-0">
                          <p className="text-xs text-white leading-tight font-medium">{step.description}</p>
                          <span className="text-[9px] font-mono text-muted/60 mt-0.5">
                            {step.action}({step.args ? step.args.join(', ') : ''})
                          </span>
                        </div>
                        {badge && (
                          <span className="text-[11px] font-orbitron font-black px-2 py-0.5 rounded border shrink-0"
                            style={{ color: badge.color, borderColor: `${badge.color}40`, background: `${badge.color}10` }}>
                            {badge.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button onClick={handleRejectPlan} className="px-5 py-2.5 rounded-xl font-orbitron text-xs font-bold tracking-wider text-rose-400 border border-rose-500/20 hover:border-rose-500/40 bg-rose-950/10 hover:bg-rose-950/20 transition-all duration-300">Reject Plan</button>
                  <button onClick={() => handleApprovePlan(taskPlan)} className="px-6 py-2.5 rounded-xl font-orbitron text-xs font-bold tracking-wider text-white border border-neon-blue/40 bg-neon-blue/15 hover:bg-neon-blue/25 transition-all duration-300 shadow-[0_0_15px_rgba(0,240,255,0.2)]">Approve & Run</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
