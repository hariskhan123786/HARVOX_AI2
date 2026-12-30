/**
 * HARVOX AI — Voice & Speech Service (Phase 13.6 + Phase 15 Upgrade)
 *
 * Exposes Speech-to-Text (STT) using Whisper-large-v3 via Groq API
 * and handles Text-to-Speech (TTS) configuration for English, Hindi, and Urdu voices via ElevenLabs and CVoice AI.
 */

import fs from 'fs';
import { File } from 'node:buffer';
import Groq from 'groq-sdk';
import { getAIOptions } from '../controllers/ai/chatController.js';
import { supabase } from '../config/supabase.js';

export const ELEVENLABS_VOICE_CATALOG = [
  // ── Female Hindi Voices (Default category for new users) ──────────────────────
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Hindi Female Premium (Priya)', category: 'hindi_female', gender: 'F', language: 'hi', isDefault: true },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Hindi Female 1 (Rachel)',       category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Hindi Female 2 (Sarah)',        category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false },
  { id: 'XB0fDUnUDz4sSJJ5qy5z', name: 'Hindi Female 3 (Charlotte)',    category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false },

  // ── Male Hindi Voices ──────────────────────────────────────────────────────────
  { id: 'pNInz6obpgfrhhF2E4DY', name: 'Hindi Male 1 (Adam)',           category: 'hindi_male',   gender: 'M', language: 'hi', isDefault: false },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Hindi Male 2 (Antoni)',         category: 'hindi_male',   gender: 'M', language: 'hi', isDefault: false },
  { id: 'onwF48T1CtxCmqQRPOHJ', name: 'Hindi Male 3 (Daniel)',         category: 'hindi_male',   gender: 'M', language: 'hi', isDefault: false },

  // ── Urdu Voices ────────────────────────────────────────────────────────────────
  { id: 'ohvvU75FpBEB8fdaLOMh', name: 'Female Urdu Voice 1',          category: 'urdu',         gender: 'F', language: 'ur', isDefault: false },
  { id: 'VG7gYikNQ71LJ52W9fAD', name: 'Female Urdu Voice 2 (Priya)',   category: 'urdu',         gender: 'F', language: 'ur', isDefault: false },
  { id: 'CYZATuZ1tjgW8es1QfPG', name: 'Male Urdu Voice',              category: 'urdu',         gender: 'M', language: 'ur', isDefault: false },

  // ── English Voices ─────────────────────────────────────────────────────────────
  { id: 'Lcfc5ZowlhAlwG5vBb22', name: 'English Female (Emily)',       category: 'english',      gender: 'F', language: 'en', isDefault: false },
  { id: 'IKne3meq5aKbA1x0m7Ed', name: 'English Male (Charlie)',        category: 'english',      gender: 'M', language: 'en', isDefault: false },
];

