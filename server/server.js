import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDB, getDBHealth } from './config/db.js';
import { isAIConfigured } from './services/groqService.js';
import { supabase } from './config/supabase.js';
import path from 'path';

import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import userRoutes from './routes/userRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import fsRoutes from './routes/fs.js';
import memoryRoutes from './routes/memoryRoutes.js';
import automationRoutes from './routes/automationRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import crypto from 'crypto';
import { protect } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust the first proxy hop (required on Vercel/Railway where X-Forwarded-For is set)
// Without this, express-rate-limit throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR
app.set('trust proxy', 1);

// ── Startup ────────────────────────────────────────────────────────────────────
const startServer = async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error('[Startup] Supabase connection check failed, continuing anyway:', err.message);
  }

  // Non-blocking seeding via Supabase
  (async () => {
    try {
      const { data: settings } = await supabase
        .from('system_settings')
        .select('id')
        .limit(1)
        .maybeSingle();

      if (!settings) {
        await supabase.from('system_settings').insert({
          jazz_cash_number: '03001234567',
          jazz_cash_name: 'HARVOX AI SAAS',
          easy_paisa_number: '03451234567',
          easy_paisa_name: 'HARVOX AI SAAS',
          announcement: 'Welcome to HARVOX AI - Premium AI SaaS Platform! Update settings in admin panel.',
        });
        console.log('[Seed] Default SystemSettings seeded.');
      }
    } catch (err) {
      console.warn('[Seed] SystemSettings skipped:', err.message);
    }

    // Seed admin user via Supabase Auth + public tables
    try {
      const adminEmail = 'admin@harvox.ai';
      const adminPassword = process.env.ADMIN_PASSWORD;
      if (!adminPassword) { console.warn('[Seed] ADMIN_PASSWORD not set, admin seed skipped.'); return; }

      const { data: adminUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', adminEmail)
        .maybeSingle();

      if (!adminUser) {
        const { data: authData, error: signUpErr } = await supabase.auth.signUp({
          email: adminEmail,
          password: adminPassword,
          options: { data: { name: 'Harvox Admin' } },
        });

        if (signUpErr) {
          console.warn('[Seed] Admin auth sign-up skipped:', signUpErr.message);
        } else {
          const uid = authData.user.id;
          await supabase.from('users').insert({ id: uid, email: adminEmail, role: 'admin', subscription: 'pro' });
          await supabase.from('profiles').insert({ id: uid, name: 'Harvox Admin' });
          await supabase.from('settings').insert({ user_id: uid });
          await supabase.from('subscriptions').insert({ user_id: uid, plan: 'pro', status: 'active' });
          await supabase.from('user_preferences').insert({ user_id: uid });
          console.log('[Seed] Admin user seeded.');
        }
      }
    } catch (err) {
      console.warn('[Seed] Admin user skipped:', err.message);
    }
  })();
};

// ── Security Middleware ────────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'", "wss:", "https:"],
        frameSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.CLIENT_URL,
].filter(Boolean);

const corsWildcard = process.env.CLIENT_URL === '*';

