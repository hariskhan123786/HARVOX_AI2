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
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { checkUsageLimit } from '../middleware/usageLimit.js';
import { upload, uploadAudio } from '../middleware/upload.js';
import { requirePro, checkSubscriptionQuota } from '../middleware/subscription.js';
import rateLimit from 'express-rate-limit';
import { chat as providerChat } from '../services/aiProviderManager.js';

const router = express.Router();


// ── Public demo chat (no login): chat only, cheap model, strict limits ──
// 3 questions per IP per day in-memory + rate limiter. No tools/files/terminal.
const demoDaily = new Map();
const demoLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Demo limit reached. Please sign up free to continue.' } });
router.post('/demo', demoLimiter, async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim().slice(0, 500);
    if (!message) return res.status(400).json({ message: 'Message is required.' });
    const day = new Date().toISOString().slice(0, 10);
    const key = `${req.ip}:${day}`;
    const used = demoDaily.get(key) || 0;
    if (used >= 3) return res.status(429).json({ message: 'You have used your 3 free demo questions. Create a free account to continue.', remaining: 0 });
    demoDaily.set(key, used + 1);
    const result = await providerChat({
      messages: [{ role: 'user', content: message }],
      systemPrompt: 'You are HARVOX demo assistant. Answer briefly and helpfully in the user language. No tools, no file or terminal access.',
      provider: 'groq', model: 'llama-3.1-8b-instant', max_tokens: 400, temperature: 0.6,
    });
    res.json({ reply: result.text || result.content || '', remaining: 2 - used, model: 'llama-3.1-8b-instant' });
  } catch (e) { res.status(502).json({ message: 'The demo is not available right now. Create a free account to keep chatting.' }); }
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
