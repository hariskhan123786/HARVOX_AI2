import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('harvox_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      localStorage.removeItem('harvox_token');
      import('../store/authStore')
        .then(({ useAuthStore }) => {
          useAuthStore.getState().logout();
        })
        .catch(() => {});
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
};

const streamRequest = async (url, data, onChunk, signal) => {
  const token = localStorage.getItem('harvox_token');

  // User abort (Stop button) and the idle timeout are different outcomes:
  // a user abort must surface as AbortError so callers keep the partial
  // reply quietly, while a timeout is a real error worth showing.
  const controller = new AbortController();
  let timedOut = false;
  let timeoutId = null;
  const armTimeout = () => {
    clearTimeout(timeoutId);
    // Idle timeout: reset on every chunk so long streams are not killed
    // mid-answer; only a silent connection for 60s counts as timed out.
    timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, 60000);
  };
  const onUserAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onUserAbort, { once: true });
  }
  const cleanup = () => {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onUserAbort);
  };
  const abortError = () => {
    if (timedOut) {
      const err = new Error('Request timed out. Please try again.');
      err.name = 'TimeoutError';
      err.code = 'STREAM_TIMEOUT';
      return err;
    }
    const err = new Error('Request stopped.');
    err.name = 'AbortError';
    return err;
  };

  let response;
  armTimeout();
  try {
    response = await fetch(`${API_URL}${url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ ...data, stream: true }),
      signal: controller.signal,
    });
  } catch (fetchErr) {
    cleanup();
    if (fetchErr.name === 'AbortError') throw abortError();
    throw new Error(fetchErr.message || 'Network error. Please check your connection.');
  }

  if (!response.ok) {
    cleanup();
    let errMsg = 'Unable to generate response. Please try again.';
    try {
      const errBody = await response.json();
      errMsg = errBody.message || errBody.error?.message || errBody.error || errMsg;
    } catch {
      // Non-JSON error response — use status text
      errMsg = response.statusText || errMsg;
    }
    throw new Error(typeof errMsg === 'string' ? errMsg : 'Unable to generate response. Please try again.');
  }

  if (!response.body) {
    cleanup();
    throw new Error('Empty response from server.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  // Returns an Error when the server sent an error event, so the caller
  // can surface it instead of silently ending with a half/empty reply.
  const processLine = (rawLine) => {
    const line = rawLine.replace(/\r$/, '');
    if (!line.startsWith('data:')) return null;
    const dataStr = line.substring(5).trim();
    if (!dataStr || dataStr === '[DONE]') return null;
    let parsed;
    try {
      parsed = JSON.parse(dataStr);
    } catch {
      console.warn('[Stream] Malformed chunk skipped:', dataStr);
      return null;
    }
    onChunk(parsed);
    if (parsed.error && !parsed.content) {
      const msg = typeof parsed.error === 'string'
        ? parsed.error
        : parsed.error.message || 'The model stopped with an error. Please try again.';
      return new Error(msg);
    }
    return null;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      armTimeout();
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const streamErr = processLine(line);
        if (streamErr) throw streamErr;
      }
    }
    // Flush the decoder and any final line that arrived without a
    // trailing newline, otherwise the last chunk is silently dropped.
    buffer += decoder.decode();
    if (buffer.trim()) {
      const streamErr = processLine(buffer);
      buffer = '';
      if (streamErr) throw streamErr;
    }
  } catch (readErr) {
    if (readErr.name === 'AbortError') throw abortError();
    throw readErr;
  } finally {
    cleanup();
    try { reader.releaseLock(); } catch { /* already released */ }
  }
};

export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  streamChat: (data, onChunk, signal) => streamRequest('/ai/chat', data, onChunk, signal),
  generateCode: (data) => api.post('/ai/generate-code', data),
  streamGenerateCode: (data, onChunk, signal) => streamRequest('/ai/generate-code', data, onChunk, signal),
  debug: (data) => api.post('/ai/debug', data),
  explain: (data) => api.post('/ai/explain', data),
  project: (data) => api.post('/ai/project', data),
  analyzeFile: (formData) =>
    api.post('/ai/analyze-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  documentChat: (data, signal) => api.post('/ai/document-chat', data, { timeout: 70000, signal }),
  getMetrics: () => api.get('/ai/metrics'),
  getModelSpeed: () => api.get('/ai/model-speed'),
  getVoices: () => api.get('/ai/voice/voices'),
  tts: (data) => api.post('/ai/voice/tts', data),
  transcribe: (formData) => api.post('/ai/voice/stt', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// Server demo deadline is ~12s; give the network a little headroom, then stop
// waiting instead of spinning forever.
export const demoAPI = { ask: (message) => api.post('/ai/demo', { message }, { skipAuthRedirect: true, timeout: 16000 }) };
export const compareAPI = { ask: (message) => api.post('/ai/compare', { message }) };
export const webSearchAPI = { ask: (query) => api.post('/ai/web-search', { query }) };
export const imageAPI = { generate: (prompt) => api.post('/ai/image', { prompt }) };

export const chatAPI = {
  list: () => api.get('/chats', { timeout: 15000 }),
  get: (id) => api.get(`/chats/${id}`),
  delete: (id) => api.delete(`/chats/${id}`),
  bookmark: (data) => api.patch('/chats/bookmark', data),
  share: (id) => api.post(`/chats/${id}/share`),
  shared: (token) => api.get(`/chats/shared/${token}`, { skipAuthRedirect: true }),
  search: (q) => api.get('/chats/search', { params: { q } }),
};

export const noteAPI = {
  list: (search) => api.get('/notes', { params: { search } }),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
  search: (q) => api.get('/notes/search', { params: { q } }),
};

export const userAPI = {
  stats: () => api.get('/user/stats'),
  projects: () => api.get('/user/projects'),
  files: () => api.get('/user/files'),
};

export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
};

export const fsAPI = {
  getTree: () => api.get('/fs/tree', { timeout: 15000 }),
  getFile: (path) => api.get(`/fs/file?path=${encodeURIComponent(path)}`),
  saveFile: (path, content) => api.post('/fs/file', { path, content }),
  create: (path, type, content) => api.post('/fs/create', { path, type, content }),
};

export const profileAPI = {
  getData: () => api.get('/profile/data'),
  updateAchievements: (data) => api.post('/profile/achievements', data),
  getNotifications: () => api.get('/profile/notifications'),
};

export const paymentsAPI = {
  getSettings: () => api.get('/payments/settings'),
  submitRequest: (formData) => 
    api.post('/payments/request', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getStatus: () => api.get('/payments/status'),
};

export const adminAPI = {
  verifyPasscode: (passcode) => api.post('/admin/verify-passcode', { passcode }, { skipAuthRedirect: true }),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  updateSubscription: (id, subscription) => api.put(`/admin/users/${id}/subscription`, { subscription }),
  toggleBan: (id) => api.put(`/admin/users/${id}/ban`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getPayments: () => api.get('/admin/payments'),
  approvePayment: (id) => api.put(`/admin/payments/${id}/approve`),
  rejectPayment: (id, reason) => api.put(`/admin/payments/${id}/reject`, { reason }),
  getAnalytics: () => api.get('/admin/analytics'),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
};

export const memoryAPI = {
  list: (params) => api.get('/memory', { params, timeout: 15000 }),
  create: (data) => api.post('/memory', data),
  update: (id, data) => api.put(`/memory/${id}`, data),
  togglePin: (id) => api.put(`/memory/${id}/pin`),
  toggleArchive: (id) => api.put(`/memory/${id}/archive`),
  delete: (id) => api.delete(`/memory/${id}`),
  merge: (data) => api.post('/memory/merge', data),
  import: (memories) => api.post('/memory/import', { memories }),
  clear: () => api.delete('/memory/clear'),
  getAnalytics: () => api.get('/memory/analytics'),
  rebuildBrain: () => api.post('/memory/rebuild'),
  getIndexerStatus: () => api.get('/memory/indexer-status'),
  startIndexerAction: (action) => api.post('/memory/indexer-action', { action }),
  summarizeIdentity: () => api.post('/memory/summarize-identity'),
  detectConflicts: () => api.get('/memory/detect-conflicts', { timeout: 15000 }),
  autoTag: (data) => api.post('/memory/auto-tag', data),
  train: (data) => api.post('/memory/train', data, { timeout: 30000 }),
  learn: () => api.post('/memory/learn'),
  cleanupSeeded: () => api.post('/memory/cleanup-seeded'),
  exportUrl: () => `${API_URL}/memory/export?token=${localStorage.getItem('harvox_token')}`,
};

export const automationAPI = {
  executeStep: async (step) => {
    const token = localStorage.getItem('harvox_token');
    try {
      const response = await fetch('http://127.0.0.1:8765/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ step }),
      });
      if (response.ok) return { data: await response.json() };
    } catch { /* Companion is not running; use cloud-safe automation below. */ }
    return api.post('/automation/execute-step', { step });
  },
  getDashboard: () => api.get('/automation/dashboard', { timeout: 15000 }),
  createTask: (data) => api.post('/automation/tasks', data),
  updateTask: (id, data) => api.put(`/automation/tasks/${id}`, data),
  deleteTask: (id) => api.delete(`/automation/tasks/${id}`),
  logLearning: (data) => api.post('/automation/learning', data),
  getLearning: () => api.get('/automation/learning'),
  getModules: () => api.get('/automation/modules', { timeout: 15000 }),
  getHistory: (params) => api.get('/automation/history', { params, timeout: 15000 }),
  quickAction: (action, args) => api.post('/automation/quick-action', { action, args }),
  getPreferences: () => api.get('/automation/memory/preferences', { timeout: 15000 }),
  savePreferences: (data) => api.post('/automation/memory/preferences', data),
  getWorkflows: () => api.get('/automation/workflows', { timeout: 15000 }),
  saveWorkflow: (data) => api.post('/automation/workflows', data),
  getRecipes: () => api.get('/automation/recipes', { timeout: 15000 }),
  runRecipe: (id, deviceId) => api.post(`/automation/recipes/${id}/run`, { deviceId }),
  listSchedules: () => api.get('/automation/schedules', { timeout: 15000 }),
  createSchedule: (data) => api.post('/automation/schedules', data),
  deleteSchedule: (id) => api.delete(`/automation/schedules/${id}`),
  runDueSchedules: () => api.post('/automation/schedules/run-due'),
};

export const devicesAPI = {
  // One poll returns devices + recent tasks (see server rate-limit note).
  list: () => api.get('/devices', { timeout: 15000 }),
  createPairingCode: () => api.post('/devices/pairing-code'),
  unpair: (id) => api.delete(`/devices/${encodeURIComponent(id)}`),
  createTask: (data) => api.post('/devices/tasks', data),
  listTasks: (params) => api.get('/devices/tasks', { params, timeout: 15000 }),
  stopTask: (id) => api.post(`/devices/tasks/${encodeURIComponent(id)}/stop`),
  getScreenshot: (deviceId) => api.get(`/devices/${encodeURIComponent(deviceId)}/screenshot`, { timeout: 20000 }),
};

export default api;
