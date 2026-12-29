import { supabase } from './supabase.js';

let isConnected = false;

export const connectDB = async () => {
  try {
    // Perform a simple check to verify we can contact Supabase
    const { data, error } = await supabase.from('system_settings').select('id').limit(1);
    if (error) throw error;
    isConnected = true;
    console.log('[Supabase DB] Connection check successful.');
  } catch (err) {
    console.error('[Supabase DB] Warning: Connection check failed:', err.message);
    // Keep it true if we just have network lag, or let it retry, but do not exit
    isConnected = false;
  }
};

let lastCheck = 0;
export const getDBHealth = async () => {
  // Re-check at most every 30s so a paused/recovered Supabase is reflected
  // instead of reporting the cold-start result forever.
  if (Date.now() - lastCheck > 30000) {
    lastCheck = Date.now();
    try {
      const { error } = await supabase.from('system_settings').select('id').limit(1);
      isConnected = !error;
    } catch { isConnected = false; }
  }
  return {
    status: isConnected ? 'ok' : 'degraded',
    state: isConnected ? 'connected' : 'disconnected',
  };
};
