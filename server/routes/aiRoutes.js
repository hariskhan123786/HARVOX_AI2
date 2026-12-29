import express from 'express';
import {
  chatAI,
  generateCode,
  debugCode,
  explainCode,
  generateProject,
  analyzeFile,
  getAIMetrics,
  transcribeSpeech,
  speakText,
  getVoicesList,
  getAIOptions,
} from '../controllers/aiController.js';
import { supabase } from '../config/supabase.js';
import { incrementUsage } from '../services/usageService.js';
import { protect } from '../middleware/auth.js';
import { checkUsageLimit } from '../middleware/usageLimit.js';
import { upload, uploadAudio } from '../middleware/upload.js';
import { requirePro, checkSubscriptionQuota } from '../middleware/subscription.js';
import rateLimit from 'express-rate-limit';
import { chat as providerChat } from '../services/aiProviderManager.js';

const router = express.Router();


// Hard timeout for a provider call. The provider manager has no abort signal,
// so race it: the HTTP response is never held longer than `ms`.
const withTimeout = (promise, ms) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('Provider call timed out');
      err.code = 'PROVIDER_TIMEOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

// ── Public demo chat (no login): chat only, cheap model, strict limits ──
// 3 questions per IP per day in-memory + rate limiter. No tools/files/terminal.
// A question is only counted when an answer actually comes back: the slot is
// reserved up front (so parallel calls cannot overshoot) and released on
// timeout/failure. Whole request has a ~12s deadline, split across a cheap
// primary model and one cheap fallback when its key is configured.
const demoDaily = new Map();
const DEMO_DEADLINE_MS = 12000;
const demoLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Demo limit reached. Please sign up free to continue.' } });
router.post('/demo', demoLimiter, async (req, res) => {
  const message = String(req.body?.message || '').trim().slice(0, 500);
  if (!message) return res.status(400).json({ message: 'Message is required.' });
  const day = new Date().toISOString().slice(0, 10);
  const key = `${req.ip}:${day}`;
  const used = demoDaily.get(key) || 0;
  if (used >= 3) return res.status(429).json({ message: 'You have used your 3 free demo questions. Create a free account to continue.', remaining: 0 });
  demoDaily.set(key, used + 1); // reserve; released below if no answer arrives

  const attempts = [
    process.env.GROQ_API_KEY && { provider: 'groq', model: 'llama-3.1-8b-instant' },
    process.env.GEMINI_API_KEY && { provider: 'gemini', model: 'gemini-1.5-flash' },
    process.env.CEREBRAS_API_KEY && { provider: 'cerebras', model: 'gpt-oss-120b' },
  ].filter(Boolean);
  if (!attempts.length) attempts.push({ provider: 'groq', model: 'llama-3.1-8b-instant' });

  const startedAt = Date.now();
  let lastError = null;
  for (let i = 0; i < attempts.length; i++) {
    const remainingMs = DEMO_DEADLINE_MS - (Date.now() - startedAt);
    if (remainingMs <= 500) break;
    // Leave room for the fallback instead of letting the primary eat it all.
    const budgetMs = i < attempts.length - 1 ? Math.min(8000, remainingMs) : remainingMs;
    try {
      const result = await withTimeout(providerChat({
        messages: [{ role: 'user', content: message }],
        systemPrompt: 'You are HARVOX demo assistant. Answer briefly and helpfully in the user language. No tools, no file or terminal access.',
        provider: attempts[i].provider, model: attempts[i].model, max_tokens: 400, temperature: 0.6,
      }), budgetMs);
      const reply = String(result.text || result.content || '').trim();
      if (!reply) throw new Error('Empty demo reply');
      return res.json({
        reply,
        remaining: 3 - (used + 1),
        model: result.model || attempts[i].model,
        provider: result.provider || attempts[i].provider,
        ms: Date.now() - startedAt,
      });
    } catch (e) { lastError = e; }
  }

  demoDaily.set(key, used); // no answer -> the free question is not used up
  const timedOut = lastError?.code === 'PROVIDER_TIMEOUT';
  return res.status(timedOut ? 504 : 502).json({
    message: timedOut
      ? 'The demo took too long to respond. Your free question was not used, please try again.'
      : 'The demo is not available right now. Your free question was not used, please try again shortly.',
    code: timedOut ? 'DEMO_TIMEOUT' : 'DEMO_UNAVAILABLE',
    remaining: 3 - used,
    ms: Date.now() - startedAt,
  });
});

