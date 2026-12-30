import { supabase } from '../config/supabase.js';
import { upsertMemory, MEMORY_CATEGORIES } from './memoryService.js';
import { getAIOptions } from '../controllers/aiController.js';
import * as groqService from './groqService.js';
import * as geminiService from './geminiService.js';

/**
 * HARVOX AI — Post-Chat Automatic Memory Learning Pipeline
 * Analyzes conversation messages, extracts user goals, coding style, framework choices,
 * productivity habits, ignoring greetings/temporary chatter, and updates the Memory Core.
 */
export async function summarizeConversationAndExtractMemories(userId, sessionId) {
  try {
    if (!userId || !sessionId) return;

    // Fetch the chat session and messages
    const { data: messages, error: msgErr } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(24);

    if (msgErr || !messages || messages.length < 2) return;

    // Build plain text exchange
    messages.reverse();
    const chatTranscript = messages
      .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 500)}`)
      .join('\n');

    // Fetch AI provider options
    const aiOptions = await getAIOptions(userId);
    const aiService = aiOptions.provider === 'gemini' ? geminiService : groqService;
    const providerKey = aiOptions.apiKeys?.[aiOptions.provider] || aiOptions.apiKeys?.groq || aiOptions.apiKey;
    const extractModel = aiOptions.provider === 'gemini' ? aiOptions.model : 'openai/gpt-oss-120b';

    const systemPrompt = `You are HARVOX Memory Extractor. Analyze this conversation transcript and extract persistent user information.
IGNORE: Greetings (hello, hi, thanks), temporary queries, one-time debug requests.
EXTRACT:
- User Goals (long term / current project goals)
- Coding Style & Preferences (languages, frameworks, tabs/spaces, design patterns)
- Favorite AI Models / Themes / Tools
- Productivity Habits & Workflow Preferences

Return ONLY a valid JSON array of memory objects with format:
[
  {
    "category": "goals" | "coding_style" | "preferences" | "project",
    "key": "short_unique_key_snake_case",
    "title": "Human readable short title",
    "value": "Exact memory value or summary statement",
    "content": "Detailed context explanation",
    "tags": ["tag1", "tag2"],
    "importance_score": 0.8,
    "confidence_score": 0.9
  }
]
If nothing worth persisting, return [].`;

    const reply = await aiService.chat({
      messages: [{ role: 'user', content: `Transcript:\n${chatTranscript}` }],
      systemPrompt,
      model: extractModel,
      temperature: 0.2,
      max_tokens: 1024,
      apiKey: providerKey,
    });

    let cleanReply = reply.trim().replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
    let extracted = [];
    try {
      extracted = JSON.parse(cleanReply);
    } catch {
      extracted = [];
    }

    if (!Array.isArray(extracted) || extracted.length === 0) return;

    // Upsert extracted memories (validated, per-user, secrets rejected)
    for (const item of extracted.slice(0, 8)) {
      if (!item.key || !item.value) continue;
      await upsertMemory(userId, { ...item, category: MEMORY_CATEGORIES.includes(item.category) ? item.category : 'notes', source: 'chat_auto' });
    }
  } catch (err) {
    console.error('[PostChatSummarizer] Auto-learning extraction failed:', err.message);
  }
}
