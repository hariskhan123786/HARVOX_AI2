import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore, getPlanLabel, isProUser } from '../../store/authStore';
import { profileAPI, authAPI } from '../../services/api';
import GlassCard from '../../components/ui/GlassCard';
import {
  Award, MessageSquare, Code2, Bug, History, Crown, Camera, Pencil,
  MapPin, Briefcase, Mail, ShieldCheck, Settings as SettingsIcon,
  CreditCard, Check, X, Globe, Github, Linkedin, Twitter, Sparkles,
} from 'lucide-react';

/* Professional profile (Haris approved this look 2026-12-30): gradient cover
   banner, clean cards, readable type, real data only. Login design unchanged. */

const inputCls =
  'w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 outline-none transition focus:border-neon-blue/60 focus:ring-2 focus:ring-neon-blue/20';
const labelCls = 'mb-1.5 block text-xs font-medium text-gray-400';

export default function Profile() {
  const { user, loadUser } = useAuthStore();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);
  const [form, setForm] = useState({ name: '', bio: '', location: '', developerRole: '' });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await profileAPI.getData();
        setProfileData(data);
      } catch (err) {
        console.error('Failed to load profile data', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openEdit = () => {
    setForm({
      name: user?.name || '',
      bio: user?.bio || '',
      location: user?.location || '',
      developerRole: user?.developerRole || '',
    });
    setSaveMsg(null);
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!form.name.trim()) { setSaveMsg({ ok: false, text: 'Name cannot be empty.' }); return; }
    setSaving(true);
    try {
      // Same payload shape Settings already saves successfully.
      await authAPI.updateProfile({
        name: form.name.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        developerRole: form.developerRole.trim(),
        experienceLevel: user?.experienceLevel || 'intermediate',
        skills: Array.isArray(user?.skills) ? user.skills : [],
        socialLinks: user?.socialLinks || { github: '', linkedin: '', twitter: '', website: '' },
      });
      await loadUser();
      setSaveMsg({ ok: true, text: 'Profile updated.' });
      setEditing(false);
    } catch (err) {
      setSaveMsg({ ok: false, text: err?.response?.data?.message || 'Could not save. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setSaveMsg({ ok: false, text: 'Please choose an image file.' }); return; }
    if (file.size > 2 * 1024 * 1024) { setSaveMsg({ ok: false, text: 'Image must be under 2 MB.' }); return; }
    setUploadingAvatar(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await authAPI.updateProfile({ avatar: reader.result });
        await loadUser();
        setAvatarError(false);
        setSaveMsg({ ok: true, text: 'Profile photo updated.' });
      } catch (err) {
        setSaveMsg({ ok: false, text: 'Failed to update photo. Please try again.' });
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const numOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const userXP = numOrNull(profileData?.achievements?.xp);
  const userLevel = numOrNull(profileData?.achievements?.level);
  const hasProgress = userXP !== null && userLevel !== null;
  const xpInLevel = hasProgress ? userXP % 1000 : 0;
  const progressionPercent = hasProgress ? (xpInLevel / 1000) * 100 : 0;

  const stats = [
    { label: 'AI Interactions', value: numOrNull(profileData?.analytics?.totalChats), icon: MessageSquare, tint: 'text-neon-blue bg-neon-blue/10 border-neon-blue/25' },
    { label: 'Code Generations', value: numOrNull(profileData?.analytics?.generatedCodeCount), icon: Code2, tint: 'text-neon-purple bg-neon-purple/10 border-neon-purple/25' },
    { label: 'Debugging Sessions', value: numOrNull(profileData?.analytics?.debuggingSessions), icon: Bug, tint: 'text-amber-300 bg-amber-400/10 border-amber-400/25' },
  ];

  const achievements = (Array.isArray(profileData?.achievements?.badges) ? profileData.achievements.badges : [])
    .map((b) => ({ title: b?.name || 'Achievement', desc: b?.description || '' }));

  const activities = (Array.isArray(profileData?.analytics?.activityLog) ? profileData.analytics.activityLog : [])
    .map((log) => {
      const mins = Math.floor(Math.abs(Date.now() - new Date(log.date)) / 60000);
      let time = 'Just now';
      if (Number.isNaN(mins)) time = '';
      else if (mins >= 1440) time = `${Math.floor(mins / 1440)}d ago`;
      else if (mins >= 60) time = `${Math.floor(mins / 60)}h ago`;
      else if (mins > 0) time = `${mins}m ago`;
      return { time, type: (log.actionType || 'activity').replace(/_/g, ' '), action: log.details || '' };
    });

  const skills = Array.isArray(user?.skills) ? user.skills.filter(Boolean) : [];
  const socials = [
    { key: 'github', label: 'GitHub', icon: Github, href: user?.socialLinks?.github },
    { key: 'linkedin', label: 'LinkedIn', icon: Linkedin, href: user?.socialLinks?.linkedin },
    { key: 'twitter', label: 'Twitter / X', icon: Twitter, href: user?.socialLinks?.twitter },
    { key: 'website', label: 'Website', icon: Globe, href: user?.socialLinks?.website },
  ].filter((s) => s.href);

  const initials = useMemo(() => {
    const parts = (user?.name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'H';
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }, [user?.name]);

  // Completeness from real filled fields only.
  const completenessFields = [user?.avatar, user?.name, user?.bio, user?.location, user?.developerRole, skills.length > 0, socials.length > 0];
  const completeness = Math.round((completenessFields.filter(Boolean).length / completenessFields.length) * 100);

  const rolePill = user?.role === 'admin' ? 'Admin' : isProUser(user) ? 'Pro member' : 'Free member';

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">Profile</h1>
          <p className="mt-1 text-sm text-muted">Your account, activity and progress on HARVOX.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/app/settings" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-gray-200 transition hover:bg-white/10">
            <SettingsIcon size={16} /> Settings
          </Link>
          <button onClick={openEdit} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-neon-purple/25 transition hover:opacity-90">
            <Pencil size={16} /> Edit profile
          </button>
        </div>
      </div>

      {saveMsg && (
        <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${saveMsg.ok ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-red-400/30 bg-red-400/10 text-red-200'}`}>
          {saveMsg.text}
        </div>
      )}

      {/* Identity header */}
      <GlassCard hover={false} className="relative overflow-hidden border-white/10 bg-[#10131d] p-0">
        <div aria-hidden className="h-28 bg-gradient-to-r from-[#2a0a5e] via-[#1b2450] to-[#063a4a] sm:h-32"><div className="h-full w-full bg-[radial-gradient(circle_at_20%_40%,rgba(124,58,237,0.55),transparent_45%),radial-gradient(circle_at_85%_70%,rgba(34,211,238,0.45),transparent_45%)]" /></div>
        <div className="relative px-6 pb-6 sm:px-7 sm:pb-7">
          <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end">
            <div className="relative shrink-0">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border-4 border-[#10131d] bg-[#7C3AED] sm:h-28 sm:w-28">
                {user?.avatar && !avatarError ? (
                  <img src={user.avatar} alt="Profile photo" className={`h-full w-full object-cover ${uploadingAvatar ? 'opacity-50' : ''}`} onError={() => setAvatarError(true)} />
                ) : (
                  <span className="text-3xl font-bold text-white">{initials}</span>
                )}
              </div>
              <label title="Change profile photo" className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141926] text-gray-200 shadow-lg transition hover:bg-[#1c2336]">
                <Camera size={16} />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} disabled={uploadingAvatar} />
              </label>
            </div>
            <div className="min-w-0 flex-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="truncate text-2xl font-bold text-white sm:text-[28px]">{user?.name || 'Your profile'}</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-neon-blue/40 bg-neon-blue/10 px-3 py-1 text-xs font-semibold text-neon-blue">
                  <ShieldCheck size={12} /> {rolePill}
                </span>
                {hasProgress && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-gray-300">
                    <Sparkles size={12} className="text-amber-300" /> Level {userLevel} · {userXP.toLocaleString()} XP
                  </span>
                )}
              </div>
              {(user?.developerRole || user?.location) && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-400">
                  {user?.developerRole && <span className="inline-flex items-center gap-1.5"><Briefcase size={14} /> {user.developerRole}</span>}
                  {user?.location && <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {user.location}</span>}
                </p>
              )}
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-300">
                {user?.bio || 'Add a short bio so your profile feels complete — tap Edit profile.'}
              </p>
              {socials.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {socials.map(({ key, label, icon: Icon, href }) => (
                    <a key={key} href={href.startsWith('http') ? href : `https://${href}`} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-200 transition hover:bg-white/10">
                      <Icon size={14} /> {label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Account facts */}
          <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
            <div className="">
              <dt className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Email</dt>
              <dd className="mt-1 flex items-center gap-1.5 truncate text-sm text-gray-200"><Mail size={14} className="shrink-0 text-gray-500" />{user?.email || 'Not connected'}</dd>
            </div>
            <div className="">
              <dt className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Account type</dt>
              <dd className="mt-1 text-sm capitalize text-gray-200">{user?.role || 'Member'}</dd>
            </div>
            <div className="">
              <dt className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Plan</dt>
              <dd className="mt-1 text-sm font-medium text-neon-blue">{getPlanLabel(user)} plan</dd>
            </div>
          </dl>
        </div>
      </GlassCard>

      {/* Edit form */}
      {editing && (
        <GlassCard hover={false} className="border-white/10 bg-[#10131d] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Edit profile</h3>
            <button onClick={() => setEditing(false)} aria-label="Close edit form" className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white/10 hover:text-white"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="profile-name">Full name</label>
              <input id="profile-name" className={inputCls} value={form.name} maxLength={80}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your name" />
            </div>
            <div>
              <label className={labelCls} htmlFor="profile-role">Role / title</label>
              <input id="profile-role" className={inputCls} value={form.developerRole} maxLength={80}
                onChange={(e) => setForm((f) => ({ ...f, developerRole: e.target.value }))} placeholder="e.g. Full Stack Developer" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="profile-bio">Bio</label>
              <textarea id="profile-bio" rows={3} maxLength={300} className={`${inputCls} resize-none`} value={form.bio}
                onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} placeholder="A short line about you and what you build…" />
              <p className="mt-1 text-right text-xs text-gray-500">{form.bio.length}/300</p>
            </div>
            <div>
              <label className={labelCls} htmlFor="profile-location">Location</label>
              <input id="profile-location" className={inputCls} value={form.location} maxLength={80}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="City, Country" />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={saveEdit} disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
              <Check size={16} /> {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button onClick={() => setEditing(false)} disabled={saving}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10 disabled:opacity-50">
              Cancel
            </button>
            <p className="w-full text-xs text-gray-500">Skills and social links can be updated in Settings.</p>
          </div>
        </GlassCard>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tint }) => (
          <GlassCard key={label} hover className="relative overflow-hidden border-white/10 bg-[#10131d] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">{label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${tint}`}><Icon size={17} /></span>
            </div>
            <p className="mt-3 text-4xl font-bold text-white">{value === null ? '—' : value.toLocaleString()}</p>
            <p className="mt-1 text-xs text-gray-500">{value === null ? (loading ? 'Loading…' : 'No data recorded yet') : 'Recorded on your account'}</p>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Activity */}
        <GlassCard hover={false} className="border-white/10 bg-[#10131d] p-5 sm:p-6 lg:col-span-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white"><History size={18} className="text-neon-blue" /> Recent activity</h3>
          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">{loading ? 'Loading activity…' : 'No activity recorded yet. Your recent HARVOX activity will appear here.'}</p>
          ) : (
            <ul className="mt-4 divide-y divide-white/5">
              {activities.map((act, i) => (
                <li key={i} className="flex gap-4 py-3.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-neon-blue shadow-[0_0_8px_#22D3EE]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium capitalize text-white">{act.type}</p>
                    {act.action && <p className="mt-0.5 break-words text-sm leading-relaxed text-gray-400">{act.action}</p>}
                  </div>
                  {act.time && <span className="shrink-0 text-xs text-gray-500">{act.time}</span>}
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <div className="space-y-5">
          {/* Completeness + progress */}
          <GlassCard hover={false} className="border-white/10 bg-[#10131d] p-5 sm:p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-white">Profile completeness</h3>
              <span className="text-sm font-semibold text-neon-blue">{completeness}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
              <motion.div initial={{ width: 0 }} animate={{ width: `${completeness}%` }} transition={{ duration: 0.9, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-blue" />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-gray-500">
              {completeness === 100 ? 'Your profile is complete.' : 'Add a photo, bio, role, location, skills and links to complete it.'}
            </p>
            {hasProgress && (
              <div className="mt-5 border-t border-white/5 pt-4">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-white">Level {userLevel}</span>
                  <span className="text-xs text-gray-500">{(1000 - xpInLevel).toLocaleString()} XP to Level {userLevel + 1}</span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/5">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${progressionPercent}%` }} transition={{ duration: 1.1, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-neon-blue to-neon-purple" />
                </div>
              </div>
            )}
          </GlassCard>

          {/* Skills */}
          <GlassCard hover={false} className="border-white/10 bg-[#10131d] p-5 sm:p-6">
            <h3 className="text-base font-semibold text-white">Skills</h3>
            {skills.length === 0 ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">No skills added yet. Add them in <Link to="/app/settings" className="font-medium text-neon-blue hover:underline">Settings</Link>.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span key={s} className="rounded-full border border-neon-purple/30 bg-neon-purple/10 px-3 py-1 text-xs font-medium text-purple-200">{s}</span>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Achievements */}
          <GlassCard hover={false} className="border-white/10 bg-[#10131d] p-5 sm:p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-white">Achievements</h3>
              {achievements.length > 0 && <span className="text-sm text-gray-400">{achievements.length}</span>}
            </div>
            {achievements.length === 0 ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">{loading ? 'Loading achievements…' : 'No achievements recorded yet. Badges you earn will appear here.'}</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {achievements.map((ach, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-3">
                    <Award size={18} className="mt-0.5 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{ach.title}</p>
                      {ach.desc && <p className="mt-0.5 text-xs leading-relaxed text-gray-400">{ach.desc}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          {/* Plan */}
          <GlassCard hover={false} className="border-neon-blue/30 bg-gradient-to-b from-neon-purple/15 via-[#10182c] to-[#0c0f17] p-5 text-center sm:p-6">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-neon-blue/30 bg-neon-blue/10">
              <Crown size={22} className="text-neon-blue" />
            </span>
            <h3 className="mt-3 text-base font-semibold text-white">{getPlanLabel(user)} plan</h3>
            <p className="mt-1 text-sm text-muted">The plan currently recorded on your account.</p>
            <Link to="/app/billing" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neon-blue/30 bg-neon-blue/10 px-4 py-2 text-sm font-semibold text-neon-blue transition hover:bg-neon-blue/20">
              <CreditCard size={16} /> Manage billing
            </Link>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
