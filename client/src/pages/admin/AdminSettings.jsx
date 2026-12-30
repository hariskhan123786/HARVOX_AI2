import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import {
  Settings, Save, Loader2, CheckCircle2, AlertCircle,
  Key, CreditCard, Megaphone, Eye, EyeOff,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
const AdminCard = ({ children, className = '' }) => (
  <section onMouseMove={spot} className={`spotlight-card relative rounded-2xl border border-white/[0.08] bg-white/[0.025] shadow-[0_1px_2px_rgba(0,0,0,0.35)] overflow-hidden ${className}`}>
    {children}
  </section>
);

const SectionHeader = ({ icon: Icon, label, title, color }) => (
  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-white/5">
    <div
      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
      style={{ background: `${color}12`, border: `1px solid ${color}30` }}
    >
      <Icon size={14} style={{ color }} />
    </div>
    <div>
      <p className="text-[11px] font-medium text-gray-500">{label}</p>
      <p className="text-[15px] font-semibold text-white">{title}</p>
    </div>
  </div>
);

const NeonField = ({ label, hint, children }) => (
  <div className="space-y-1.5">
    <label className="block text-xs font-medium text-gray-400">{label}</label>
    {children}
    {hint && <p className="text-xs text-gray-500 leading-relaxed">{hint}</p>}
  </div>
);

const InputNeon = ({ type = 'text', name, value, onChange, placeholder, accentColor = '#7C3AED', showToggle = false }) => {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <div
      className="relative flex items-center rounded-xl overflow-hidden transition-all duration-300"
      style={{
        border: focused ? `1px solid ${accentColor}50` : '1px solid rgba(255,255,255,0.06)',
        boxShadow: focused ? `0 0 0 3px ${accentColor}26` : 'none',
      }}
    >
      <input
        type={showToggle ? (show ? 'text' : type) : type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="flex-1 min-w-0 bg-white/[0.04] px-4 py-2.5 text-sm text-gray-200 placeholder:text-gray-600 outline-none"
      />
      {showToggle && (
        <button
          type="button"
          onClick={() => setShow(v => !v)}
          className="px-3 text-gray-500 hover:text-gray-300 transition-colors bg-white/[0.04] self-stretch flex items-center border-l border-white/5"
        >
          {show ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      )}
      <div
        className="absolute bottom-0 left-0 h-px transition-all duration-300"
        style={{ right: 0, background: focused ? `linear-gradient(to right, transparent, ${accentColor}, transparent)` : 'transparent' }}
      />
    </div>
  );
};

// Server/DB rows are snake_case (jazz_cash_number, groq_key, ...); this form
// state is camelCase. Normalise on load/save-response so fields are not blank.
// Save already worked: PUT /admin/settings accepts camelCase and maps it back.
const normalizeSettings = (raw = {}) => ({
  jazzCashNumber: raw.jazzCashNumber ?? raw.jazz_cash_number ?? '',
  jazzCashName: raw.jazzCashName ?? raw.jazz_cash_name ?? '',
  easyPaisaNumber: raw.easyPaisaNumber ?? raw.easy_paisa_number ?? '',
  easyPaisaName: raw.easyPaisaName ?? raw.easy_paisa_name ?? '',
  announcement: raw.announcement ?? '',
  groqKey: raw.groqKey ?? raw.groq_key ?? '',
  geminiKey: raw.geminiKey ?? raw.gemini_key ?? '',
});

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    jazzCashNumber: '',
    jazzCashName: '',
    easyPaisaNumber: '',
    easyPaisaName: '',
    announcement: '',
    groqKey: '',
    geminiKey: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await adminAPI.getSettings();
        if (data.settings) setSettings(normalizeSettings(data.settings));
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchSettings();
  }, []);

  const handleChange = (e) => setSettings({ ...settings, [e.target.name]: e.target.value });

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await adminAPI.updateSettings(settings);
      if (data?.settings) setSettings(normalizeSettings(data.settings));
      setMessage('Settings saved successfully!');
      setIsError(false);
      setTimeout(() => setMessage(''), 3500);
    } catch {
      setMessage('Error saving settings.');
      setIsError(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3">
        <Loader2 size={16} className="text-violet-300 animate-spin" />
        <span className="text-sm text-gray-500">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <p className="text-xs font-medium text-gray-500">Admin</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
            <Settings size={16} className="text-violet-300" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
            <p className="text-sm text-gray-500">Payment details, AI keys and announcement</p>
          </div>
        </div>
      </div>

      {/* Save banner */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm overflow-hidden"
            style={isError ? {
              borderColor: 'rgba(248,113,113,0.3)',
              background: 'rgba(248,113,113,0.06)',
              color: '#f87171',
            } : {
              borderColor: 'rgba(52,211,153,0.3)',
              background: 'rgba(52,211,153,0.06)',
              color: '#34d399',
            }}
          >
            {isError ? <AlertCircle size={13} /> : <CheckCircle2 size={13} />}
            {message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Payment Methods */}
        <AdminCard className="p-5 sm:p-6">
          <SectionHeader icon={CreditCard} label="Payments" title="Payment methods" color="#22D3EE" />
          <div className="space-y-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-300">JazzCash</p>
              <NeonField label="Account Number">
                <InputNeon name="jazzCashNumber" value={settings.jazzCashNumber || ''} onChange={handleChange} placeholder="03XX-XXXXXXX" accentColor="#22D3EE" />
              </NeonField>
              <NeonField label="Account Name">
                <InputNeon name="jazzCashName" value={settings.jazzCashName || ''} onChange={handleChange} placeholder="Account holder name" accentColor="#22D3EE" />
              </NeonField>
            </div>
            <div className="pt-4 border-t border-white/5 space-y-3">
              <p className="text-xs font-semibold text-gray-300">EasyPaisa</p>
              <NeonField label="Account Number">
                <InputNeon name="easyPaisaNumber" value={settings.easyPaisaNumber || ''} onChange={handleChange} placeholder="03XX-XXXXXXX" accentColor="#22D3EE" />
              </NeonField>
              <NeonField label="Account Name">
                <InputNeon name="easyPaisaName" value={settings.easyPaisaName || ''} onChange={handleChange} placeholder="Account holder name" accentColor="#22D3EE" />
              </NeonField>
            </div>
          </div>
        </AdminCard>

        {/* Right col */}
        <div className="space-y-5">
          {/* API Keys */}
          <AdminCard className="p-5 sm:p-6">
            <SectionHeader icon={Key} label="AI providers" title="Fallback API keys" color="#A78BFA" />
            <div className="space-y-4">
              <NeonField
                label="Groq API Key (Fallback)"
                hint="Used when the user doesn't have their own key configured."
              >
                <InputNeon
                  type="password"
                  name="groqKey"
                  value={settings.groqKey || ''}
                  onChange={handleChange}
                  placeholder="gsk_..."
                  accentColor="#7C3AED"
                  showToggle
                />
              </NeonField>
              <NeonField
                label="Gemini API Key (Fallback)"
                hint="Used when the user doesn't have their own key configured."
              >
                <InputNeon
                  type="password"
                  name="geminiKey"
                  value={settings.geminiKey || ''}
                  onChange={handleChange}
                  placeholder="AIzaSy..."
                  accentColor="#7C3AED"
                  showToggle
                />
              </NeonField>
            </div>
          </AdminCard>

          {/* Announcement */}
          <AdminCard className="p-5 sm:p-6">
            <SectionHeader icon={Megaphone} label="Announcement" title="Dashboard message" color="#67E8F9" />
            <NeonField label="Message" hint="This message will be broadcast to all users on their dashboard.">
              <div
                className="relative rounded-xl overflow-hidden"
                style={{ border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <textarea
                  name="announcement"
                  value={settings.announcement || ''}
                  onChange={handleChange}
                  className="w-full h-24 bg-white/[0.04] px-4 py-3 text-sm text-gray-200 placeholder:text-gray-600 outline-none resize-none"
                  placeholder="Message shown to all users on their dashboard…"
                />
                </div>
            </NeonField>
          </AdminCard>

          {/* Save button */}
          <motion.button
            onClick={handleSave}
            disabled={saving}
            whileHover={{ scale: saving ? 1 : 1.02 }}
            whileTap={{ scale: saving ? 1 : 0.98 }}
            className="shimmer-btn relative w-full py-3.5 rounded-xl font-semibold text-sm text-white overflow-hidden transition-colors duration-300 disabled:opacity-60 group"
            style={{
              background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
              boxShadow: '0 8px 24px rgba(124,58,237,0.35)',
            }}
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 overflow-hidden transition-opacity duration-300">
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-[200%] transition-transform duration-700" />
            </div>
            <span className="relative flex items-center justify-center gap-2.5">
              {saving
                ? <><Loader2 size={14} className="animate-spin" /> Saving…</>
                : <><Save size={14} /> Save settings</>
              }
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
