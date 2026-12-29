import express from 'express';
import { protect } from '../middleware/auth.js';
import { supabase } from '../config/supabase.js';
import crypto from 'crypto';

const router = express.Router();

// ── Share link: stateless signed token, only that one chat, 30-day expiry ──
const shareSecret = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.JWT_SECRET || '';
const signShare = (chatId) => {
  const payload = Buffer.from(JSON.stringify({ c: chatId, e: Date.now() + 30 * 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', shareSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
};
const verifyShare = (token) => {
  try {
    const [payload, sig] = String(token).split('.');
    const expect = crypto.createHmac('sha256', shareSecret()).update(payload).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.e > Date.now() ? data.c : null;
  } catch { return null; }
};

// Public: read only the shared chat (no account data, no other chats)
router.get('/shared/:token', async (req, res) => {
  try {
    const chatId = verifyShare(req.params.token);
    if (!chatId) return res.status(404).json({ message: 'Share link expired or invalid.' });
    const { data: session } = await supabase.from('chat_sessions').select('id,title,created_at').eq('id', chatId).maybeSingle();
    if (!session) return res.status(404).json({ message: 'Chat not found' });
    const { data: messages } = await supabase.from('chat_messages').select('role,content,created_at').eq('session_id', chatId).order('created_at', { ascending: true });
    res.json({ chat: { title: session.title, messages: messages || [], shared: true } });
  } catch { res.status(500).json({ message: 'Could not load shared chat.' }); }
});

router.use(protect);

// Search own chats by title and message text
router.get('/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().replace(/[%_,()\\]/g, '').slice(0, 80);
    if (!q) return res.json({ chats: [] });
    const { data: sessions } = await supabase.from('chat_sessions').select('*').eq('user_id', req.user._id)
      .ilike('title', `%${q}%`).order('updated_at', { ascending: false }).limit(30);
    const { data: msgs } = await supabase.from('chat_messages').select('session_id,content').ilike('content', `%${q}%`).limit(50);
    const ids = new Set((sessions || []).map(s => s.id));
    const extraIds = [...new Set((msgs || []).map(m => m.session_id))].filter(id => !ids.has(id));
    let extra = [];
    if (extraIds.length) {
      const { data } = await supabase.from('chat_sessions').select('*').eq('user_id', req.user._id).in('id', extraIds);
      extra = data || [];
    }
    res.json({ chats: [...(sessions || []), ...extra].map(s => mapChat(s)) });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

// Create share link for own chat
router.post('/:id/share', async (req, res) => {
  try {
    const { data: session } = await supabase.from('chat_sessions').select('id').eq('id', req.params.id).eq('user_id', req.user._id).maybeSingle();
    if (!session) return res.status(404).json({ message: 'Chat not found' });
    if (!shareSecret()) return res.status(503).json({ message: 'Share secret not configured on server.' });
    res.json({ token: signShare(session.id), expiresInDays: 30 });
  } catch (error) { res.status(500).json({ message: error.message }); }
});


const mapChat = (session, messages = []) => ({
  _id: session.id,
  id: session.id,
  userId: session.user_id,
  title: session.title,
  pinned: session.pinned,
  archived: session.archived,
  messages: messages.map((m) => ({
    _id: m.id,
    role: m.role,
    content: m.content,
    bookmarked: m.bookmarked,
    createdAt: m.created_at,
  })),
  createdAt: session.created_at,
  updatedAt: session.updated_at,
});

// List all chat sessions
router.get('/', async (req, res) => {
  try {
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', req.user._id)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    res.json({ chats: (sessions || []).map((s) => mapChat(s)) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single chat with all messages
router.get('/:id', async (req, res) => {
  try {
    const { data: session, error: sessErr } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user._id)
      .maybeSingle();

    if (sessErr) throw sessErr;
    if (!session) return res.status(404).json({ message: 'Chat not found' });

    const { data: messages, error: msgsErr } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true });

    if (msgsErr) throw msgsErr;
    res.json({ chat: mapChat(session, messages || []) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete chat
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user._id);

    if (error) throw error;
    res.json({ message: 'Chat deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Bookmark a message by message ID
router.patch('/bookmark', async (req, res) => {
  try {
    const { chatId, messageId, bookmarked } = req.body;

    // Verify the chat belongs to the user
    const { data: session } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('id', chatId)
      .eq('user_id', req.user._id)
      .maybeSingle();

    if (!session) return res.status(404).json({ message: 'Chat not found' });

    await supabase
      .from('chat_messages')
      .update({ bookmarked: !!bookmarked })
      .eq('id', messageId)
      .eq('session_id', chatId);

    res.json({ message: 'Message bookmark updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