export const CVOICE_VOICE_CATALOG = [
  // ── Hindi Female Voices (Default for CVoice) ──────────────────────────────────
  { id: 'hi-IN-neural-female-1', name: 'Priya (Hindi Female)', category: 'hindi_female', gender: 'F', language: 'hi', isDefault: true, quality: 'high' },
  { id: 'hi-IN-neural-female-2', name: 'Ananya (Hindi Female)', category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false, quality: 'high' },
  { id: 'hi-IN-neural-female-3', name: 'Kavya (Hindi Female)', category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false, quality: 'high' },
  { id: 'hi-IN-standard-female', name: 'Maya (Hindi Female)', category: 'hindi_female', gender: 'F', language: 'hi', isDefault: false, quality: 'medium' },

  // ── Hindi Male Voices ──────────────────────────────────────────────────────────
  { id: 'hi-IN-neural-male-1', name: 'Arjun (Hindi Male)', category: 'hindi_male', gender: 'M', language: 'hi', isDefault: false, quality: 'high' },
  { id: 'hi-IN-neural-male-2', name: 'Rohan (Hindi Male)', category: 'hindi_male', gender: 'M', language: 'hi', isDefault: false, quality: 'high' },
  { id: 'hi-IN-standard-male', name: 'Raj (Hindi Male)', category: 'hindi_male', gender: 'M', language: 'hi', isDefault: false, quality: 'medium' },

  // ── Urdu Voices ────────────────────────────────────────────────────────────────
  { id: 'ur-PK-neural-female-1', name: 'Fatima (Urdu Female)', category: 'urdu', gender: 'F', language: 'ur', isDefault: false, quality: 'high' },
  { id: 'ur-PK-neural-female-2', name: 'Zara (Urdu Female)', category: 'urdu', gender: 'F', language: 'ur', isDefault: false, quality: 'high' },
  { id: 'ur-PK-standard-female', name: 'Ayesha (Urdu Female)', category: 'urdu', gender: 'F', language: 'ur', isDefault: false, quality: 'medium' },
  { id: 'ur-PK-neural-male', name: 'Hassan (Urdu Male)', category: 'urdu', gender: 'M', language: 'ur', isDefault: false, quality: 'high' },
  { id: 'ur-PK-standard-male', name: 'Ahmed (Urdu Male)', category: 'urdu', gender: 'M', language: 'ur', isDefault: false, quality: 'medium' },

  // ── English Voices ─────────────────────────────────────────────────────────────
  { id: 'en-US-neural-female-1', name: 'Sophia (English Female)', category: 'english', gender: 'F', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-US-neural-female-2', name: 'Emma (English Female)', category: 'english', gender: 'F', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-US-neural-male-1', name: 'James (English Male)', category: 'english', gender: 'M', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-US-neural-male-2', name: 'Michael (English Male)', category: 'english', gender: 'M', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-GB-neural-female', name: 'Olivia (British Female)', category: 'english', gender: 'F', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-GB-neural-male', name: 'Oliver (British Male)', category: 'english', gender: 'M', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-AU-neural-female', name: 'Isabella (Australian Female)', category: 'english', gender: 'F', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-AU-neural-male', name: 'William (Australian Male)', category: 'english', gender: 'M', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-IN-neural-female', name: 'Aarti (Indian English Female)', category: 'english', gender: 'F', language: 'en', isDefault: false, quality: 'high' },
  { id: 'en-IN-neural-male', name: 'Ravi (Indian English Male)', category: 'english', gender: 'M', language: 'en', isDefault: false, quality: 'high' },
];

export const DEFAULT_VOICE_ID = 'harvox:emma'; // Emma Multilingual — Haris-approved basic/default voice
export const DEFAULT_CVOICE_ID = 'hi-IN-neural-female-1'; // Priya (Hindi Female)

// Haris-approved voice menu (2026-12-30): Emma is the basic/default voice
// used most of the time; Kokoro Beta is the second recommended voice.
// Users can change to any English/Urdu option below in Voice settings.
export const HARVOX_VOICE_CATALOG = [
  { id: 'harvox:emma', name: 'Emma — Recommended (Default)', category: 'recommended', gender: 'F', language: 'ur/en', provider: 'edge-neural', isDefault: true },
  { id: 'harvox:kokoro-beta', name: 'Kokoro Beta — Recommended Urdu', category: 'recommended', gender: 'F', language: 'ur/hi', provider: 'kokoro-browser', isDefault: false },
  { id: 'harvox:kokoro-alpha', name: 'Kokoro Alpha — Urdu', category: 'urdu', gender: 'F', language: 'ur/hi', provider: 'kokoro-browser', isDefault: false },
  { id: 'harvox:neerja', name: 'Neerja — Roman Urdu', category: 'urdu', gender: 'F', language: 'ur/en', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:swara', name: 'Swara — Hindi/Urdu', category: 'urdu', gender: 'F', language: 'hi', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:gul', name: 'Gul — Urdu', category: 'urdu', gender: 'F', language: 'ur', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:uzma', name: 'Uzma — Urdu (Pakistan)', category: 'urdu', gender: 'F', language: 'ur', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:gemini-aoede', name: 'Aoede — Natural Urdu (Gemini)', category: 'urdu', gender: 'F', language: 'ur/en', provider: 'gemini-tts', isDefault: false },
  { id: 'harvox:gemini-kore', name: 'Kore — Natural Urdu (Gemini)', category: 'urdu', gender: 'F', language: 'ur/en', provider: 'gemini-tts', isDefault: false },
  { id: 'harvox:ava', name: 'Ava — English', category: 'english', gender: 'F', language: 'en/ur', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:aria', name: 'Aria — English', category: 'english', gender: 'F', language: 'en', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:jenny', name: 'Jenny — English', category: 'english', gender: 'F', language: 'en', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:andrew', name: 'Andrew — English Male', category: 'english', gender: 'M', language: 'en/ur', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:christopher', name: 'Christopher — English Male', category: 'english', gender: 'M', language: 'en', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:asad', name: 'Asad — Urdu Male', category: 'urdu', gender: 'M', language: 'ur', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:prabhat', name: 'Prabhat — Roman Urdu Male', category: 'urdu', gender: 'M', language: 'ur/en', provider: 'edge-neural', isDefault: false },
  { id: 'harvox:madhur', name: 'Madhur — Hindi Male', category: 'urdu', gender: 'M', language: 'hi', provider: 'edge-neural', isDefault: false },
];
const EDGE_VOICE_BY_ID = {
  'harvox:emma': 'en-US-EmmaMultilingualNeural',
  'harvox:ava': 'en-US-AvaMultilingualNeural',
  'harvox:aria': 'en-US-AriaNeural',
  'harvox:jenny': 'en-US-JennyNeural',
  'harvox:neerja': 'en-IN-NeerjaExpressiveNeural',
  'harvox:swara': 'hi-IN-SwaraNeural',
  'harvox:gul': 'ur-IN-GulNeural',
  'harvox:uzma': 'ur-PK-UzmaNeural',
  'harvox:andrew': 'en-US-AndrewMultilingualNeural',
  'harvox:christopher': 'en-US-ChristopherNeural',
  'harvox:asad': 'ur-PK-AsadNeural',
  'harvox:prabhat': 'en-IN-PrabhatNeural',
  'harvox:madhur': 'hi-IN-MadhurNeural',
  // Kokoro runs in the browser; if it cannot, Emma is the safe fallback.
  'harvox:kokoro-beta': 'en-US-EmmaMultilingualNeural',
  'harvox:kokoro-alpha': 'en-US-EmmaMultilingualNeural',
};

