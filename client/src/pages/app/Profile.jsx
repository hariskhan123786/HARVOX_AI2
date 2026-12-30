import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore, getPlanLabel, isProUser } from '../../store/authStore';
import { profileAPI, authAPI } from '../../services/api';
import GlassCard from '../../components/ui/GlassCard';
import NeonButton from '../../components/ui/NeonButton';
import PerformanceMonitor from '../../components/performance/PerformanceMonitor';
import {
  Award, Terminal, Zap, Cpu, BarChart2,
  Star, User, History, Crown
} from 'lucide-react';

export default function Profile() {
  const { user } = useAuthStore();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const { loadUser } = useAuthStore();

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAvatar(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64Avatar = reader.result;
        await authAPI.updateProfile({ avatar: base64Avatar });
        await loadUser(); // Re-fetch user to get the new avatar in global state
      } catch (err) {
        console.error('Failed to update avatar', err);
        alert('Failed to update avatar');
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await profileAPI.getData();
        setProfileData(data);
      } catch (err) {
        console.error('Failed to load profile intelligence data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // Real values only. When the API does not return a figure, show an
  // empty state instead of an invented number.
  const numOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const userXP = numOrNull(profileData?.achievements?.xp);
  const userLevel = numOrNull(profileData?.achievements?.level);
  const hasProgress = userXP !== null && userLevel !== null;
  const xpInCurrentLevel = hasProgress ? userXP % 1000 : 0;
  const xpNeededForNextLevel = hasProgress ? 1000 - xpInCurrentLevel : null;
  const progressionPercent = hasProgress ? (xpInCurrentLevel / 1000) * 100 : 0;

  const totalChats = numOrNull(profileData?.analytics?.totalChats);
  const generatedCodeCount = numOrNull(profileData?.analytics?.generatedCodeCount);
  const debuggingSessions = numOrNull(profileData?.analytics?.debuggingSessions);
  const fmtCount = (v) => (v === null ? '—' : v.toLocaleString());

  const userRolePill = user?.role === 'admin' ? 'ADMIN' : isProUser(user) ? 'PRO MEMBER' : 'FREE MEMBER';

  const dbBadges = Array.isArray(profileData?.achievements?.badges) ? profileData.achievements.badges : [];
  const achievements = dbBadges.map((badge) => ({
    title: badge?.name || 'Achievement',
    desc: badge?.description || '',
  }));

  const dbActivityLog = Array.isArray(profileData?.analytics?.activityLog) ? profileData.analytics.activityLog : [];
  const activities = dbActivityLog.map((log) => {
    const timeDiff = Math.abs(new Date() - new Date(log.date));
    const mins = Math.floor(timeDiff / (1000 * 60));
    const hours = Math.floor(mins / 60);
    let timeStr = 'Just now';
    if (Number.isNaN(mins)) timeStr = '';
    else if (hours > 24) timeStr = `${Math.floor(hours / 24)}d ago`;
    else if (hours > 0) timeStr = `${hours}h ago`;
    else if (mins > 0) timeStr = `${mins}m ago`;
    return {
      time: timeStr,
      type: (log.actionType || 'activity').replace(/_/g, ' ').toUpperCase(),
      action: log.details || '',
    };
  });

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="font-orbitron text-2xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-neon">
          Your Profile
        </h1>
        <p className="text-xs text-muted">Your account details and activity, as recorded by HARVOX</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2-Span on Desktop) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Holographic User identity header card */}
          <GlassCard hover={false} className="border-neon-purple/20 bg-secondary/40 p-6 relative overflow-hidden">
            {/* Corner cybernetic accents */}
            <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-neon-blue/20 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-neon-purple/20 pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
              
              {/* Glowing Avatar with Laser Scanning Effect */}
              <div className="relative group shrink-0">
                <div className="absolute -inset-1 rounded-2xl bg-gradient-neon blur opacity-40 group-hover:opacity-60 transition duration-500"></div>
                <div className="relative w-24 h-24 rounded-2xl border border-neon-blue/30 bg-[#05070D]/90 p-1 flex items-center justify-center overflow-hidden">
                  
                  {/* Cyber Laser Scanner */}
                  <div className="absolute left-0 w-full h-[2px] bg-neon-blue/80 shadow-[0_0_8px_rgba(0,240,255,0.8)] animate-scanLine pointer-events-none z-10" />

                  {user?.avatar ? (
                    <img 
                      src={user.avatar} 
                      alt="Profile photo" 
                      className={`h-full w-full object-cover rounded-xl ${uploadingAvatar ? 'opacity-50' : ''}`}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl bg-gradient-to-br from-neon-purple/20 to-neon-blue/20 flex flex-col items-center justify-center">
                      <User className={`w-10 h-10 text-neon-blue ${uploadingAvatar ? 'opacity-50' : ''}`} />
                    </div>
                  )}
                  {/* Cyber Dot circle */}
                  <div className="absolute inset-0 border border-white/5 border-dashed rounded-xl animate-[spin_40s_linear_infinite]" />
                  
                  {/* Hover Overlay for Upload */}
                  <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-xl z-20">
                    <span className="text-[9px] font-orbitron font-bold text-white uppercase tracking-widest text-center whitespace-pre-line">
                      {uploadingAvatar ? 'UPLOADING...' : 'CHANGE\nAVATAR'}
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} disabled={uploadingAvatar} />
                  </label>
                </div>
              </div>

              {/* User Identity Parameters */}
              <div className="space-y-3 text-center md:text-left flex-1">
                <div className="flex flex-col md:flex-row md:items-center gap-2">
                  <h2 className="font-orbitron text-xl font-bold tracking-widest text-white">
                    {user?.name || 'Your profile'}
                  </h2>
                  <span className="inline-block px-3 py-0.5 rounded text-[9px] font-orbitron font-bold tracking-widest bg-amber-400/10 border border-amber-400/30 text-amber-400 uppercase w-fit mx-auto md:mx-0">
                    {userRolePill}
                  </span>
                </div>
                
                <p className="text-xs text-muted font-poppins leading-relaxed max-w-xl">
                  {user?.bio || 'No bio added yet. You can add one in Settings.'}
                </p>

                {/* Neural Address & Badges */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  {hasProgress ? (
                    <>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-neon-purple/30 bg-neon-purple/10 text-neon-purple font-orbitron text-[10px] font-bold">
                        <Zap size={11} className="text-neon-pink" />
                        Level {userLevel}
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-orbitron text-[10px] font-bold">
                        <Star size={11} />
                        {userXP.toLocaleString()} XP
                      </div>
                    </>
                  ) : (
                    <p className="text-[10px] text-muted">{loading ? 'Loading progress…' : 'Progress data is not available yet.'}</p>
                  )}
                </div>

                {/* Compact account summary keeps core profile information scannable. */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-left">
                  <div className="rounded-lg border border-white/5 bg-black/15 px-3 py-2">
                    <p className="text-[11px] font-mono tracking-widest text-gray-600">ACCOUNT EMAIL</p>
                    <p className="mt-1 truncate text-[10px] font-medium text-gray-300">{user?.email || 'Not connected'}</p>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-black/15 px-3 py-2">
                    <p className="text-[11px] font-mono tracking-widest text-gray-600">ACCOUNT TYPE</p>
                    <p className="mt-1 text-[10px] font-medium text-gray-300 capitalize">{user?.role || 'Member'}</p>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-black/15 px-3 py-2">
                    <p className="text-[11px] font-mono tracking-widest text-gray-600">MEMBERSHIP</p>
                    <p className="mt-1 text-[10px] font-medium text-neon-blue capitalize">{getPlanLabel(user)} plan</p>
                  </div>
                </div>
              </div>

            </div>
          </GlassCard>

          {/* Performance Stats Cards with Vector Sparklines */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Stat 1 */}
            <GlassCard hover={true} className="border-white/5 py-4 px-5 flex flex-col justify-between relative overflow-hidden">
              <div className="flex justify-between items-start">
                <p className="text-[10px] font-orbitron tracking-widest text-muted uppercase">AI Interactions</p>
                <div className="w-7 h-7 rounded-lg bg-neon-blue/10 flex items-center justify-center border border-neon-blue/30 text-neon-blue">
                  <Terminal size={14} />
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="font-orbitron text-2xl font-bold tracking-wider text-white">
                    {fmtCount(totalChats)}
                  </p>
                  <span className="text-[9px] font-mono text-muted mt-1 block">
                    {totalChats === null ? 'No data yet' : 'Recorded on your account'}
                  </span>
                </div>
              </div>
            </GlassCard>

            {/* Stat 2 */}
            <GlassCard hover={true} className="border-white/5 py-4 px-5 flex flex-col justify-between relative overflow-hidden">
              <div className="flex justify-between items-start">
                <p className="text-[10px] font-orbitron tracking-widest text-muted uppercase">Code Generations</p>
                <div className="w-7 h-7 rounded-lg bg-neon-purple/10 flex items-center justify-center border border-neon-purple/30 text-neon-purple">
                  <Cpu size={14} />
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="font-orbitron text-2xl font-bold tracking-wider text-white">
                    {fmtCount(generatedCodeCount)}
                  </p>
                  <span className="text-[9px] font-mono text-muted mt-1 block">
                    {generatedCodeCount === null ? 'No data yet' : 'Recorded on your account'}
                  </span>
                </div>
              </div>
            </GlassCard>

            {/* Stat 3 */}
            <GlassCard hover={true} className="border-white/5 py-4 px-5 flex flex-col justify-between relative overflow-hidden">
              <div className="flex justify-between items-start">
                <p className="text-[10px] font-orbitron tracking-widest text-muted uppercase">Debugging Sessions</p>
                <div className="w-7 h-7 rounded-lg bg-amber-400/10 flex items-center justify-center border border-amber-400/30 text-amber-400">
                  <BarChart2 size={14} />
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="font-orbitron text-2xl font-bold tracking-wider text-white">
                    {fmtCount(debuggingSessions)}
                  </p>
                  <span className="text-[9px] font-mono text-muted mt-1 block">
                    {debuggingSessions === null ? 'No data yet' : 'Recorded on your account'}
                  </span>
                </div>
              </div>
            </GlassCard>

          </div>

          {/* Recent Pulse Timeline */}
          <GlassCard hover={false} className="border-white/5 p-6">
            <div className="flex justify-between items-center mb-5 pb-2 border-b border-white/5">
              <h3 className="font-orbitron text-sm font-semibold tracking-wider flex items-center gap-2">
                <History className="w-4 h-4 text-neon-blue" /> Recent Activity
              </h3>

            </div>

            {activities.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">{loading ? 'Loading activity…' : 'No activity recorded yet. Your recent HARVOX activity will appear here.'}</p>
            ) : (
            <div className="space-y-5 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-white/10">
              {activities.map((act, i) => (
                <div key={i} className="flex gap-4 items-start text-xs relative pl-8">
                  <div className="absolute left-[9px] top-1.5 w-1.5 h-1.5 rounded-full bg-neon-blue border border-[#05070D] shadow-[0_0_8px_#22D3EE]" />
                  <span className="font-mono text-muted text-[10px] w-20 shrink-0 pt-0.5">{act.time}</span>
                  <div className="space-y-1.5 flex-1">
                    <span className="text-[9px] font-orbitron font-bold text-neon-purple tracking-widest">{act.type}</span>
                    <p className="text-white font-poppins text-xs font-medium leading-relaxed">{act.action}</p>
                  </div>
                </div>
              ))}
            </div>
            )}
          </GlassCard>

        </div>

        {/* Right Column Section */}
        <div className="lg:col-span-1 space-y-6">
          <PerformanceMonitor />
          
          {/* Progress (real API values only) */}
          <GlassCard hover={false} className="border-white/5 p-6 space-y-5">
            <h3 className="font-orbitron text-xs font-semibold tracking-widest text-muted uppercase">
              Your Progress
            </h3>
            {hasProgress ? (
              <div className="space-y-3.5">
                <div className="flex justify-between items-end">
                  <span className="font-orbitron text-xs font-bold text-white">Level {userLevel}</span>
                  <span className="text-[9px] font-mono text-muted">{xpNeededForNextLevel.toLocaleString()} XP to Level {userLevel + 1}</span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden border border-white/5 p-[1px]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressionPercent}%` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-neon-blue to-neon-purple rounded-full"
                  />
                </div>
                <p className="text-[10px] text-muted">{userXP.toLocaleString()} XP recorded on your account.</p>
              </div>
            ) : (
              <p className="text-xs text-muted leading-relaxed">
                {loading ? 'Loading progress…' : 'Level and XP data is not available yet, so no scores are shown here. Skill insights will appear only when real activity data is connected.'}
              </p>
            )}
          </GlassCard>

          {/* Achievements (real badges only) */}
          <GlassCard hover={false} className="border-white/5 p-6">
            <div className="flex justify-between items-end mb-4">
              <h3 className="font-orbitron text-xs font-semibold tracking-widest text-muted uppercase">
                Achievements
              </h3>
              {achievements.length > 0 && <span className="text-[10px] font-mono text-white">{achievements.length}</span>}
            </div>
            {achievements.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                {loading ? 'Loading achievements…' : 'No achievements recorded yet. Badges you earn will appear here.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {achievements.map((ach, idx) => (
                  <div key={idx} className="flex items-start gap-3 rounded-xl border border-white/5 bg-secondary/20 px-3 py-2.5">
                    <Award size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{ach.title}</p>
                      {ach.desc && <p className="text-[10px] text-muted mt-0.5 leading-relaxed">{ach.desc}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Membership (real plan) */}
          <GlassCard hover={false} className="border-neon-blue/20 bg-gradient-to-b from-[#0e1424] to-[#0c0f17] p-6 text-center relative overflow-hidden">
            <div className="relative mx-auto w-14 h-14 flex items-center justify-center mb-4 rounded-full border border-neon-blue/30 bg-neon-blue/10">
              <Crown size={22} className="text-neon-blue" />
            </div>
            <div className="space-y-1.5 relative z-10">
              <h4 className="font-orbitron text-xs font-bold text-white tracking-widest uppercase">
                {getPlanLabel(user)} Plan
              </h4>
              <p className="text-[10px] text-muted font-poppins leading-normal px-2">
                This is the plan currently recorded on your account.
              </p>
            </div>
          </GlassCard>

        </div>

      </div>
    </div>
  );
}
