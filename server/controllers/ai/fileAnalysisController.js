import { PROMPTS } from '../../config/prompts.js';
import * as aiProviderManager from '../../services/aiProviderManager.js';
import { incrementUsage } from '../../services/usageService.js';
import { getAIOptions } from './chatController.js';
import { supabase } from '../../config/supabase.js';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import path from 'path';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const VISION_TIMEOUT_MS = 55000;

// Image branch: OCR + describe via vision. Groq shut down llama-4-scout
// (404), so use qwen/qwen3.8-27b on Groq, falling back to qwen-3.8-27b on
// Cerebras. The OCR/description becomes extractedText
// so document-chat follow-ups work on images too; the analysis section
// answers the requested action/question in the same single call.
async function analyzeImageWithVision({ buffer, mimetype, action, question }) {
  const envModel = process.env.GROQ_VISION_MODEL;
  const providers = [
    process.env.GROQ_API_KEY && {
      name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: envModel && !envModel.includes('llama-4-scout') ? envModel : 'qwen/qwen3.8-27b',
    },
    process.env.CEREBRAS_API_KEY && {
      name: 'Cerebras', url: 'https://api.cerebras.ai/v1/chat/completions',
      key: process.env.CEREBRAS_API_KEY, model: 'qwen-3.8-27b',
    },
  ].filter(Boolean);
  if (!providers.length) {
    const err = new Error('Image analysis is not configured on the server.');
    err.status = 503; throw err;
  }
  const task = action === 'notes'
    ? 'Generate study notes from this image.'
    : action === 'question' && question
      ? `Answer this question about the image: ${question}`
      : 'Summarize and analyze this image.';
  const prompt = [
    'Look at this image carefully and reply in exactly these three sections:',
    '---EXTRACTED TEXT---',
    'Transcribe ALL visible text exactly (OCR), preserving line breaks. If there is no text, write "(no text in image)".',
    '---DESCRIPTION---',
    'Describe the image in detail: subject, layout, charts/tables and their values, colors, and anything important.',
    '---ANALYSIS---', task,
  ].join('\n');
  const dataUrl = `data:${mimetype};base64,${buffer.toString('base64')}`;
  let text = ''; let lastStatus = 0;
  for (const provider of providers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), VISION_TIMEOUT_MS);
    try {
      const upstream = await fetch(provider.url, {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` },
        body: JSON.stringify({
          model: provider.model, temperature: 0.2, max_tokens: 2000,
          messages: [{ role: 'user', content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: dataUrl } },
          ] }],
        }),
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) { lastStatus = upstream.status; console.warn(`[Vision] ${provider.name} HTTP ${upstream.status}`); continue; }
      text = String(data?.choices?.[0]?.message?.content || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (text) break;
    } catch (e) {
      console.warn(`[Vision] ${provider.name} failed:`, e?.name || e?.message);
    } finally { clearTimeout(timer); }
  }
  if (!text) {
    const err = new Error('Image analysis is busy right now. Please try again in a minute.');
    err.status = 502; throw err;
  }

  const section = (name, next) => {
    const re = new RegExp(`---${name}---\\s*([\\s\\S]*?)${next ? `(?=---${next}---)` : '$'}`);
    return (text.match(re)?.[1] || '').trim();
  };
  const ocr = section('EXTRACTED TEXT', 'DESCRIPTION');
  const description = section('DESCRIPTION', 'ANALYSIS');
  const analysis = section('ANALYSIS', null);
  const extractedText = [ocr, description && `Image description: ${description}`]
    .filter(Boolean).join('\n\n') || text;
  return { extractedText, analysis: analysis || text };
}

// Legacy .doc (OLE binary): mammoth only reads .docx. Best-effort extract
// readable text runs (UTF-16LE first, then Latin-1) instead of feeding raw
// binary garbage to the model.
function extractLegacyDocText(buffer) {
  const runs = (decoded) => (decoded.match(/[\x20-\x7E\u00A0-\u024F\r\n\t]{4,}/g) || [])
    .map((r) => r.trim())
    .filter((r) => /[A-Za-z]{3,}/.test(r));
  const utf16 = runs(buffer.toString('utf16le')).join('\n');
  if (utf16.replace(/\s/g, '').length >= 40) return utf16;
  const latin = runs(buffer.toString('latin1')).join('\n');
  return latin.replace(/\s/g, '').length > utf16.replace(/\s/g, '').length ? latin : utf16;
}

export const analyzeFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const buffer = req.file.buffer; // multer.memoryStorage()
    let extractedText = '';
    let analysis = '';
    const ext = path.extname(req.file.originalname).toLowerCase();
    const { action, question } = req.body || {};
    const isImage = String(req.file.mimetype || '').startsWith('image/') || IMAGE_EXTS.has(ext);

    if (isImage) {
      const mime = String(req.file.mimetype || '').startsWith('image/')
        ? req.file.mimetype
        : { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }[ext] || 'image/png';
      ({ extractedText, analysis } = await analyzeImageWithVision({
        buffer, mimetype: mime, action, question,
      }));
    } else if (ext === '.pdf') {
      const data = await pdfParse(buffer);
      extractedText = data.text;
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (ext === '.doc') {
      extractedText = extractLegacyDocText(buffer);
      if (extractedText.replace(/\s/g, '').length < 40) {
        return res.status(422).json({
          message: 'Could not read text from this .doc file. Please save it as .docx or PDF and upload again.',
        });
      }
    } else {
      // .txt/.csv/.md/.json/.xml/.html/.css/.js and friends: plain text.
      extractedText = buffer.toString('utf-8');
    }

    if (!isImage) {
      if (!extractedText.trim()) {
        return res.status(422).json({
          message: 'No readable text could be extracted from this file. If it is a scanned PDF, upload a page image instead.',
        });
      }
      let userPrompt = `Document content:\n\n${extractedText.slice(0, 12000)}`;
      if (action === 'summarize') {
        userPrompt = `Summarize this document:\n\n${extractedText.slice(0, 12000)}`;
      } else if (action === 'notes') {
        userPrompt = `Generate study notes from this document:\n\n${extractedText.slice(0, 12000)}`;
      } else if (action === 'question' && question) {
        userPrompt = `Based on this document, answer: ${question}\n\nDocument:\n${extractedText.slice(0, 12000)}`;
      }

      const aiOptions = await getAIOptions(req.user._id);

      const result = await aiProviderManager.chat({
        userId: req.user._id,
        messages: [{ role: 'user', content: userPrompt }],
        systemPrompt: PROMPTS.FILE_ANALYZER,
        provider: aiOptions.provider,
        model: aiOptions.model,
        temperature: aiOptions.temperature,
        max_tokens: aiOptions.max_tokens,
        stream: false,
        apiKeys: aiOptions.apiKeys,
      });
      analysis = result.text;
    }

    // Save file record in Supabase
    const { data: fileRecord, error: insertErr } = await supabase
      .from('uploaded_files')
      .insert({
        user_id: req.user._id,
        file_name: req.file.originalname,
        file_url: '',
        mime_type: req.file.mimetype,
        analysis,
        extracted_text: extractedText.slice(0, 5000),
      })
      .select('*')
      .single();

    if (insertErr) throw insertErr;

    await incrementUsage(req.user._id, 'files');

    res.json({
      file: {
        _id: fileRecord.id,
        fileName: fileRecord.file_name,
        fileUrl: fileRecord.file_url,
        mimeType: fileRecord.mime_type,
        analysis: fileRecord.analysis,
        extractedText: fileRecord.extracted_text,
        createdAt: fileRecord.created_at,
      },
      analysis,
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};