/**
 * Transcribe an audio file using Groq's Whisper-large-v3 model.
 * Handles English, Urdu, and bilingual code-switching automatically.
 */
export async function transcribeAudio(userId, audio) {
  try {
    const aiOptions = await getAIOptions(userId).catch(() => ({ apiKeys: {} }));
    const apiKey = aiOptions.apiKeys?.groq || process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error('Groq API Key is not configured for Whisper transcription.');
    }

    const groq = new Groq({ apiKey });

    const file = Buffer.isBuffer(audio)
      ? new File([audio], 'recording.webm', { type: 'audio/webm' })
      : fs.createReadStream(audio);

    console.log('[VoiceService] Sending audio to Whisper via Groq...');
    const response = await groq.audio.transcriptions.create({
      file,
      model: 'whisper-large-v3',
      response_format: 'json',
      temperature: 0.0,
    });

    const text = response.text || '';
    const isUrdu = /[\u0600-\u06FF]/.test(text);

    return {
      text,
      language: isUrdu ? 'ur' : 'en',
    };
  } catch (err) {
    console.error('[VoiceService] Whisper transcription failed:', err.message);
    throw err;
  }
}

/**
 * Synthesize text using CVoice AI (Hindi/Urdu specialist)
 */
export async function synthesizeSpeechCVoice(text, language = 'hi', voiceId = null, userId = null) {
  const apiKey = process.env.CVOICE_API_KEY;
  
  // Resolve target voiceId from user settings if not explicitly passed
  let targetVoiceId = voiceId;
  if (!targetVoiceId && userId) {
    try {
      const { data: userSettings } = await supabase
        .from('settings')
        .select('voice')
        .eq('user_id', userId)
        .maybeSingle();

      if (userSettings?.voice?.cvoiceSelection) {
        targetVoiceId = userSettings.voice.cvoiceSelection;
      }
    } catch {
      /* Fallback to default below */
    }
  }

  if (!targetVoiceId) {
    targetVoiceId = DEFAULT_CVOICE_ID;
  }

  if (!apiKey) {
    return {
      success: false,
      fallback: true,
      text,
      language,
      voiceId: targetVoiceId,
      message: 'CVoice API key not configured. Falling back to next provider.',
    };
  }

  try {
    console.log(`[VoiceService] Synthesizing text using CVoice voice: ${targetVoiceId}`);
    console.log(`[VoiceService] CVoice API Key: ${apiKey ? 'Present' : 'Missing'}`);
    console.log(`[VoiceService] CVoice endpoint: https://api.cvoice.ai/v1/tts`);
    
    const response = await fetch('https://api.cvoice.ai/v1/tts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        voice_id: targetVoiceId,
        language,
        model: 'neural',
        speed: 1.0,
        pitch: 1.0,
      }),
    });

    console.log(`[VoiceService] CVoice response status: ${response.status}`);

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[VoiceService] CVoice error response:`, errText);
      throw new Error(`CVoice returned: ${errText || response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return {
      success: true,
      audioBase64: base64,
      text,
      language,
      voiceId: targetVoiceId,
      provider: 'cvoice',
    };
  } catch (err) {
    console.error('[VoiceService] CVoice synthesis failed:', err.message);
    return {
      success: false,
      fallback: true,
      text,
      language,
      voiceId: targetVoiceId,
      error: err.message,
    };
  }
}