app.use(
  cors({
    origin(origin, callback) {
      if (corsWildcard || !origin) return callback(null, true);
      if (origin === 'https://harvox-ai-2.vercel.app') return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

// ── Rate Limiting ──────────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Too many auth attempts, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  // Paired companions poll/heartbeat constantly (tasks/next + heartbeat);
  // the 200/15min user cap starved them (429 -> device looked offline and
  // tasks never arrived). Devices get their own limiter below instead.
  skip: (req) => (req.originalUrl || '').split('?')[0].startsWith('/api/devices'),
});
app.use('/api', limiter);

// Device companion traffic: heartbeat ~every 20s + task polling every few
// seconds, possibly several devices behind one NAT IP. Generous cap; the
// sensitive sub-endpoints keep their own strict limiters (pairing 10/15min,
// vision 60/15min) and everything else needs a device/user token.
const deviceLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 6000,
  message: { message: 'Too many device requests, please try again later.', error: 'Too many device requests' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/devices', deviceLimiter);

// ── Health Check ───────────────────────────────────────────────────────────────
const bootAt = Date.now();
app.get('/api/health', async (_, res) => {
  const t0 = Date.now();
  const dbHealth = await getDBHealth();
  res.json({
    status: dbHealth.status === 'ok' ? 'ok' : 'degraded',
    database: { ...dbHealth, latencyMs: Date.now() - t0 },
    ai: isAIConfigured(),
    providers: {
      gemini: !!process.env.GEMINI_API_KEY, groq: !!process.env.GROQ_API_KEY,
      cerebras: !!process.env.CEREBRAS_API_KEY, openrouter: !!process.env.OPENROUTER_API_KEY,
    },
    uptimeSec: Math.round((Date.now() - bootAt) / 1000),
    version: 'v20',
    timestamp: new Date().toISOString(),
  });
});

// ── PWA manifest + service worker served from existing server file ──
// (no new files; vercel.json rewrites /manifest.webmanifest and /sw.js here)
app.get('/api/manifest.webmanifest', (_, res) => {
  res.type('application/manifest+json').json({
    name: 'HARVOX AI', short_name: 'HARVOX', start_url: '/', scope: '/',
    display: 'standalone', background_color: '#05070D', theme_color: '#05070D',
    description: 'Four AI models, one workspace.',
    icons: [
      { src: '/ai-chat-3d.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
      { src: '/workspace_3d.png', sizes: '1024x1024', type: 'image/png', purpose: 'maskable' },
    ],
  });
});
app.get('/api/sw.js', (_, res) => {
  res.type('application/javascript').send(`
const CACHE='harvox-v20';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/ai-chat-3d.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('/'))));
});`);
});

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/user', userRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/fs', fsRoutes);
app.use('/api/memory', memoryRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/voice', voiceRoutes);

// ── Devices: paired laptop/mobile companion ───────────────────────────────────
// Storage: Supabase tables paired_devices / device_pairing_codes / device_tasks
// (see supabase_schema.sql section 24; apply workspace SQL before relying on
// persistence). If the tables are not applied yet (or Supabase is unreachable),
// every operation transparently falls back to in-memory Maps so pairing/tasks
// keep working within one instance instead of breaking. Pairing codes and
// device tokens are only ever stored as SHA-256 hashes, never in plain text.
//
// API contract (aligned for website + laptop companion + mobile companion):
//   POST /api/devices/pairing-code   (user)   -> { code, expiresAt }
//   POST /api/devices/pair           (code|pairingCode, deviceName|device_name,
//                                     deviceType?, platform) -> { deviceId,
//                                     deviceToken, device_id, device_token,
//                                     accountLabel, account_label, device }
//   POST /api/devices/unpair         (device) -> { ok }
//   GET  /api/devices                (user)   -> { devices, tasks }
//   DELETE /api/devices/:id          (user)   -> { message, deviceId }
//   POST /api/devices/heartbeat      (device) -> { ok, queuedCount,
//                                     stopRequestedTaskIds }
//   POST /api/devices/tasks          (user)   { deviceId, title, instruction,
//                                     steps? } -> { task }
//   GET  /api/devices/tasks          (user)   -> { tasks }   (history)
//   GET  /api/devices/tasks          (device) -> { tasks }   (mobile poll:
//                                     queued tasks for this device, claimed
//                                     as running, status QUEUED for client)
//   GET  /api/devices/tasks/next     (device) -> { task|null,
//                                     stopRequestedTaskIds } (laptop long-poll
//                                     shape; wait param accepted, answered
//                                     immediately on serverless)
//   POST /api/devices/tasks/:id/stop (user)   -> { task }
//   POST /api/devices/tasks/:id/result (device) { status: running|completed|
//                                     done|failed|stopped|blocked|paused|
//                                     paused_sensitive, result|
//                                     detail|log, error, screenshot|
//                                     screenshot_base64, screen } -> { task }
//   POST /api/devices/screenshot     (device) { screenshot } -> { ok }
//   GET  /api/devices/:id/screenshot (user)   -> { screenshot, receivedAt }
//   POST /api/devices/vision/locate  (device) { image_base64, image_mime,
//                                     target, screen_width, screen_height }
//                                     -> { found, x, y } (x/y normalized 0-1000)
const DEVICE_ONLINE_WINDOW_MS = 60 * 1000; // companion heartbeat expected ~every 20s
const PAIRING_CODE_TTL_MS = 10 * 60 * 1000;
const MAX_TASKS_PER_USER = 200;
const MAX_SCREENSHOT_CHARS = 2_500_000; // ~1.8MB image as a data URL
const TASK_LEASE_MS = 3 * 60 * 1000; // running task with no result/progress
// report for 3 min is treated as crashed/abandoned and requeued on next poll
const TERMINAL_TASK_STATUSES = ['completed', 'failed', 'stopped', 'paused'];
const pairingCodes = new Map(); // fallback: codeHash -> { userId, expiresAt, usedAt, createdAt }
const pairedDevices = new Map(); // fallback: deviceId -> device record (tokenHash only)
const deviceTasks = new Map(); // fallback: taskId -> task record
let devicesDbReady = null; // null=unknown, true=Supabase tables work, false=fallback

const sha256Hex = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const newId = () => crypto.randomUUID();
const cleanText = (value, max) => String(value ?? '').trim().slice(0, max);
const toMs = (v) => (v == null ? null : typeof v === 'number' ? v : Date.parse(v) || null);
const toIso = (v) => { const ms = toMs(v); return ms ? new Date(ms).toISOString() : null; };

// Probe once per instance whether the devices tables exist. Any error
// (missing table, no service key, network) keeps the in-memory fallback.
async function devicesDb() {
  if (devicesDbReady !== null) return devicesDbReady;
  try {
    const { error } = await supabase.from('paired_devices').select('id').limit(1);
    devicesDbReady = !error;
    if (error) console.warn('[Devices] Supabase tables not ready, using in-memory fallback:', error.message);
  } catch (err) {
    devicesDbReady = false;
    console.warn('[Devices] Supabase probe failed, using in-memory fallback:', err.message);
  }
  return devicesDbReady;
}

const deviceFromRow = (r) => ({
  id: r.id, userId: r.user_id, name: r.name, type: r.device_type,
  platform: r.platform || '', tokenHash: r.token_hash, battery: r.battery,
  lastSeenAt: toMs(r.last_seen_at) || Date.now(), createdAt: toMs(r.created_at) || Date.now(),
  lastScreenshot: r.last_screenshot
    ? { dataUrl: r.last_screenshot, at: toMs(r.last_screenshot_at) || Date.now(), taskId: null }
    : null,
});
const taskFromRow = (r) => ({
  id: r.id, userId: r.user_id, deviceId: r.device_id, title: r.title,
  instruction: r.instruction || '', steps: Array.isArray(r.steps) ? r.steps : [],
  status: r.status, result: r.result || '', error: r.error || '',
  screenshot: r.screenshot || null,
  createdAt: toMs(r.created_at) || Date.now(),
  startedAt: toMs(r.started_at), finishedAt: toMs(r.finished_at),
});

function pruneDeviceState(now = Date.now()) {
  for (const [hash, rec] of pairingCodes) {
    if (rec.usedAt || rec.expiresAt < now) pairingCodes.delete(hash);
  }
}

function publicTask(task, deviceName) {
  return {
    id: task.id,
    deviceId: task.deviceId,
    deviceName: deviceName || pairedDevices.get(task.deviceId)?.name || 'Paired device',
    title: task.title,
    instruction: task.instruction,
    steps: Array.isArray(task.steps) ? task.steps : [],
    status: task.status,
    result: task.result || '',
    detail: task.result || '',
    error: task.error || '',
    hasScreenshot: Boolean(task.screenshot),
    createdAt: toIso(task.createdAt),
    createdAtMs: toMs(task.createdAt),
    startedAt: toIso(task.startedAt),
    finishedAt: toIso(task.finishedAt),
  };
}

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

// Keep only known step fields; expect_text / drag endpoints / reminder delay
// are preserved so companions can verify each step (v31).
function sanitizeSteps(raw) {
  if (!Array.isArray(raw)) return [];
  const str = (v, n = 500) => (typeof v === 'string' ? v.slice(0, n) : undefined);
  return raw.slice(0, 50).filter((st) => st && typeof st === 'object').map((st) => {
    const out = {};
    for (const k of ['type','action','text','target','app','label','url','query','key','direction','expect_text','from_text','to_text']) {
      const v = str(st[k]); if (v !== undefined) out[k] = v;
    }
    for (const k of ['x','y','ms','seconds','amount','delay_ms','from_x','from_y','to_x','to_y']) {
      const v = Number(st[k]); if (Number.isFinite(v)) out[k] = v;
    }
    if (Array.isArray(st.keys)) out.keys = st.keys.filter((k) => typeof k === 'string').slice(0, 4);
    if (st.requiresConfirm !== undefined) out.requiresConfirm = Boolean(st.requiresConfirm);
    if (st.requires_confirmation !== undefined) out.requires_confirmation = Boolean(st.requires_confirmation);
    // Backfill expect_text for a bare open_app step from older clients.
    if (!out.expect_text && (out.type === 'open_app' || out.action === 'open_app')) {
      const app = String(out.app || out.text || '').toLowerCase();
      out.expect_text = HARVOX_APPS[app] || out.app || out.text || '';
    }
    return out;
  }).filter((st) => st.type || st.action);
}

// Mobile companion shape: uppercase status enum + epoch createdAt + steps.
function mobileTask(task) {
  const statusMap = {
    queued: 'QUEUED', running: 'RUNNING', stop_requested: 'RUNNING',
    completed: 'DONE', failed: 'FAILED', stopped: 'STOPPED',
    paused: 'PAUSED_SENSITIVE',
  };
  return {
    id: task.id,
    title: task.title || task.instruction || 'HARVOX task',
    instruction: task.instruction || '',
    steps: Array.isArray(task.steps) && task.steps.length
      ? task.steps
      : (planDeviceCommand(task.instruction || task.title || '')?.steps
          || [{ type: 'read_screen', label: task.instruction || task.title || 'Read the screen', expect_text: '' }]),
    status: statusMap[task.status] || 'QUEUED',
    detail: task.result || '',
    createdAt: toMs(task.createdAt) || Date.now(),
  };
}

// Laptop companion step shape: { action, app|target|text|url|key|... }
// (harvox_core.KNOWN_ACTIONS). Website/mobile create steps as
// { type, text, label, x, y, direction, ms, requiresConfirm }, which the
// laptop safety gate blocks as unknown actions. Translate on the way out
// in tasks/next only; stored steps and the mobile shape stay untouched.
function laptopStep(step) {
  if (!step || typeof step !== 'object') return step;
  const out = { ...step };
  if (out.requiresConfirm !== undefined && out.requires_confirmation === undefined) {
    out.requires_confirmation = Boolean(out.requiresConfirm);
  }
  const kind = String(out.action || out.type || '').trim();
  const text = out.text ?? out.target ?? out.app ?? out.url ?? out.query ?? '';
  switch (kind) {
    case 'open_app':
      out.action = 'open_app';
      out.app = String(out.app || text || '');
      out.target = out.target || out.app;
      break;
    case 'tap_text':
    case 'tap':
    case 'click':
      out.action = 'click';
      out.target = String(out.target || text || '');
      break;
    case 'tap_xy':
      out.action = 'click';
      if (out.x !== undefined) out.x = Number(out.x);
      if (out.y !== undefined) out.y = Number(out.y);
      break;
    case 'double_click':
    case 'right_click':
      out.action = kind;
      out.target = String(out.target || text || '');
      break;
    case 'type':
    case 'type_text':
      out.action = 'type_text';
      out.text = String(out.text ?? '');
      break;
    case 'read_screen':
    case 'screenshot':
      out.action = 'screenshot';
      out.label = out.label || 'Read the screen';
      break;
    case 'scroll':
      out.action = 'scroll';
      if (out.amount === undefined) {
        out.amount = String(out.direction || 'down').toLowerCase() === 'up' ? 5 : -5;
      }
      break;
    case 'wait':
      out.action = 'wait';
      if (out.seconds === undefined) out.seconds = Math.min(30, (Number(out.ms) || 1000) / 1000);
      break;
    case 'open_url':
      out.action = 'open_url';
      out.url = String(out.url || text || '');
      break;
    case 'search_web':
    case 'search_google':
      out.action = 'search_web';
      out.query = String(out.query || text || '');
      break;
    case 'press_key':
      out.action = 'press_key';
      out.key = String(out.key || text || 'enter');
      break;
    case 'window_close':
      out.action = 'hotkey'; out.keys = ['alt', 'f4']; break;
    case 'window_minimize':
      out.action = 'hotkey'; out.keys = ['win', 'down']; break;
    case 'window_maximize':
      out.action = 'hotkey'; out.keys = ['win', 'up']; break;
    case 'window_switch':
      out.action = 'hotkey'; out.keys = ['alt', 'tab']; break;
    case 'clipboard_copy':
      out.action = 'hotkey'; out.keys = ['ctrl', 'c']; break;
    case 'clipboard_paste':
      out.action = 'hotkey'; out.keys = ['ctrl', 'v']; break;
    case 'select_all':
      out.action = 'hotkey'; out.keys = ['ctrl', 'a']; break;
    case 'clipboard_set':
    case 'drag':
    case 'reminder':
      // No hotkey equivalent: pass through with action set; companions that
      // support these run them, older safety gates block them (never guess).
      out.action = kind;
      if (kind === 'clipboard_set') out.text = String(out.text ?? '');
      break;
    case 'back':
      out.action = 'hotkey';
      out.keys = ['alt', 'left'];
      break;
    case 'home':
      out.action = 'hotkey';
      out.keys = ['win', 'd'];
      break;
    default:
      // Already a laptop action (hotkey, media_*, local tools, ...) or an
      // unknown kind: pass through with action set so the laptop safety
      // gate decides (unknown actions are blocked there, never run).
      if (kind) out.action = kind;
      break;
  }
  return out;
}

function publicDevice(device, tasks = [], now = Date.now()) {
  const running = tasks
    .filter((t) => t.deviceId === device.id && (t.status === 'running' || t.status === 'stop_requested'))
    .sort((a, b) => b.createdAt - a.createdAt)[0] || null;
  return {
    id: device.id,
    name: device.name,
    type: device.type,
    platform: device.platform,
    online: now - device.lastSeenAt <= DEVICE_ONLINE_WINDOW_MS,
    lastSeenAt: toIso(device.lastSeenAt),
    pairedAt: toIso(device.createdAt),
    battery: device.battery ?? null,
    lastScreenshotAt: device.lastScreenshot ? toIso(device.lastScreenshot.at) : null,
    runningTask: running ? publicTask(running, device.name) : null,
  };
}

// ── Storage layer: Supabase when tables exist, in-memory fallback otherwise ──
const store = {
  async savePairingCode(userId, codeHash, expiresAt) {
    if (await devicesDb()) {
      await supabase.from('device_pairing_codes').delete().eq('user_id', userId).is('used_at', null);
      const { error } = await supabase.from('device_pairing_codes')
        .insert({ user_id: userId, code_hash: codeHash, expires_at: new Date(expiresAt).toISOString() });
      if (!error) return;
      devicesDbReady = false;
    }
    pruneDeviceState();
    for (const [hash, rec] of pairingCodes) if (rec.userId === userId) pairingCodes.delete(hash);
    pairingCodes.set(codeHash, { userId, expiresAt, usedAt: null, createdAt: Date.now() });
  },
  async consumePairingCode(codeHash) {
    if (await devicesDb()) {
      const { data } = await supabase.from('device_pairing_codes')
        .select('*').eq('code_hash', codeHash).maybeSingle();
      if (data && !data.used_at && toMs(data.expires_at) > Date.now()) {
        // Single-use: burn the code before issuing the token.
        const { data: burned } = await supabase.from('device_pairing_codes')
          .update({ used_at: new Date().toISOString() })
          .eq('id', data.id).is('used_at', null).select('id');
        if (burned?.length) return { userId: data.user_id };
        return null;
      }
      if (data) return null;
    }
    pruneDeviceState();
    const rec = pairingCodes.get(codeHash);
    if (!rec || rec.usedAt || rec.expiresAt < Date.now()) return null;
    rec.usedAt = Date.now();
    pairingCodes.delete(codeHash);
    return { userId: rec.userId };
  },
  async createDevice(device) {
    if (await devicesDb()) {
      const { data, error } = await supabase.from('paired_devices').insert({
        id: device.id, user_id: device.userId, name: device.name,
        device_type: device.type, platform: device.platform,
        token_hash: device.tokenHash, last_seen_at: new Date(device.lastSeenAt).toISOString(),
      }).select('*').single();
      if (!error && data) return deviceFromRow(data);
      devicesDbReady = false;
    }
    pairedDevices.set(device.id, device);
    return device;
  },
  async deviceByTokenHash(hash) {
    if (await devicesDb()) {
      const { data } = await supabase.from('paired_devices')
        .select('*').eq('token_hash', hash).maybeSingle();
      if (data) return deviceFromRow(data);
    }
    for (const device of pairedDevices.values()) {
      const a = Buffer.from(device.tokenHash); const b = Buffer.from(hash);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) return device;
    }
    return null;
  },
  async touchDevice(device, patch = {}) {
    device.lastSeenAt = Date.now();
    if (Number.isFinite(patch.battery)) device.battery = Math.max(0, Math.min(100, patch.battery));
    if (patch.lastScreenshot) device.lastScreenshot = patch.lastScreenshot;
    if (await devicesDb()) {
      const row = { last_seen_at: new Date(device.lastSeenAt).toISOString(), updated_at: new Date().toISOString() };
      if (Number.isFinite(patch.battery)) row.battery = device.battery;
      if (patch.lastScreenshot) {
        row.last_screenshot = patch.lastScreenshot.dataUrl;
        row.last_screenshot_at = new Date(patch.lastScreenshot.at).toISOString();
      }
      await supabase.from('paired_devices').update(row).eq('id', device.id);
    } else {
      pairedDevices.set(device.id, device);
    }
  },
  async listDevices(userId) {
    if (await devicesDb()) {
      const { data, error } = await supabase.from('paired_devices')
        .select('*').eq('user_id', userId).order('last_seen_at', { ascending: false });
      if (!error) return (data || []).map(deviceFromRow);
      devicesDbReady = false;
    }
    return [...pairedDevices.values()].filter((d) => d.userId === userId)
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  },
  async getDevice(id) {
    if (await devicesDb()) {
      const { data } = await supabase.from('paired_devices').select('*').eq('id', id).maybeSingle();
      if (data) return deviceFromRow(data);
    }
    return pairedDevices.get(id) || null;
  },
  async deleteDevice(id) {
    if (await devicesDb()) await supabase.from('paired_devices').delete().eq('id', id);
    pairedDevices.delete(id);
  },
  async createTask(task) {
    if (await devicesDb()) {
      const { data, error } = await supabase.from('device_tasks').insert({
        id: task.id, user_id: task.userId, device_id: task.deviceId,
        title: task.title, instruction: task.instruction,
        steps: task.steps || [], status: task.status,
      }).select('*').single();
      if (!error && data) return taskFromRow(data);
      devicesDbReady = false;
    }
    deviceTasks.set(task.id, task);
    const mine = [...deviceTasks.values()].filter((t) => t.userId === task.userId)
      .sort((a, b) => a.createdAt - b.createdAt);
    while (mine.length > MAX_TASKS_PER_USER) deviceTasks.delete(mine.shift().id);
    return task;
  },
  async listTasks({ userId, deviceId, status, limit = 50 }) {
    if (await devicesDb()) {
      let q = supabase.from('device_tasks').select('*')
        .order('created_at', { ascending: false }).limit(limit);
      if (userId) q = q.eq('user_id', userId);
      if (deviceId) q = q.eq('device_id', deviceId);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (!error) return (data || []).map(taskFromRow);
      devicesDbReady = false;
    }
    return [...deviceTasks.values()]
      .filter((t) => (!userId || t.userId === userId)
        && (!deviceId || t.deviceId === deviceId)
        && (!status || t.status === status))
      .sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  },
  async getTask(id) {
    if (await devicesDb()) {
      const { data } = await supabase.from('device_tasks').select('*').eq('id', id).maybeSingle();
      if (data) return taskFromRow(data);
    }
    return deviceTasks.get(id) || null;
  },
  async updateTask(task) {
    if (await devicesDb()) {
      const row = {
        status: task.status, result: task.result || '', error: task.error || '',
        screenshot: task.screenshot || null,
        started_at: toIso(task.startedAt), finished_at: toIso(task.finishedAt),
      };
      const { error } = await supabase.from('device_tasks').update(row).eq('id', task.id);
      if (!error) return task;
      // 'paused' needs the updated CHECK constraint (supabase_schema.sql).
      // Until that SQL is applied, persist it as terminal 'stopped' instead
      // of flipping the whole store to the in-memory fallback.
      if (task.status === 'paused' && (error.code === '23514' || /check constraint/i.test(error.message || ''))) {
        console.warn('[Devices] paused status not in DB constraint yet, storing as stopped. Apply supabase_schema.sql.');
        const { error: retryErr } = await supabase.from('device_tasks')
          .update({ ...row, status: 'stopped' }).eq('id', task.id);
        if (!retryErr) { deviceTasks.set(task.id, task); return task; }
      }
      devicesDbReady = false;
    }
    deviceTasks.set(task.id, task);
    return task;
  },
  // Lease expiry: a task claimed (running) with no progress/result report
  // for TASK_LEASE_MS means the companion crashed, slept or lost network
  // mid-task. Requeue it so the next poll runs it again instead of it
  // staying 'running' forever. A stale stop_requested becomes 'stopped'
  // (the user already asked to stop; never rerun it). Paused/terminal
  // tasks are never touched.
  async requeueStaleTasks(deviceId, now = Date.now()) {
    const cutoff = now - TASK_LEASE_MS;
    if (await devicesDb()) {
      const { data, error } = await supabase.from('device_tasks').select('*')
        .eq('device_id', deviceId).in('status', ['running', 'stop_requested'])
        .lt('started_at', new Date(cutoff).toISOString()).limit(20);
      if (!error) {
        for (const row of data || []) {
          if (row.status === 'stop_requested') {
            await supabase.from('device_tasks')
              .update({ status: 'stopped', finished_at: new Date(now).toISOString() })
              .eq('id', row.id).eq('status', 'stop_requested');
          } else {
            await supabase.from('device_tasks')
              .update({ status: 'queued', started_at: null })
              .eq('id', row.id).eq('status', 'running');
          }
        }
        return;
      }
      devicesDbReady = false;
    }
    for (const task of deviceTasks.values()) {
      if (task.deviceId !== deviceId) continue;
      if (!['running', 'stop_requested'].includes(task.status)) continue;
      if (!task.startedAt || task.startedAt >= cutoff) continue;
      if (task.status === 'stop_requested') {
        task.status = 'stopped';
        task.finishedAt = now;
      } else {
        task.status = 'queued';
        task.startedAt = null;
      }
    }
  },
  // Atomically claim the oldest queued task for a device (queued -> running).
  async claimNextTask(deviceId) {
    await store.requeueStaleTasks(deviceId);
    if (await devicesDb()) {
      const { data } = await supabase.from('device_tasks').select('*')
        .eq('device_id', deviceId).eq('status', 'queued')
        .order('created_at', { ascending: true }).limit(1);
      const row = data?.[0];
      if (!row) return null;
      const { data: claimed } = await supabase.from('device_tasks')
        .update({ status: 'running', started_at: new Date().toISOString() })
        .eq('id', row.id).eq('status', 'queued').select('*');
      return claimed?.length ? taskFromRow(claimed[0]) : null;
    }
    const task = [...deviceTasks.values()]
      .filter((t) => t.deviceId === deviceId && t.status === 'queued')
      .sort((a, b) => a.createdAt - b.createdAt)[0] || null;
    if (task) { task.status = 'running'; task.startedAt = Date.now(); }
    return task;
  },
};

// Companion auth: Bearer <deviceToken> (or X-Device-Token). The plain token is
// shown once at pairing time; only its hash is kept.
async function deviceAuth(req, res, next) {
  const header = req.headers.authorization?.startsWith('Bearer')
    ? req.headers.authorization.split(' ')[1]
    : req.headers['x-device-token'];
  if (!header) return res.status(401).json({ message: 'Device token required', error: 'Device token required' });
  const device = await store.deviceByTokenHash(sha256Hex(header));
  if (!device) return res.status(401).json({ message: 'Invalid or revoked device token', error: 'Invalid or revoked device token' });
  req.device = device;
  return next();
}

// GET /tasks serves both the website (user token) and the mobile companion
// (device token). Device tokens carry the hvx_dev_ prefix, so route by that.
function tasksAuth(req, res, next) {
  const header = req.headers.authorization?.startsWith('Bearer')
    ? req.headers.authorization.split(' ')[1] : '';
  if (header.startsWith('hvx_dev_') || req.headers['x-device-token']) {
    req.isDeviceRequest = true;
    return deviceAuth(req, res, next);
  }
  return protect(req, res, next);
}

const pairingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Too many pairing attempts, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Create a one-time, account-bound pairing code (shown once, 10-minute expiry).
// Creating a new code invalidates the user's previous unused codes.
app.post('/api/devices/pairing-code', protect, async (req, res) => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I look-alikes
  const raw = Array.from(crypto.randomBytes(8), (b) => alphabet[b % alphabet.length]).join('');
  const code = `${raw.slice(0, 4)}-${raw.slice(4)}`;
  const expiresAt = Date.now() + PAIRING_CODE_TTL_MS;
  await store.savePairingCode(req.user.id, sha256Hex(raw), expiresAt);
  res.status(201).json({ code, expiresAt: new Date(expiresAt).toISOString(), expiresInSec: PAIRING_CODE_TTL_MS / 1000 });
});

// Companion exchanges the code for a long-lived device token (returned once).
// Accepts both contracts: website { code, deviceName, deviceType, platform },
// laptop { code, device_name, platform }, mobile { pairingCode, deviceName,
// platform: 'android' }.
app.post('/api/devices/pair', pairingLimiter, async (req, res) => {
  const raw = cleanText(req.body?.code || req.body?.pairingCode, 32).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const name = cleanText(req.body?.deviceName || req.body?.device_name, 80) || 'Unnamed device';
  const platform = cleanText(req.body?.platform, 80);
  let type = ['laptop', 'mobile', 'desktop'].includes(req.body?.deviceType || req.body?.device_type)
    ? (req.body.deviceType || req.body.device_type) : null;
  if (!type) type = /android|ios|iphone|ipad/i.test(platform) ? 'mobile' : 'laptop';
  if (raw.length !== 8) {
    return res.status(400).json({ message: 'Enter the 8-character pairing code from your HARVOX account.', error: 'Enter the 8-character pairing code from your HARVOX account.' });
  }
  const rec = await store.consumePairingCode(sha256Hex(raw));
  if (!rec) {
    return res.status(400).json({ message: 'Pairing code is invalid, expired, or already used. Generate a new code and try again.', error: 'Pairing code is invalid, expired, or already used. Generate a new code and try again.' });
  }
  const deviceToken = `hvx_dev_${crypto.randomBytes(32).toString('base64url')}`;
  const device = await store.createDevice({
    id: newId(), userId: rec.userId, name, type, platform,
    tokenHash: sha256Hex(deviceToken), battery: null,
    lastSeenAt: Date.now(), createdAt: Date.now(), lastScreenshot: null,
  });
  let accountLabel = 'HARVOX account';
  try {
    const { data: profile } = await supabase.from('profiles').select('name').eq('id', rec.userId).maybeSingle();
    if (profile?.name) accountLabel = profile.name;
  } catch { /* label is cosmetic */ }
  res.status(201).json({
    deviceId: device.id, deviceToken,
    device_id: device.id, device_token: deviceToken,
    accountLabel, account_label: accountLabel,
    device: publicDevice(device),
  });
});

// Companion unpairs itself (laptop contract); token stops working immediately.
app.post('/api/devices/unpair', deviceAuth, async (req, res) => {
  await store.deleteDevice(req.device.id);
  res.json({ ok: true, message: 'Device unpaired', deviceId: req.device.id });
});

// List the signed-in user's paired devices with live online status.
app.get('/api/devices', protect, async (req, res) => {
  const [devices, tasks] = await Promise.all([
    store.listDevices(req.user.id),
    store.listTasks({ userId: req.user.id, limit: 50 }),
  ]);
  const nameById = new Map(devices.map((d) => [d.id, d.name]));
  res.json({
    devices: devices.map((d) => publicDevice(d, tasks)),
    tasks: tasks.map((t) => publicTask(t, nameById.get(t.deviceId))),
    onlineWindowSec: DEVICE_ONLINE_WINDOW_MS / 1000,
  });
});

// Unpair / revoke a device (its token stops working immediately).
app.delete('/api/devices/:id', protect, async (req, res) => {
  const device = await store.getDevice(req.params.id);
  if (!device || device.userId !== req.user.id) return res.status(404).json({ message: 'Device not found' });
  await store.deleteDevice(device.id);
  res.json({ message: 'Device unpaired', deviceId: device.id });
});

// Companion heartbeat: marks the device online and returns stop requests.
app.post('/api/devices/heartbeat', deviceAuth, async (req, res) => {
  await store.touchDevice(req.device, { battery: req.body?.battery });
  const [stopRequested, queued] = await Promise.all([
    store.listTasks({ deviceId: req.device.id, status: 'stop_requested', limit: 50 }),
    store.listTasks({ deviceId: req.device.id, status: 'queued', limit: 100 }),
  ]);
  res.json({
    ok: true, serverTime: new Date().toISOString(),
    queuedCount: queued.length,
    stopRequestedTaskIds: stopRequested.map((t) => t.id),
  });
});

// Create a task for one of the user's paired devices.
app.post('/api/devices/tasks', protect, async (req, res) => {
  const device = await store.getDevice(cleanText(req.body?.deviceId, 64));
  if (!device || device.userId !== req.user.id) return res.status(404).json({ message: 'Device not found. Pair the device first.' });
  const title = cleanText(req.body?.title, 140);
  const instruction = cleanText(req.body?.instruction || req.body?.prompt, 4000);
  let steps = sanitizeSteps(req.body?.steps);
  // v31: a bare instruction (chat/voice) is planned server-side into steps
  // with expect_text, so every client gets multi-step device control.
  if (!steps.length && instruction) steps = planDeviceCommand(instruction)?.steps || [];
  if (!title && !instruction && !steps.length) return res.status(400).json({ message: 'Describe the task first.' });
  const task = await store.createTask({
    id: newId(), userId: req.user.id, deviceId: device.id,
    title: title || instruction.slice(0, 140) || 'HARVOX task', instruction, steps,
    status: 'queued', result: '', error: '', screenshot: null,
    createdAt: Date.now(), startedAt: null, finishedAt: null,
  });
  res.status(201).json({ task: publicTask(task, device.name) });
});

// Task list. Website (user token): history newest first. Mobile companion
// (device token): claim queued tasks for this device and return them in the
// mobile shape (uppercase status, steps, epoch createdAt).
app.get('/api/devices/tasks', tasksAuth, async (req, res) => {
  if (req.isDeviceRequest) {
    await store.touchDevice(req.device);
    const claimed = [];
    // Claim up to 5 queued tasks per poll so one poll cannot drain the queue.
    for (let i = 0; i < 5; i += 1) {
      const task = await store.claimNextTask(req.device.id);
      if (!task) break;
      claimed.push({ ...task, status: 'queued' }); // client enum starts QUEUED
    }
    return res.json({ tasks: claimed.map(mobileTask) });
  }
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const deviceId = cleanText(req.query.deviceId, 64);
  const tasks = await store.listTasks({ userId: req.user.id, deviceId: deviceId || undefined, limit });
  return res.json({ tasks: tasks.map((t) => publicTask(t)) });
});

// Stop a task: queued tasks stop immediately; running tasks are flagged and
// the companion confirms via heartbeat/result (status stop_requested meanwhile).
app.post('/api/devices/tasks/:id/stop', protect, async (req, res) => {
  const task = await store.getTask(req.params.id);
  if (!task || task.userId !== req.user.id) return res.status(404).json({ message: 'Task not found' });
  if (task.status === 'queued') {
    task.status = 'stopped';
    task.finishedAt = Date.now();
  } else if (task.status === 'running') {
    task.status = 'stop_requested';
  } else if (task.status !== 'stop_requested') {
    // Terminal (completed/failed/stopped/paused): nothing left to stop.
    return res.status(409).json({ message: `Task is already ${task.status}.`, task: publicTask(task) });
  }
  await store.updateTask(task);
  res.json({ task: publicTask(task) });
});

// Companion claims the next queued task (marks it running). Laptop contract;
// ?wait= is accepted but answered immediately (serverless cannot long-poll).
app.get('/api/devices/tasks/next', deviceAuth, async (req, res) => {
  await store.touchDevice(req.device);
  const [task, stopRequested] = await Promise.all([
    store.claimNextTask(req.device.id),
    store.listTasks({ deviceId: req.device.id, status: 'stop_requested', limit: 50 }),
  ]);
  const next = task ? { ...publicTask(task, req.device.name), status: 'running' } : null;
  if (next) { const synth = mobileTask(task).steps; next.steps = (Array.isArray(next.steps) && next.steps.length ? next.steps : synth).map(laptopStep); }
  res.json({
    task: next,
    stopRequestedTaskIds: stopRequested.map((t) => t.id),
  });
});

// Companion reports progress/result, optionally with a screenshot.
// Accepts website/mobile/laptop shapes: status done->completed,
// blocked->failed; detail/log/screen folded into result;
// screenshot_base64 (+mime) converted to a data URL.
app.post('/api/devices/tasks/:id/result', deviceAuth, async (req, res) => {
  const task = await store.getTask(req.params.id);
  if (!task || task.deviceId !== req.device.id) return res.status(404).json({ message: 'Task not found for this device', error: 'Task not found for this device' });
  const rawStatus = cleanText(req.body?.status, 20).toLowerCase();
  const statusMap = {
    running: 'running', completed: 'completed', done: 'completed',
    failed: 'failed', blocked: 'failed', stopped: 'stopped',
    // Paused (sensitive screen / password field) is TERMINAL: the companion
    // has already stopped and will not resume this task. Mapping it to
    // 'running' left it running forever and the stale-lease requeue would
    // have rerun a sensitive task.
    paused: 'paused', paused_sensitive: 'paused',
    waiting_confirm: 'running', rejected: 'failed',
  };
  const status = statusMap[rawStatus];
  if (!status) {
    return res.status(400).json({ message: 'Status must be running, completed, failed, stopped, or paused.', error: 'Status must be running, completed, failed, stopped, or paused.' });
  }
  // Guards: a terminal task is never resurrected by a late/duplicate report
  // (same status again is an idempotent retry), and a progress report must
  // not cancel a user's stop request by flipping stop_requested -> running.
  if (TERMINAL_TASK_STATUSES.includes(task.status)) {
    if (status === task.status) return res.json({ ok: true, task: publicTask(task, req.device.name) });
    return res.status(409).json({
      message: `Task is already ${task.status}.`, error: `Task is already ${task.status}.`,
      task: publicTask(task, req.device.name),
    });
  }
  const keepStopRequested = task.status === 'stop_requested' && status === 'running';
  let screenshot = typeof req.body?.screenshot === 'string' ? req.body.screenshot : '';
  if (!screenshot && typeof req.body?.screenshot_base64 === 'string' && req.body.screenshot_base64) {
    const mime = cleanText(req.body?.screenshot_mime, 40) || 'image/jpeg';
    screenshot = `data:${mime};base64,${req.body.screenshot_base64}`;
  }
  if (screenshot) {
    if (!screenshot.startsWith('data:image/') || screenshot.length > MAX_SCREENSHOT_CHARS) {
      return res.status(413).json({ message: 'Screenshot must be an image data URL under ~1.8MB.', error: 'Screenshot must be an image data URL under ~1.8MB.' });
    }
    task.screenshot = screenshot;
  }
  task.status = keepStopRequested ? 'stop_requested' : status;
  const resultText = req.body?.result ?? req.body?.detail
    ?? (Array.isArray(req.body?.log) ? req.body.log.join('\n') : undefined)
    ?? (typeof req.body?.screen === 'string' ? req.body.screen : undefined);
  if (resultText !== undefined) task.result = cleanText(resultText, 8000);
  if (req.body?.error !== undefined) task.error = cleanText(req.body.error, 2000);
  if (status === 'failed' && !task.error && req.body?.failed_step !== undefined) {
    task.error = `Failed at step ${cleanText(req.body.failed_step, 20)}`;
  }
  // A running/progress report renews the 3-minute lease (startedAt is the
  // lease clock); terminal statuses stamp finishedAt.
  if (status === 'running') task.startedAt = Date.now();
  if (status !== 'running') task.finishedAt = Date.now();
  await store.updateTask(task);
  await store.touchDevice(req.device, screenshot
    ? { lastScreenshot: { dataUrl: screenshot, at: Date.now(), taskId: task.id } } : {});
  res.json({
    ok: true, task: publicTask(task, req.device.name),
    ...(keepStopRequested ? { stopRequested: true } : {}),
  });
});

// Companion sends a standalone screenshot (latest screen of the device).
app.post('/api/devices/screenshot', deviceAuth, async (req, res) => {
  let screenshot = typeof req.body?.screenshot === 'string' ? req.body.screenshot : '';
  if (!screenshot && typeof req.body?.screenshot_base64 === 'string' && req.body.screenshot_base64) {
    screenshot = `data:${cleanText(req.body?.screenshot_mime, 40) || 'image/jpeg'};base64,${req.body.screenshot_base64}`;
  }
  if (!screenshot.startsWith('data:image/') || screenshot.length > MAX_SCREENSHOT_CHARS) {
    return res.status(413).json({ message: 'Screenshot must be an image data URL under ~1.8MB.', error: 'Screenshot must be an image data URL under ~1.8MB.' });
  }
  await store.touchDevice(req.device, {
    lastScreenshot: { dataUrl: screenshot, at: Date.now(), taskId: cleanText(req.body?.taskId, 64) || null },
  });
  res.status(201).json({ ok: true, receivedAt: new Date().toISOString() });
});

// Signed-in user fetches the latest screenshot of one of their devices.
app.get('/api/devices/:id/screenshot', protect, async (req, res) => {
  const device = await store.getDevice(req.params.id);
  if (!device || device.userId !== req.user.id) return res.status(404).json({ message: 'Device not found' });
  if (!device.lastScreenshot) return res.status(404).json({ message: 'No screenshot received from this device yet.' });
  res.json({
    screenshot: device.lastScreenshot.dataUrl,
    receivedAt: toIso(device.lastScreenshot.at),
    taskId: device.lastScreenshot.taskId || null,
  });
});

// Laptop vision fallback: locate a UI element in a screenshot via Groq vision
// (server-side key; the companion never holds an AI key). Returns normalized
// 0-1000 coordinates, or { found: false } when the model cannot locate it.
const visionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { message: 'Too many vision requests, please try again later.', error: 'Too many vision requests' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.post('/api/devices/vision/locate', visionLimiter, deviceAuth, async (req, res) => {
  const imageBase64 = typeof req.body?.image_base64 === 'string' ? req.body.image_base64 : '';
  const target = cleanText(req.body?.target, 300);
  if (!imageBase64 || imageBase64.length > MAX_SCREENSHOT_CHARS) {
    return res.status(400).json({ found: false, message: 'Send image_base64 (JPEG/PNG under ~1.8MB).', error: 'image_base64 required' });
  }
  if (!target) return res.status(400).json({ found: false, message: 'Describe the target element.', error: 'target required' });
  if (!process.env.GROQ_API_KEY && !process.env.CEREBRAS_API_KEY) {
    return res.status(503).json({ found: false, message: 'Vision is not configured on the server.', error: 'Vision not configured' });
  }
  await store.touchDevice(req.device);
  const mime = cleanText(req.body?.image_mime, 40) || 'image/jpeg';
  const model = (process.env.GROQ_VISION_MODEL && !process.env.GROQ_VISION_MODEL.includes('llama-4-scout') ? process.env.GROQ_VISION_MODEL : 'qwen/qwen3.8-27b');
  try {
    const visionProviders = [
      process.env.GROQ_API_KEY && { url: 'https://api.groq.com/openai/v1/chat/completions', key: process.env.GROQ_API_KEY, model },
      process.env.CEREBRAS_API_KEY && { url: 'https://api.cerebras.ai/v1/chat/completions', key: process.env.CEREBRAS_API_KEY, model: 'qwen-3.8-27b' },
    ].filter(Boolean);
    let upstream = null; let data = {};
    for (const vp of visionProviders) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    upstream = await fetch(vp.url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${vp.key}`,
      },
      body: JSON.stringify({
        model: vp.model,
        temperature: 0,
        max_tokens: 200,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: `Locate this UI element in the screenshot: "${target}". Reply with ONLY JSON: {"found":true,"x":<0-1000>,"y":<0-1000>} where x,y is the center of the element normalized to 0-1000 across the image width/height. If it is not visible reply {"found":false}.` },
            { type: 'image_url', image_url: { url: `data:${mime};base64,${imageBase64}` } },
          ],
        }],
      }),
    }).finally(() => clearTimeout(timer));
    data = await upstream.clone().json().catch(() => ({}));
    if (upstream.ok && data?.choices?.[0]?.message?.content) break;
    }
    if (!upstream?.ok) {
      return res.status(502).json({ found: false, message: 'Vision provider error. Try again.', error: `Vision provider HTTP ${upstream?.status || 0}` });
    }
    const text = data?.choices?.[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : null;
    if (!parsed?.found || !Number.isFinite(parsed.x) || !Number.isFinite(parsed.y)) {
      return res.json({ found: false });
    }
    return res.json({
      found: true,
      x: Math.max(0, Math.min(1000, Math.round(parsed.x))),
      y: Math.max(0, Math.min(1000, Math.round(parsed.y))),
    });
  } catch (err) {
    return res.status(502).json({ found: false, message: 'Vision request failed. Try again.', error: err.name === 'AbortError' ? 'Vision timed out' : 'Vision request failed' });
  }
});

// ── Static Client (Production) ─────────────────────────────────────────────────
if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const distPath = path.join(path.resolve(), 'client/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// ── WebSocket / Socket.IO & Listen (Only outside Vercel Serverless) ─────────────
const httpServer = http.createServer(app);

if (!process.env.VERCEL) {
  // node-pty and Socket.IO terminal sessions require a persistent process.
  // Do not import them in Vercel's serverless runtime.
  const { initializeTerminalSocket } = await import('./socket/terminalSocket.js');
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (corsWildcard || !origin) return callback(null, true);
        if (origin === 'https://harvox-ai-2.vercel.app') return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    },
  });

  initializeTerminalSocket(io);

  startServer().then(() => {
    httpServer.listen(PORT, () => {
      console.log(`🚀 HARVOX AI server running on port ${PORT}`);
      if (!isAIConfigured()) {
        console.warn('⚠️  Warning: GROQ_API_KEY not set — AI features will fail');
      }
    });

    httpServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use.`);
        process.exit(1);
      } else {
        throw err;
      }
    });
  });

  process.on('uncaughtException', (err) => {
    if (
      err.message &&
      (err.message.includes('AttachConsole') ||
        err.message.includes('conpty') ||
        err.message.includes('forEach'))
    ) {
      console.warn('[PTY] Caught node-pty Windows error (non-fatal):', err.message);
    } else {
      console.error('[FATAL] Uncaught exception:', err);
      process.exit(1);
    }
  });
} else {
  // In Vercel serverless functions, only connect DB and trigger seed
  startServer();
}

export default app;
