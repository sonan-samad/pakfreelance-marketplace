import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Contract, Proposal, Withdrawal } from '../types/index.ts';
import {
  Wallet,
  DollarSign,
  Briefcase,
  FileText,
  Clock,
  ArrowUpRight,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  Send,
  Loader2,
  ShieldCheck,
  Building,
  Smartphone,
} from 'lucide-react';

interface FreelancerDashboardProps {
  onOpenContract: (contractId: number) => void;
  onNavigateToJobs: () => void;
}

export const FreelancerDashboard: React.FC<FreelancerDashboardProps> = ({
  onOpenContract,
  onNavigateToJobs,
}) => {
  const { user, token, wallet, refreshAuth } = useAuth();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'contracts' | 'proposals' | 'withdrawals' | 'profile'>('contracts');

  const [contracts, setContracts] = useState<Contract[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);

  // Withdrawal modal state
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawMethod, setWithdrawMethod] = useState<'jazzcash' | 'easypaisa' | 'bank_transfer'>('jazzcash');
  const [accountTitle, setAccountTitle] = useState(user?.fullName || '');
  const [accountNumber, setAccountNumber] = useState('03219876543');
  const [withdrawAmount, setWithdrawAmount] = useState('10000');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawMsg, setWithdrawMsg] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  // Portfolio addition state
  const [portfolioTitle, setPortfolioTitle] = useState('');
  const [portfolioDesc, setPortfolioDesc] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [portfolioAdding, setPortfolioAdding] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, pRes, wRes] = await Promise.all([
        fetch('/api/contracts', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/proposals/my', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/wallet/withdrawals', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (cRes.ok) setContracts(await cRes.json());
      if (pRes.ok) setProposals(await pRes.json());
      if (wRes.ok) setWithdrawals(await wRes.json());
    } catch (err) {
      console.error('Freelancer dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawLoading(true);
    setWithdrawError('');
    setWithdrawMsg('');

    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          method: withdrawMethod,
          accountTitle,
          accountNumber,
          amountPkr: Number(withdrawAmount),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Withdrawal failed');
      }

      setWithdrawMsg('Withdrawal request submitted successfully! Funds will be disbursed to your account.');
      await refreshAuth();
      loadData();
      setTimeout(() => {
        setShowWithdrawModal(false);
        setWithdrawMsg('');
      }, 2000);
    } catch (err: any) {
      setWithdrawError(err.message);
    } finally {
      setWithdrawLoading(false);
    }
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setPortfolioAdding(true);

    try {
      const res = await fetch('/api/freelancers/portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: portfolioTitle,
          description: portfolioDesc,
          projectUrl: portfolioUrl,
        }),
      });

      if (res.ok) {
        setPortfolioTitle('');
        setPortfolioDesc('');
        setPortfolioUrl('');
        alert('Portfolio project added!');
      }
    } catch (err) {
      console.error('Add portfolio error:', err);
    } finally {
      setPortfolioAdding(false);
    }
  };

  const availableBal = wallet?.availableBalancePkr || 0;
  const escrowBal = wallet?.escrowBalancePkr || 0;
  const withdrawnTotal = wallet?.totalWithdrawnPkr || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
            Freelancer Workstation
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Assalam-o-Alaikum, {user?.fullName}!
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your active milestone deliverables, track proposals, and withdraw earnings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowWithdrawModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Withdraw Earnings</span>
          </button>
          <button
            onClick={onNavigateToJobs}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Find New Jobs
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Available Balance */}
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t('availableBalance')}</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {availableBal.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium">Ready for instant local withdrawal</p>
        </div>

        {/* Held in Escrow */}
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t('escrowBalance')}</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {escrowBal.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">Guaranteed in active milestone contracts</p>
        </div>

        {/* Total Withdrawn */}
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Payouts</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {withdrawnTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">Transferred to JazzCash & Easypaisa</p>
        </div>

        {/* Active Contracts */}
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Contracts</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {contracts.filter((c) => c.status === 'active').length}
          </p>
          <p className="text-[11px] text-slate-500">{proposals.length} active bids submitted</p>
        </div>

      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-xs font-bold text-slate-500">
        {[
          { id: 'contracts', label: `Active Contracts (${contracts.length})` },
          { id: 'proposals', label: `Submitted Bids (${proposals.length})` },
          { id: 'withdrawals', label: `Payout History (${withdrawals.length})` },
          { id: 'profile', label: 'Profile & Portfolio Showcase' },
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

      {/* TAB 1: CONTRACTS */}
      {activeTab === 'contracts' && (
        <div className="space-y-4">
          {contracts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200 space-y-3">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-600 font-semibold">No active contracts yet.</p>
              <button
                onClick={onNavigateToJobs}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold"
              >
                Browse Available Jobs
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {contracts.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onOpenContract(c.id)}
                  className="p-5 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        Contract #{c.id}
                      </span>
                      <span className="text-xs text-slate-400">
                        Client: {c.clientName}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{c.jobTitle}</h3>
                    <p className="text-xs text-slate-500">
                      Started: {new Date(c.startDate).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-2 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Contract Value</span>
                      <p className="text-xs font-bold text-slate-900 font-mono">
                        PKR {c.totalAmountPkr.toLocaleString()}
                      </p>
                    </div>

                    <button className="px-3.5 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800 transition-colors">
                      Manage Milestones & Deliverables →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROPOSALS */}
      {activeTab === 'proposals' && (
        <div className="space-y-3">
          {proposals.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">You haven't submitted any proposals yet.</p>
            </div>
          ) : (
            proposals.map((p) => (
              <div key={p.id} className="p-5 bg-white rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">{p.jobTitle}</h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      p.status === 'accepted'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.status === 'shortlisted'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2 italic">"{p.coverLetter}"</p>
                <div className="flex items-center justify-between pt-2 text-xs text-slate-500 font-mono">
                  <span>Your Bid: <strong>PKR {p.bidAmountPkr.toLocaleString()}</strong> ({p.estimatedDays} Days)</span>
                  <span>Submitted {new Date(p.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: WITHDRAWALS */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Withdrawal Ledger & Payout History</h3>
            <button
              onClick={() => setShowWithdrawModal(true)}
              className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700"
            >
              Request New Withdrawal
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="p-3">Ref ID</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Account Title / Number</th>
                  <th className="p-3">Amount (PKR)</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Requested At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400">No withdrawal records found.</td>
                  </tr>
                ) : (
                  withdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="p-3 font-mono font-bold text-slate-900">WD-{w.id}</td>
                      <td className="p-3 uppercase font-semibold text-slate-700">{w.method}</td>
                      <td className="p-3 text-slate-600">{w.accountTitle} ({w.accountNumber})</td>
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
                      <td className="p-3 text-slate-400">{new Date(w.requestedAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PROFILE & PORTFOLIO */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Add Portfolio Showcase Piece</h3>
            <form onSubmit={handleAddPortfolio} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title:</label>
                <input
                  type="text"
                  required
                  value={portfolioTitle}
                  onChange={(e) => setPortfolioTitle(e.target.value)}
                  placeholder="e.g. FBR Tax Automation Portal"
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description:</label>
                <textarea
                  rows={3}
                  required
                  value={portfolioDesc}
                  onChange={(e) => setPortfolioDesc(e.target.value)}
                  placeholder="Summary of role, tech stack, and results achieved..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Live URL or GitHub Link:</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={portfolioAdding}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded transition-colors"
              >
                {portfolioAdding ? 'Adding...' : 'Add to Portfolio'}
              </button>
            </form>
          </div>

          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-3 text-xs text-slate-600">
            <h3 className="text-sm font-bold text-slate-900">Verified CNIC & Student Freelancer Status</h3>
            <p className="leading-relaxed">
              Your profile is verified under National Identity (CNIC 35202-7654321-3). Verified freelancers receive a trust badge and 45% higher proposal response rate from Pakistani businesses.
            </p>
            <div className="p-3 bg-emerald-100/60 text-emerald-900 rounded-lg flex items-center gap-2 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Identity Verified by Administration</span>
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAWAL MODAL */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Withdraw Funds to Local Account</h3>
              <button onClick={() => setShowWithdrawModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between text-xs">
                <span className="text-slate-500">Available to Withdraw:</span>
                <span className="font-bold text-emerald-700 font-mono">PKR {availableBal.toLocaleString()}</span>
              </div>

              {withdrawMsg && (
                <div className="p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200 font-semibold">
                  {withdrawMsg}
                </div>
              )}
              {withdrawError && (
                <div className="p-2.5 bg-red-50 text-red-800 text-xs rounded border border-red-200">
                  {withdrawError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Select Payout Rail:</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('jazzcash');
                      setAccountNumber('03219876543');
                    }}
                    className={`p-2.5 rounded-lg border text-center text-xs font-bold transition-all ${
                      withdrawMethod === 'jazzcash'
                        ? 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-500/20'
                        : 'border-slate-200'
                    }`}
                  >
                    JazzCash
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('easypaisa');
                      setAccountNumber('03335551234');
                    }}
                    className={`p-2.5 rounded-lg border text-center text-xs font-bold transition-all ${
                      withdrawMethod === 'easypaisa'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/20'
                        : 'border-slate-200'
                    }`}
                  >
                    Easypaisa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('bank_transfer');
                      setAccountNumber('PK36HABB00012345678901');
                    }}
                    className={`p-2.5 rounded-lg border text-center text-xs font-bold transition-all ${
                      withdrawMethod === 'bank_transfer'
                        ? 'border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                        : 'border-slate-200'
                    }`}
                  >
                    1Link IBAN
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Account Title:</label>
                <input
                  type="text"
                  required
                  value={accountTitle}
                  onChange={(e) => setAccountTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  {withdrawMethod === 'bank_transfer' ? 'IBAN (24 Characters):' : 'Mobile Wallet Number:'}
                </label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Amount to Withdraw (PKR):</label>
                <input
                  type="number"
                  min={1000}
                  max={availableBal}
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawLoading || availableBal < 1000}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {withdrawLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Payout</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