/**
 * Synthesize text into high quality natural speech via ElevenLabs API.
 */
export async function synthesizeSpeech(text, language = 'en', voiceId = null, userId = null) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  
  // Resolve target voiceId from user settings if not explicitly passed
  let targetVoiceId = voiceId;
  if (!targetVoiceId && userId) {
    try {
      const { data: userSettings } = await supabase
        .from('settings')
        .select('voice')
        .eq('user_id', userId)
        .maybeSingle();

      if (userSettings?.voice?.voiceSelection) {
        targetVoiceId = userSettings.voice.voiceSelection;
      }
    } catch {
      /* Fallback to default below */
    }
  }

  if (!targetVoiceId || String(targetVoiceId).startsWith('harvox:')) {
    targetVoiceId = 'ohvvU75FpBEB8fdaLOMh'; // Female Urdu Voice 1 (ElevenLabs fallback)
  }

  if (!apiKey) {
    return {
      success: false,
      fallback: true,
      text,
      language,
      voiceId: targetVoiceId,
      message: 'ElevenLabs API key not configured. Using browser native speech synthesis.',
    };
  }

  try {
    console.log(`[VoiceService] Synthesizing text using ElevenLabs voice: ${targetVoiceId}`);
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        // Urdu is only supported by Eleven v3/v4 — multilingual_v2 has no
        // Urdu, which is why Urdu sounded wrong. Free plan includes
        // 10,000 credits/month with API access.
        model_id: 'eleven_v3',
        language_code: language === 'ur' ? 'ur' : language === 'hi' ? 'hi' : undefined,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.15,
          use_speaker_boost: true,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`ElevenLabs returned: ${errText || response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return {
      success: true,
      audioBase64: base64,
      text,
      language,
      voiceId: targetVoiceId,
    };
  } catch (err) {
    console.error('[VoiceService] ElevenLabs synthesis failed:', err.message);
    return {
      success: false,
      fallback: true,
      text,
      language,
      voiceId: targetVoiceId,
      error: err.message,
    };
  }
}

// ── Free neural voice chain (v34): Edge neural → Google TTS ─────────────────
// ElevenLabs is paid; when it fails the client used to fall back to the
// browser's robotic native voice. These two free providers run server-side
// so every device (Chrome, Android, laptop) gets the same good voice.
import crypto from 'crypto';

const EDGE_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const ROMAN_URDU = /\b(hai|hain|karo|kar|mera|meri|aap|tum|kya|nahi|bhai|theek|acha|accha|kaise|kaisa|chahiye|batao|sunao|chalao|kholo|yeh|woh|aur|bhi|hoon|raha|rahi|gaya|kuch|sab|abhi|phir|kyun|matlab|samajh|shukriya|assalam|walaikum)\b/i;

export function pickEdgeVoice(text, language, voiceId) {
  // Explicit user choice always wins.
  if (EDGE_VOICE_BY_ID[voiceId]) return EDGE_VOICE_BY_ID[voiceId];
  const male = /male|adam|antoni|daniel|charlie/i.test(String(voiceId || ''));
  if (male) {
    if (/[\u0600-\u06FF]/.test(text) || language === 'ur') return 'ur-PK-AsadNeural';
    if (/[\u0900-\u097F]/.test(text) || language === 'hi') return 'hi-IN-MadhurNeural';
    if (ROMAN_URDU.test(text)) return 'en-IN-PrabhatNeural';
    return 'en-US-AndrewMultilingualNeural';
  }
  // Basic/default: Emma Multilingual for Urdu, Roman Urdu, Hindi and
  // English, so HARVOX mostly uses the voice Haris approved first.
  return 'en-US-EmmaMultilingualNeural';
}

export function pickSpeechLang(text, language) {
  if (/[\u0600-\u06FF]/.test(text) || language === 'ur' || ROMAN_URDU.test(text)) return 'ur-PK';
  if (/[\u0900-\u097F]/.test(text) || language === 'hi') return 'hi-IN';
  return 'en-US';
}

function edgeGecToken() {
  let ticks = Date.now() * 10000 + 116444736000000000;
  ticks -= ticks % 3000000000;
  return crypto.createHash('sha256').update(`${ticks}${EDGE_TOKEN}`).digest('hex').toUpperCase();
}

const escXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function synthesizeSpeechEdge(text, language = 'en', voiceId = null) {
  const voice = pickEdgeVoice(text, language, voiceId);
  const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${EDGE_TOKEN}&Sec-MS-GEC=${edgeGecToken()}&Sec-MS-GEC-Version=1-143.0.3650.75`;
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
    Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
  };
  let WS = globalThis.WebSocket;
  try { WS = (await import('ws')).default; } catch { /* use global WebSocket */ }
  if (!WS) throw new Error('WebSocket unavailable on this runtime');

  const audio = await new Promise((resolve, reject) => {
    const ws = WS === globalThis.WebSocket ? new WS(url) : new WS(url, { headers });
    const chunks = [];
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error('Edge TTS timeout')); }, 15000);
    const fail = (e) => { clearTimeout(timer); reject(e instanceof Error ? e : new Error('Edge TTS failed')); };
    ws.onerror = fail;
    ws.onopen = () => {
      const ts = new Date().toISOString();
      ws.send(`X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}`);
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${pickSpeechLang(text, language)}'><voice name='${voice}'><prosody pitch='+0Hz' rate='-5%' volume='+0%'>${escXml(text)}</prosody></voice></speak>`;
      ws.send(`X-RequestId:${crypto.randomUUID().replaceAll('-', '')}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n${ssml}`);
    };
    ws.onmessage = async (ev) => {
      const data = ev.data ?? ev;
      if (typeof data === 'string') {
        if (data.includes('Path:turn.end')) {
          clearTimeout(timer);
          try { ws.close(); } catch {}
          const buf = Buffer.concat(chunks);
          buf.length ? resolve(buf) : reject(new Error('Edge TTS returned no audio'));
        }
        return;
      }
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(await new Response(data).arrayBuffer());
      chunks.push(buf.subarray(2 + buf.readUInt16BE(0)));
    };
  });
  return { success: true, audioBase64: audio.toString('base64'), text, language, voiceId: voice, provider: 'edge-neural' };
}

