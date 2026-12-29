import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import {
  CreditCard, CheckCircle2, XCircle, Loader2, ImageIcon, X,
  Clock, CheckCheck, AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
const AdminCard = ({ children, className = '' }) => (
  <section onMouseMove={spot} className={`spotlight-card relative rounded-2xl border border-white/[0.08] bg-white/[0.025] shadow-[0_1px_2px_rgba(0,0,0,0.35)] overflow-hidden ${className}`}>
    {children}
  </section>
);

const StatusPill = ({ status }) => {
  const cfg = {
    approved: { color: '#34d399', label: 'Approved', icon: CheckCheck },
    rejected: { color: '#f87171', label: 'Rejected', icon: XCircle },
    pending:  { color: '#FBBF24', label: 'Pending',  icon: Clock },
  };
  const c = cfg[status] || cfg.pending;
  return (
    <div
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
      style={{ color: c.color, borderColor: `${c.color}30`, background: `${c.color}10` }}
    >
      <c.icon size={11} />
      {c.label}
    </div>
  );
};

export default function AdminPayments() {
  const [payments,     setPayments]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [selectedImg,  setSelectedImg]  = useState(null);

  useEffect(() => { fetchPayments(); }, []);

  const fetchPayments = async () => {
    try {
      const { data } = await adminAPI.getPayments();
      setPayments(data.payments);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    if (!window.confirm(`Are you sure you want to ${action} this payment?`)) return;
    try {
      if (action === 'approve') {
        await adminAPI.approvePayment(id);
      } else {
        const reason = prompt('Reason for rejection:');
        if (reason === null) return;
        await adminAPI.rejectPayment(id, reason);
      }
      fetchPayments();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  const pendingCount  = payments.filter(p => p.status === 'pending').length;
  const approvedCount = payments.filter(p => p.status === 'approved').length;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <p className="text-xs font-medium text-gray-500">Admin</p>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
              <CreditCard size={16} className="text-cyan-300" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Payments</h1>
              <p className="text-sm text-gray-500">
                <span className="text-yellow-400">{pendingCount}</span> pending · <span className="text-emerald-400">{approvedCount}</span> approved
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <AdminCard>
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3">
            <Loader2 size={16} className="text-cyan-300 animate-spin" />
            <span className="text-sm text-gray-500">Loading payments…</span>
          </div>
        ) : (
          <div className="admin-table-wrap overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['User', 'Method & ID', 'Amount', 'Date', 'Proof', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-[11px] font-semibold tracking-wide text-gray-400 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {payments.map((payment, i) => (
                  <motion.tr
                    key={payment._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="hover:bg-white/[0.03] transition-colors duration-200"
                  >
                    {/* User */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-violet-600/80 flex items-center justify-center font-semibold text-xs text-white shrink-0">
                          {payment.userId?.name?.charAt(0) ?? '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{payment.userId?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">{payment.userId?.email || ''}</p>
                        </div>
                      </div>
                    </td>
                    {/* Method & ID */}
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-gray-200">{payment.method}</p>
                      <p className="text-xs text-gray-500">{payment.transactionId}</p>
                    </td>
                    {/* Amount */}
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-emerald-300 tabular-nums whitespace-nowrap">Rs. {payment.amount}</p>
                    </td>
                    {/* Date */}
                    <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                      {format(new Date(payment.date), 'MMM d, yyyy HH:mm')}
                    </td>
                    {/* Proof */}
                    <td className="px-5 py-3.5">
                      {payment.screenshotUrl ? (
                        <button
                          onClick={() => {
                            const apiBase = import.meta.env.VITE_API_URL || '';
                            const base = apiBase.endsWith('/api') ? apiBase.slice(0, -4) : apiBase;
                            const host = base || window.location.origin;
                            setSelectedImg(`${host}/uploads/${payment.screenshotUrl}`);
                          }}
                          className="flex items-center gap-1.5 text-cyan-300 text-xs font-medium hover:text-cyan-200 transition-colors border border-cyan-400/25 rounded-lg px-2.5 py-1.5 bg-cyan-400/[0.06] hover:bg-cyan-400/10"
                        >
                          <ImageIcon size={12} /> View
                        </button>
                      ) : (
                        <span className="text-xs text-gray-600">—</span>
                      )}
                    </td>
                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <StatusPill status={payment.status} />
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      {payment.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAction(payment._id, 'approve')}
                            className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20 transition-colors flex items-center justify-center"
                            title="Approve"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                          <button
                            onClick={() => handleAction(payment._id, 'reject')}
                            className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 hover:bg-rose-500/20 transition-colors flex items-center justify-center"
                            title="Reject"
                          >
                            <XCircle size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {payments.length === 0 && !loading && (
              <div className="flex flex-col items-center py-16 gap-3">
                <CreditCard size={28} className="text-gray-600" />
                <p className="text-sm text-gray-400">No payment requests yet.</p>
                <p className="text-xs text-gray-600">New Pro payment proofs will appear here.</p>
              </div>
            )}
          </div>
        )}
      </AdminCard>

      {/* Receipt image modal */}
      <AnimatePresence>
        {selectedImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
            onClick={() => setSelectedImg(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.8)]"
              onClick={e => e.stopPropagation()}
            >
              <img src={selectedImg} alt="Receipt" className="max-w-full max-h-[90vh] object-contain" />
              <button
                onClick={() => setSelectedImg(null)}
                className="absolute top-3 right-3 w-8 h-8 bg-black/70 rounded-xl border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors"
              >
                <X size={15} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
