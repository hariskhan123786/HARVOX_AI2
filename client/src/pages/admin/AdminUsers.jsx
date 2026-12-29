import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { Shield, UserX, UserCheck, Search, Loader2, Users, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
const AdminCard = ({ children, className = '' }) => (
  <section onMouseMove={spot} className={`spotlight-card relative rounded-2xl border border-white/[0.08] bg-white/[0.025] shadow-[0_1px_2px_rgba(0,0,0,0.35)] overflow-hidden ${className}`}>
    {children}
  </section>
);

const RoleBadge = ({ role }) => {
  const cfg = {
    admin: { color: '#A78BFA', label: 'Admin' },
    pro:   { color: '#FBBF24', label: 'Pro' },
    free:  { color: '#94A3B8', label: 'Free' },
  };
  const c = cfg[role] || cfg.free;
  return (
    <span
      className="inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full border"
      style={{ color: c.color, borderColor: `${c.color}40`, background: `${c.color}12` }}
    >
      {c.label}
    </span>
  );
};

export default function AdminUsers() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  useEffect(() => { fetchUsers(); }, [search]);

  const fetchUsers = async () => {
    try {
      const { data } = await adminAPI.getUsers({ search, limit: 50 });
      setUsers(data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleBan = async (id) => {
    try {
      const { data } = await adminAPI.toggleBan(id);
      setUsers(users.map(u => u._id === id ? { ...u, isBanned: data.user.isBanned } : u));
    } catch (err) { console.error(err); }
  };

  const updateRole = async (id, role) => {
    try {
      await adminAPI.updateRole(id, role);
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <p className="text-xs font-medium text-gray-500">Admin</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
              <Shield size={16} className="text-violet-300" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Users</h1>
              <p className="text-sm text-gray-500">{users.length} registered users</p>
            </div>
          </div>
 
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
            <input
              type="text"
              placeholder="Search users by name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-200 placeholder:text-gray-600 outline-none focus:border-violet-400/60 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <AdminCard>
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3">
            <Loader2 size={16} className="text-violet-300 animate-spin" />
            <span className="text-sm text-gray-500">Loading users…</span>
          </div>
        ) : (
          <div className="admin-table-wrap overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['User', 'Role', 'Subscription', 'Joined', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-[11px] font-semibold tracking-wide text-gray-400 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {users.map((user, i) => (
                  <motion.tr
                    key={user._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="hover:bg-white/[0.03] transition-colors duration-200 group"
                  >
                    {/* User */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-violet-600/80 flex items-center justify-center font-semibold text-xs text-white shrink-0">
                          {user.name?.charAt(0) ?? '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    {/* Role */}
                    <td className="px-5 py-3.5">
                      <div className="relative">
                        <select
                          value={user.role}
                          onChange={(e) => updateRole(user._id, e.target.value)}
                          className="bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-2 pr-7 outline-none text-xs text-gray-200 appearance-none cursor-pointer hover:border-violet-400/40 transition-colors"
                          disabled={user.role === 'admin'}
                        >
                          <option value="free">Free</option>
                          <option value="pro">Pro</option>
                          <option value="admin">Admin</option>
                        </select>
                        <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" />
                      </div>
                    </td>
                    {/* Subscription */}
                    <td className="px-5 py-3.5">
                      <RoleBadge role={user.subscription} />
                    </td>
                    {/* Joined */}
                    <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                      {format(new Date(user.createdAt), 'MMM d, yyyy')}
                    </td>
                    {/* Status */}
                    <td className="px-5 py-3.5">
                      {user.isBanned ? (
                        <div className="flex items-center gap-1.5 text-rose-300 text-xs font-medium">
                          <UserX size={11} />
                          <span>Banned</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-medium">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span>Active</span>
                        </div>
                      )}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => toggleBan(user._id)}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors duration-200"
                          style={user.isBanned ? {
                            borderColor: 'rgba(52,211,153,0.3)',
                            color: '#34d399',
                            background: 'rgba(52,211,153,0.06)',
                          } : {
                            borderColor: 'rgba(248,113,113,0.3)',
                            color: '#f87171',
                            background: 'rgba(248,113,113,0.06)',
                          }}
                        >
                          {user.isBanned ? 'Unban' : 'Ban'}
                        </button>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {users.length === 0 && !loading && (
              <div className="flex flex-col items-center py-16 gap-3">
                <Users size={28} className="text-gray-600" />
                <p className="text-sm text-gray-400">No users found.</p>
                <p className="text-xs text-gray-600">Try a different search.</p>
              </div>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