router.use(protect);
router.use(checkUsageLimit);

router.get('/metrics', getAIMetrics);
router.post('/chat', checkSubscriptionQuota('chats'), chatAI);
router.post('/generate-code', checkSubscriptionQuota('codeGen'), generateCode);
router.post('/debug', checkSubscriptionQuota('chats'), debugCode);
router.post('/explain', checkSubscriptionQuota('chats'), explainCode);
router.post('/project', requirePro, generateProject);
router.post('/analyze-file', upload.single('file'), checkSubscriptionQuota('uploads'), analyzeFile);

// ── Document chat: follow-up Q&A on the document already analyzed above ──
// Reuses the extracted text returned by /analyze-file (no re-upload, no new
// storage). Same quota treatment as a normal chat message.
router.post('/document-chat', checkSubscriptionQuota('chats'), async (req, res) => {
  try {
    const question = String(req.body?.question || '').trim().slice(0, 1000);
    const documentText = String(req.body?.documentText || '').trim();
    if (!question) return res.status(400).json({ message: 'Question is required.' });
    if (!documentText) return res.status(400).json({ message: 'Analyze a document first, then ask questions about it.' });
    const history = (Array.isArray(req.body?.history) ? req.body.history : [])
      .filter(m => (m?.role === 'user' || m?.role === 'assistant') && String(m?.content || '').trim())
      .slice(-6)
      .map(m => ({ role: m.role, content: String(m.content).slice(0, 2000) }));

    // Honor only the quota middleware's own free-model reroute, not client picks.
    const rerouted = req.body?.model === 'openrouter/free' ? req.body : {};
    const aiOptions = await getAIOptions(req.user._id, rerouted.provider || null, rerouted.model || null);

    const startedAt = Date.now();
    const result = await withTimeout(providerChat({
      userId: req.user._id,
      messages: [
        ...history,
        { role: 'user', content: `Document content:\n\n${documentText.slice(0, 12000)}\n\nQuestion: ${question}` },
      ],
      systemPrompt: 'You answer questions about the document the user uploaded. Use only the document content provided; if the answer is not in the document, say so plainly instead of guessing. Use markdown formatting for clarity.',
      provider: aiOptions.provider,
      model: aiOptions.model,
      temperature: aiOptions.temperature,
      max_tokens: aiOptions.max_tokens,
      apiKeys: aiOptions.apiKeys,
    }), 60000);
    const reply = String(result.text || result.content || '').trim();
    if (!reply) return res.status(502).json({ message: 'The model did not return an answer. Please try again.' });
    try { await incrementUsage(req.user._id, 'chats'); } catch { /* answer still delivered */ }
    res.json({ reply, model: result.model || aiOptions.model, provider: result.provider || aiOptions.provider, ms: Date.now() - startedAt });
  } catch (e) {
    if (e?.code === 'PROVIDER_TIMEOUT') {
      return res.status(504).json({ message: 'The document answer took too long. Please try again.', code: 'DOCUMENT_CHAT_TIMEOUT' });
    }
    res.status(502).json({ message: 'Document chat is not available right now. Please try again shortly.' });
  }
});

// ── Model speed badge data: real measured latency from ai_call_logs only ──
// Same log table /metrics aggregates. No samples -> empty list, never a
// made-up speed number.
router.get('/model-speed', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ai_call_logs')
      .select('provider, model, latency_ms, created_at')
      .eq('user_id', req.user._id)
      .eq('status', 'success')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    const byModel = new Map();
    for (const log of data || []) {
      const ms = Number(log.latency_ms);
      if (!log.model || !Number.isFinite(ms) || ms <= 0) continue;
      const id = `${log.provider || ''}:${log.model}`;
      const entry = byModel.get(id) || {
        provider: log.provider || '', model: log.model,
        samples: 0, totalMs: 0, lastMs: ms, lastAt: log.created_at,
      };
      entry.samples += 1;
      entry.totalMs += ms;
      byModel.set(id, entry);
    }
    const models = [...byModel.values()]
      .map(({ totalMs, ...m }) => ({ ...m, avgMs: Math.round(totalMs / m.samples) }))
      .sort((a, b) => a.avgMs - b.avgMs);
    res.json({ models, source: 'ai_call_logs' });
  } catch (e) {
    res.json({ models: [], source: 'ai_call_logs', note: 'No measured speed data available yet.' });
  }
});


