/**
 * HARVOX AI — Voice Pipeline Controllers (Phase 13.6 + Phase 15 Upgrade)
 *
 * Handles speech-to-text transcriptions, voice catalog retrieval, and speech synthesis configurations.
 * Supports ElevenLabs (primary) and CVoice AI (secondary) providers.
 */

import { 
  transcribeAudio, 
  synthesizeSpeech, 
  synthesizeSpeechCVoice,
  synthesizeSpeechEdge,
  synthesizeSpeechGoogle,
  synthesizeSpeechGemini,
  pickSpeechLang,
  ELEVENLABS_VOICE_CATALOG,
  HARVOX_VOICE_CATALOG,
  CVOICE_VOICE_CATALOG,
  DEFAULT_VOICE_ID,
  DEFAULT_CVOICE_ID
} from '../../services/voiceService.js';

export const transcribeSpeech = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No audio file uploaded.' });
    }

    const result = await transcribeAudio(req.user._id, req.file.buffer);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Speech transcription failed', error: err.message });
  }
};

export const speakText = async (req, res) => {
  try {
    const { text, language, voiceId } = req.body;
    if (!text) return res.status(400).json({ message: 'Text is required.' });
    const apiLanguage = (language || '').split('-')[0] || 'en';
    const clean = String(text).slice(0, 800);
    // Urdu/Hindi/Roman Urdu: natural-voice chain first — Gemini TTS
    // (ur-PK, existing key, small free quota) → ElevenLabs v3 (Urdu only
    // works on v3/v4; free plan 10k credits/mo) → Edge → Google.
    // English: Edge Ava first (liked, unlimited), saves Gemini quota.
    const speechLang = pickSpeechLang(clean, apiLanguage);
    const isUrduHindi = speechLang !== 'en-US';
    const eleven = async (t, l, v) => {
      const r = await synthesizeSpeech(t, l, v, req.user?._id);
      if (!r.success || !r.audioBase64) throw new Error(r.error || r.message || 'ElevenLabs unavailable');
      return { ...r, provider: 'elevenlabs-v3' };
    };
    // Respect the user's selected voice: Emma/Kokoro/Edge options must not
    // be silently replaced by Gemini/ElevenLabs. Premium voices only run
    // first when the user actually selected them (or an ElevenLabs voice).
    const selected = String(voiceId || 'harvox:emma');
    let chain;
    if (selected.startsWith('harvox:gemini-')) {
      chain = [['gemini-tts', synthesizeSpeechGemini], ['edge-neural', synthesizeSpeechEdge], ['google-tts', synthesizeSpeechGoogle]];
    } else if (selected.startsWith('harvox:')) {
      // Kokoro normally runs in the browser; server fallback here is Emma.
      chain = [['edge-neural', synthesizeSpeechEdge], ['google-tts', synthesizeSpeechGoogle]];
    } else if (selected !== 'female' && selected !== 'male') {
      chain = [['elevenlabs-v3', eleven], ['edge-neural', synthesizeSpeechEdge], ['google-tts', synthesizeSpeechGoogle]];
    } else {
      chain = [['edge-neural', synthesizeSpeechEdge], ['google-tts', synthesizeSpeechGoogle]];
    }
    for (const [name, fn] of chain) {
      try {
        const result = await fn(clean, apiLanguage, voiceId);
        if (result.success && result.audioBase64) return res.json(result);
      } catch (e) { console.warn(`[VoiceController] ${name} failed:`, e.message); }
    }
    return res.json({ success: false, fallback: true, text: clean, language: apiLanguage, message: 'All voice providers unavailable.' });
  } catch (err) {
    res.status(500).json({ message: 'Speech synthesis failed', error: err.message });
  }
};

export const getVoicesList = async (req, res) => {
  try {
    res.json({
      defaultVoiceId: DEFAULT_VOICE_ID,
      defaultCVoiceId: DEFAULT_CVOICE_ID,
      voices: HARVOX_VOICE_CATALOG,
      elevenLabsVoices: ELEVENLABS_VOICE_CATALOG,
      cvoiceVoices: CVOICE_VOICE_CATALOG,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve voices catalog', error: err.message });
  }
};