export async function synthesizeSpeechGoogle(text, language = 'en', voiceId = null) {
  const voice = pickEdgeVoice(text, language, voiceId);
  const tl = pickSpeechLang(text, language).slice(0, 2);
  const parts = text.match(/[^.!?\n]{1,180}[.!?]?/g)?.map((s) => s.trim()).filter(Boolean) || [text.slice(0, 180)];
  const buffers = [];
  for (const part of parts.slice(0, 6)) {
    const r = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(part)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`Google TTS ${r.status}`);
    buffers.push(Buffer.from(await r.arrayBuffer()));
  }
  const audio = Buffer.concat(buffers);
  if (!audio.length) throw new Error('Google TTS returned no audio');
  return { success: true, audioBase64: audio.toString('base64'), text, language, voiceId: voice, provider: 'google-tts' };
}

// ── Gemini TTS (v35): ElevenLabs-class natural voice, Urdu (Pakistan) ──────
// Uses the GEMINI_API_KEY HARVOX already has. Gemini 2.5 Flash TTS lists
// ur-PK as a preview language with 30 natural voices (Aoede/Kore female).
// Free tier is small (~10 requests/day), so this runs first for Urdu/Hindi
// only; English keeps the liked Edge Ava voice and saves the quota.
function pcmToWavBase64(pcm, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8); header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22); header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34); header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]).toString('base64');
}

export async function synthesizeSpeechGemini(text, language = 'ur', voiceId = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');
  const male = /male|adam|antoni|daniel|charlie/i.test(String(voiceId || ''));
  const voiceName = voiceId === 'harvox:gemini-kore' ? 'Kore' : male ? 'Charon' : 'Aoede';
  const langName = language === 'hi' ? 'Hindi' : 'Urdu (Pakistan)';
  const prompt = `Say the following in a natural, warm, conversational ${langName} female voice, like a real person talking, not reading: ${text}`;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`Gemini TTS ${r.status}: ${(await r.text()).slice(0, 160)}`);
  const data = await r.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('Gemini TTS returned no audio');
  const pcm = Buffer.from(part.inlineData.data, 'base64');
  return {
    success: true,
    audioBase64: pcmToWavBase64(pcm),
    mimeType: 'audio/wav',
    text, language, voiceId: voiceName, provider: 'gemini-tts',
  };
}
