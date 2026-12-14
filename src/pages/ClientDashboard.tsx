import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Job, Proposal, Contract } from '../types/index.ts';
import {
  Briefcase,
  Users,
  ShieldCheck,
  PlusCircle,
  Clock,
  ArrowRight,
  Star,
  CheckCircle2,
  DollarSign,
  Send,
  Loader2,
  Layers,
} from 'lucide-react';

interface ClientDashboardProps {
  onOpenContract: (contractId: number) => void;
  onNavigateToPostJob: () => void;
  onNavigateToMessages: () => void;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  onOpenContract,
  onNavigateToPostJob,
  onNavigateToMessages,
}) => {
  const { user, token, wallet, refreshAuth } = useAuth();
  const { t, language } = useLanguage();

  const [activeTab, setActiveTab] = useState<'contracts' | 'jobs' | 'payments'>('contracts');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [hiringProposalId, setHiringProposalId] = useState<number | null>(null);
  const [hireSuccessMsg, setHireSuccessMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsRes, contractsRes] = await Promise.all([
        fetch('/api/jobs'),
        fetch('/api/contracts', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (jobsRes.ok) {
        const allJobs: Job[] = await jobsRes.json();
        // Filter jobs posted by this client
        const clientJobs = allJobs.filter((j) => j.clientId === user?.id);
        setJobs(clientJobs);
        if (clientJobs.length > 0 && !selectedJobId) {
          setSelectedJobId(clientJobs[0].id);
        }
      }
      if (contractsRes.ok) {
        setContracts(await contractsRes.json());
      }
    } catch (err) {
      console.error('Client dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  useEffect(() => {
    async function fetchProposalsForJob() {
      if (!selectedJobId || !token) return;
      try {
        const res = await fetch(`/api/proposals/job/${selectedJobId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setProposals(await res.json());
        }
      } catch (err) {
        console.error('Fetch proposals error:', err);
      }
    }
    fetchProposalsForJob();
  }, [selectedJobId, token]);

  const handleHireFreelancer = async (proposal: Proposal) => {
    if (!confirm(`Hire ${proposal.freelancerName} for PKR ${proposal.bidAmountPkr.toLocaleString()}? This will create project milestones for funding.`)) {
      return;
    }

    setHiringProposalId(proposal.id);
    try {
      const res = await fetch('/api/contracts/hire', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          proposalId: proposal.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Hiring failed');
      }

      const newContract = await res.json();
      setHireSuccessMsg(`Hired ${proposal.freelancerName}! Opening contract workspace...`);
      await refreshAuth();
      setTimeout(() => {
        onOpenContract(newContract.id);
      }, 1200);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setHiringProposalId(null);
    }
  };

  const totalSpent = wallet?.availableBalancePkr || 0;
  const escrowHeld = wallet?.escrowBalancePkr || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
            Employer / Client Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome, {user?.fullName}!
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your project contracts, fund milestones via JazzCash & Easypaisa, and review candidate proposals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onNavigateToPostJob}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a New Project</span>
          </button>
          <button
            onClick={onNavigateToMessages}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Open Chat
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Escrow Protected (Held)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            PKR {escrowHeld.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium">Secured in platform escrow ledger</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Contracts</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {contracts.filter((c) => c.status === 'active').length}
          </p>
          <p className="text-[11px] text-slate-500">In delivery progress</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Published Projects</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {jobs.length}
          </p>
          <p className="text-[11px] text-slate-500">Total job listings created</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Deliverables</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {contracts.length > 0 ? 1 : 0}
          </p>
          <p className="text-[11px] text-slate-500">Ready for review & release</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-xs font-bold text-slate-500">
        {[
          { id: 'contracts', label: `Active Project Contracts (${contracts.length})` },
          { id: 'jobs', label: `My Posted Jobs & Proposals (${jobs.length})` },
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

      {/* Toast */}
      {hireSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{hireSuccessMsg}</span>
        </div>
      )}

      {/* TAB 1: ACTIVE CONTRACTS */}
      {activeTab === 'contracts' && (
        <div className="space-y-4">
          {contracts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200 space-y-3">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-600 font-semibold">No active contracts yet.</p>
              <button
                onClick={onNavigateToPostJob}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold"
              >
                Post a Project to Hire Talent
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
                        Contract #{c.id} · {c.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        Freelancer: <strong>{c.freelancerName}</strong>
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{c.jobTitle}</h3>
                    <p className="text-xs text-slate-400">
                      Started: {new Date(c.startDate).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-2 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Contract Budget</span>
                      <p className="text-xs font-bold text-slate-900 font-mono">
                        PKR {c.totalAmountPkr.toLocaleString()}
                      </p>
                    </div>

                    <button className="px-3.5 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800 transition-colors">
                      Manage Escrow & Deliverables →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY JOBS & PROPOSALS */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          {jobs.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200 space-y-3">
              <p className="text-xs text-slate-500">You haven't posted any jobs yet.</p>
              <button
                onClick={onNavigateToPostJob}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg"
              >
                Post Your First Job
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Jobs column */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Job Listings</h3>
                {jobs.map((j) => (
                  <button
                    key={j.id}
                    onClick={() => setSelectedJobId(j.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      selectedJobId === j.id
                        ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">{j.categoryName}</span>
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-1 mt-0.5">{j.title}</h4>
                    <p className="text-[11px] text-slate-500 font-mono mt-1">
                      Budget: PKR {j.budgetMinPkr.toLocaleString()} – {j.budgetMaxPkr.toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-400 block mt-2">
                      Status: {j.status.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>

              {/* Proposals Review Column */}
              <div className="md:col-span-2 space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Received Proposals ({proposals.length})
                </h3>

                {proposals.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
                    No proposals submitted yet for this project.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {proposals.map((p) => (
                      <div
                        key={p.id}
                        className="p-5 bg-white rounded-xl border border-slate-200 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                              {p.freelancerName?.slice(0, 2)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h4 className="text-xs font-bold text-slate-900">{p.freelancerName}</h4>
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              </div>
                              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                <span>{p.city || 'Lahore'}</span>
                                <span>·</span>
                                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                <span>{p.ratingAvg || '5.0'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] text-slate-400">Bid Amount:</span>
                            <p className="text-xs font-bold text-emerald-700 font-mono">
                              PKR {p.bidAmountPkr.toLocaleString()}
                            </p>
                            <span className="text-[10px] text-slate-500">Est. {p.estimatedDays} Days</span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded border border-slate-100">
                          "{p.coverLetter}"
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400">
                            Status: <strong className="uppercase">{p.status}</strong>
                          </span>
                          {p.status !== 'accepted' ? (
                            <button
                              onClick={() => handleHireFreelancer(p)}
                              disabled={hiringProposalId === p.id}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              {hiringProposalId === p.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>Accept & Create Milestones</span>
                            </button>
                          ) : (
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Hired</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      )}

    </div>
  );
};