// ── Two-model comparison: same question, two answers side by side ──
router.post('/compare', checkSubscriptionQuota('chats'), async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim().slice(0, 2000);
    if (!message) return res.status(400).json({ message: 'Message is required.' });
    const picks = [
      { provider: 'groq', model: 'openai/gpt-oss-120b', label: 'Groq · GPT-OSS 120B' },
      { provider: 'cerebras', model: 'gpt-oss-120b', label: 'Cerebras · GPT-OSS 120B' },
    ];
    const answers = await Promise.all(picks.map(async (pick) => {
      const t0 = Date.now();
      try {
        const r = await providerChat({ userId: req.user?._id, messages: [{ role: 'user', content: message }],
          systemPrompt: 'Answer clearly and concisely.', provider: pick.provider, model: pick.model, max_tokens: 900 });
        return { ...pick, text: r.text || r.content || '', ms: Date.now() - t0, ok: true };
      } catch (e) { return { ...pick, text: 'This model did not return an answer. Please review the other response.', ms: Date.now() - t0, ok: false }; }
    }));
    res.json({ answers });
  } catch (e) { res.status(500).json({ message: 'Comparison failed.' }); }
});

// ── Web search with sources (no extra key: DuckDuckGo instant + Wikipedia) ──
router.post('/web-search', checkSubscriptionQuota('chats'), async (req, res) => {
  try {
    const q = String(req.body?.query || '').trim().slice(0, 200);
    if (!q) return res.status(400).json({ message: 'Query is required.' });
    const sources = [];
    try {
      const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`);
      const d = await r.json();
      if (d.AbstractText) sources.push({ title: d.Heading || q, snippet: d.AbstractText, url: d.AbstractURL || '' });
      (d.RelatedTopics || []).flatMap(t => t.Topics || [t]).slice(0, 5).forEach(t => {
        if (t.Text && t.FirstURL) sources.push({ title: t.Text.slice(0, 80), snippet: t.Text, url: t.FirstURL });
      });
    } catch {}
    try {
      const r = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=5`);
      const d = await r.json();
      (d.query?.search || []).forEach(x => sources.push({
        title: x.title, snippet: String(x.snippet || '').replace(/<[^>]+>/g, ''),
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(x.title.replace(/ /g, '_'))}` }));
    } catch {}
    if (!sources.length) return res.json({ sources: [], note: 'No sources found. Try rephrasing your question.' });
    const context = sources.map((x, i) => `[${i + 1}] ${x.title}: ${x.snippet}`).join('\n');
    let answer = '';
    try {
      const r = await providerChat({ userId: req.user?._id, messages: [{ role: 'user', content: `Question: ${q}\n\nSources:\n${context}\n\nAnswer using only these sources and cite like [1].` }],
        systemPrompt: 'Answer with citations.', provider: 'groq', model: 'llama-3.1-8b-instant', max_tokens: 700 });
      answer = r.text || r.content || '';
    } catch {}
    res.json({ answer, sources: sources.slice(0, 8) });
  } catch (e) { res.status(500).json({ message: 'Web search failed.' }); }
});

// ── Image generation via existing Gemini key (no new key) ──
router.post('/image', checkSubscriptionQuota('chats'), async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').trim().slice(0, 500);
    if (!prompt) return res.status(400).json({ message: 'Prompt is required.' });
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(503).json({ message: 'Image generation is not configured on the server yet.' });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-preview-image-generation:generateContent?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
    });
    const d = await r.json();
    const part = d.candidates?.[0]?.content?.parts?.find(x => x.inlineData?.data);
    if (!part) return res.status(502).json({ message: 'The image could not be generated. Text chat is still available.' });
    res.json({ image: `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}` });
  } catch (e) { res.status(502).json({ message: 'Image generation failed.' }); }
});

// ─── Phase 13.6 & 15: Voice Pipeline ──────────────────────────────────────────
router.get('/voice/voices', getVoicesList);
router.post('/voice/stt', uploadAudio.single('file'), checkSubscriptionQuota('uploads'), transcribeSpeech);
router.post('/voice/tts', speakText);

export default router;
