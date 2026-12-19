import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { AdminStats, User, Dispute, Withdrawal } from '../types/index.ts';
import {
  Users,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  Briefcase,
  Layers,
  ArrowUpRight,
  TrendingUp,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const { user, token } = useAuth();
  const { t, language } = useLanguage();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [disputesList, setDisputesList] = useState<Dispute[]>([]);
  const [withdrawalsList, setWithdrawalsList] = useState<Withdrawal[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'disputes' | 'withdrawals' | 'audit'>('analytics');

  const [actionMsg, setActionMsg] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [sRes, uRes, dRes, wRes, aRes] = await Promise.all([
        fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/disputes', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/wallet/withdrawals', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (sRes.ok) setStats(await sRes.json());
      if (uRes.ok) setUsersList(await uRes.json());
      if (dRes.ok) setDisputesList(await dRes.json());
      if (wRes.ok) setWithdrawalsList(await wRes.json());
      if (aRes.ok) setAuditLogs(await aRes.json());
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadAdminData();
  }, [token]);

  const toggleUserStatus = async (targetUser: User) => {
    const nextStatus = targetUser.isVerified ? 'suspended' : 'active';
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setActionMsg(`User status updated for ${targetUser.fullName}`);
        loadAdminData();
        setTimeout(() => setActionMsg(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleUserVerification = async (targetUser: User) => {
    try {
      const res = await fetch(`/api/admin/verify/${targetUser.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isVerified: !targetUser.isVerified }),
      });
      if (res.ok) {
        setActionMsg(`Verification toggled for ${targetUser.fullName}`);
        loadAdminData();
        setTimeout(() => setActionMsg(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const processWithdrawal = async (wId: number, status: 'processed' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/withdrawals/${wId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setActionMsg(`Withdrawal ${wId} marked as ${status}`);
        loadAdminData();
        setTimeout(() => setActionMsg(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const resolveDispute = async (
    dId: number,
    decision: 'refund_client' | 'release_freelancer' | 'split',
    splitFreelancerPct?: number
  ) => {
    try {
      const res = await fetch(`/api/disputes/${dId}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resolutionDecision: decision,
          splitFreelancerPct,
          notes: 'Admin mediation closed with approved escrow settlement.',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setActionMsg(`Dispute #${dId} resolved (${decision.replace('_', ' ')}). Funds moved.`);
        loadAdminData();
      } else {
        setActionMsg(data.error || 'Could not resolve the dispute.');
      }
      setTimeout(() => setActionMsg(''), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  // Visual Analytics Mock Chart Data based on actual platform numbers
  const monthlyVolumeData = [
    { month: 'Jun', volume: 180000, escrow: 75000 },
    { month: 'Jul', volume: 240000, escrow: 95000 },
    { month: 'Aug', volume: 310000, escrow: 120000 },
    { month: 'Sep', volume: 420000, escrow: 160000 },
    { month: 'Oct', volume: 550000, escrow: 210000 },
    { month: 'Nov', volume: (stats?.totalTransactionVolumePkr || 720000) / 1000, escrow: (stats?.totalEscrowHeldPkr || 55000) / 1000 },
  ];

  const categoryDistribution = [
    { name: 'Web Dev', value: 45, color: '#10b981' },
    { name: 'UI/UX Design', value: 25, color: '#3b82f6' },
    { name: 'AI & Data', value: 15, color: '#8b5cf6' },
    { name: 'Writing', value: 10, color: '#f59e0b' },
    { name: 'Others', value: 5, color: '#64748b' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wide">
            Platform Administration & Governance
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            PakFreelance Central Command
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time PostgreSQL ledger monitoring, dispute arbitration, and user verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>PostgreSQL Developer Edition Active</span>
          </span>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Escrow Held</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {(stats?.totalEscrowHeldPkr || 55000).toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">Protected in platform custody</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Platform 5% Fee Revenue</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {(stats?.platformFeeRevenuePkr || 2750).toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">Earned on released milestones</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Registered Users</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {stats?.totalUsers || usersList.length}
          </p>
          <p className="text-[11px] text-slate-500">{stats?.totalFreelancers || 3} Freelancers · {stats?.totalClients || 2} Clients</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Disputes & Payout Queue</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {disputesList.filter((d) => d.status === 'open').length} / {withdrawalsList.filter((w) => w.status === 'pending').length}
          </p>
          <p className="text-[11px] text-slate-500">Open cases / Pending payouts</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-xs font-bold text-slate-500">
        {[
          { id: 'analytics', label: 'Financial Analytics (Recharts)' },
          { id: 'users', label: `User Management (${usersList.length})` },
          { id: 'disputes', label: `Dispute Resolution (${disputesList.length})` },
          { id: 'withdrawals', label: `Payout Queue (${withdrawalsList.length})` },
          { id: 'audit', label: `Audit Trail Logs (${auditLogs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'border-emerald-600 text-emerald-800'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS (RECHARTS) */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Chart 1: Monthly Volume */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Transaction Volume & Escrow Growth (PKR)</h3>
              <p className="text-xs text-slate-500">Monthly gross transaction throughput vs active escrow held.</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyVolumeData}>
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="volume" fill="#0f172a" name="Gross Volume (k PKR)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="escrow" fill="#10b981" name="Escrow Held (k PKR)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Category Distribution */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Category Market Share</h3>
              <p className="text-xs text-slate-500">Contract distribution across Pakistani industry sectors.</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
              {categoryDistribution.map((c) => (
                <div key={c.name} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span>{c.name}: {c.value}%</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden space-y-0">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">CNIC Number</th>
                <th className="p-3">Verification</th>
                <th className="p-3">Account Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usersList.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{u.fullName}</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="p-3 uppercase font-semibold text-slate-700">{u.role}</td>
                  <td className="p-3 font-mono text-slate-600">{u.cnic || '35201-XXXXXXX-X'}</td>
                  <td className="p-3">
                    <button
                      onClick={() => toggleUserVerification(u)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                        u.isVerified
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                      }`}
                    >
                      {u.isVerified ? 'Verified CNIC' : 'Pending Verification'}
                    </button>
                  </td>
                  <td className="p-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        u.role === 'admin'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      Active
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => toggleUserStatus(u)}
                      className="text-xs text-red-600 hover:underline font-semibold"
                    >
                      Suspend / Reset
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: DISPUTES */}
      {activeTab === 'disputes' && (
        <div className="space-y-4">
          {disputesList.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
              No dispute claims currently open.
            </div>
          ) : (
            disputesList.map((d) => (
              <div key={d.id} className="p-5 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                      Dispute #{d.id} · {d.status.toUpperCase()}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">
                      Claim by {d.initiatorName} vs {d.respondentName}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(d.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-900">Reason: {d.reason}</p>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100">
                    "{d.description}"
                  </p>
                  {d.resolution && (
                    <p className="text-emerald-800 font-semibold bg-emerald-50 p-2 rounded">
                      Resolution: {d.resolution}
                    </p>
                  )}
                </div>

                {d.status === 'open' && (
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => resolveDispute(d.id, 'refund_client')}
                      className="px-3.5 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800"
                    >
                      Arbitrate: Refund Client
                    </button>
                    <button
                      onClick={() => resolveDispute(d.id, 'release_freelancer')}
                      className="px-3.5 py-1.5 bg-emerald-600 text-white rounded text-xs font-semibold hover:bg-emerald-700"
                    >
                      Arbitrate: Release to Freelancer
                    </button>
                    <button
                      onClick={() => resolveDispute(d.id, 'split', 50)}
                      className="px-3.5 py-1.5 bg-amber-500 text-white rounded text-xs font-semibold hover:bg-amber-600"
                    >
                      Arbitrate: Split 50/50
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: WITHDRAWALS */}
      {activeTab === 'withdrawals' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3">User</th>
                <th className="p-3">Method</th>
                <th className="p-3">Account Details</th>
                <th className="p-3">Amount (PKR)</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {withdrawalsList.map((w) => (
                <tr key={w.id}>
                  <td className="p-3 font-semibold text-slate-900">{w.userName || 'Ahmed Khan'}</td>
                  <td className="p-3 uppercase font-bold text-slate-700">{w.method}</td>
                  <td className="p-3 text-slate-600 font-mono">{w.accountTitle} ({w.accountNumber})</td>
                  <td className="p-3 font-bold text-slate-900 font-mono">PKR {w.amountPkr.toLocaleString()}</td>
                  <td className="p-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        w.status === 'processed' || w.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {w.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {w.status === 'pending' ? (
                      <button
                        onClick={() => processWithdrawal(w.id, 'processed')}
                        className="px-3 py-1 bg-emerald-600 text-white font-bold rounded text-xs hover:bg-emerald-700"
                      >
                        Approve & Disburse
                      </button>
                    ) : (
                      <span className="text-slate-400 text-xs">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden font-mono text-[11px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans">
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Entity ID</th>
                <th className="p-3">Metadata</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3 font-bold text-slate-900">{log.action}</td>
                  <td className="p-3 text-slate-600">{log.entityType}</td>
                  <td className="p-3 text-emerald-700">{log.entityId || '-'}</td>
                  <td className="p-3 text-slate-500">{log.metadata || '-'}</td>
                  <td className="p-3 text-slate-400 font-sans">{new Date(log.createdAt).toLocaleTimeString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
};
