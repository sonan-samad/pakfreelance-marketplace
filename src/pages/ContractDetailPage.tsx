import React, { useState, useEffect } from 'react';
import { Contract, Milestone } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { PaymentModal } from '../components/PaymentModal.tsx';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  RefreshCw,
  FileText,
  DollarSign,
  Lock,
  Unlock,
  AlertTriangle,
  Star,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface ContractDetailPageProps {
  contractId: number;
  onNavigateToMessages?: (conversationId?: number) => void;
}

export const ContractDetailPage: React.FC<ContractDetailPageProps> = ({
  contractId,
  onNavigateToMessages,
}) => {
  const { user, token, refreshAuth } = useAuth();
  const { t, language } = useLanguage();
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);

  // Payment modal state
  const [paymentMilestone, setPaymentMilestone] = useState<Milestone | null>(null);

  // Submit deliverable modal state
  const [submitMilestone, setSubmitMilestone] = useState<Milestone | null>(null);
  const [deliverableNotes, setDeliverableNotes] = useState('');
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);

  // Revision modal state
  const [revisionMilestone, setRevisionMilestone] = useState<Milestone | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');

  // Dispute modal state
  const [disputeMilestone, setDisputeMilestone] = useState<Milestone | null>(null);
  const [disputeReason, setDisputeReason] = useState('Specification Mismatch');
  const [disputeDescription, setDisputeDescription] = useState('');

  // Review modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewOverall, setReviewOverall] = useState(5);
  const [reviewComm, setReviewComm] = useState(5);
  const [reviewQuality, setReviewQuality] = useState(5);
  const [reviewDeadlines, setReviewDeadlines] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  const fetchContract = async () => {
    try {
      const res = await fetch(`/api/contracts/${contractId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setContract(await res.json());
      }
    } catch (err) {
      console.error('Fetch contract error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContract();
  }, [contractId, token]);

  const handleDeliverableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitMilestone) return;

    setIsSubmittingWork(true);
    setActionErrorMsg('');

    try {
      const res = await fetch(`/api/milestones/${submitMilestone.id}/submit`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          submissionNotes: deliverableNotes,
          submissionFileUrl: deliverableUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to submit work');
      }

      setSubmitMilestone(null);
      setDeliverableNotes('');
      setDeliverableUrl('');
      setActionSuccessMsg('Deliverable submitted successfully! Client has been notified.');
      fetchContract();
      setTimeout(() => setActionSuccessMsg(''), 4000);
    } catch (err: any) {
      setActionErrorMsg(err.message);
    } finally {
      setIsSubmittingWork(false);
    }
  };

  const handleApproveRelease = async (milestone: Milestone) => {
    if (!confirm(`Are you sure you want to approve milestone "${milestone.title}" and release PKR ${milestone.amountPkr.toLocaleString()} from escrow?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/milestones/${milestone.id}/approve-release`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to release escrow');
      }

      const data = await res.json();
      setActionSuccessMsg(`Success! PKR ${data.amountReleased.toLocaleString()} has been released to freelancer.`);
      await refreshAuth();
      fetchContract();
      setTimeout(() => setActionSuccessMsg(''), 5000);
    } catch (err: any) {
      setActionErrorMsg(err.message);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionMilestone) return;

    try {
      const res = await fetch(`/api/milestones/${revisionMilestone.id}/request-revision`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ revisionNotes }),
      });

      if (!res.ok) throw new Error('Failed to request revision');

      setRevisionMilestone(null);
      setRevisionNotes('');
      setActionSuccessMsg('Revision requested. Freelancer will submit updated deliverables.');
      fetchContract();
      setTimeout(() => setActionSuccessMsg(''), 4000);
    } catch (err: any) {
      setActionErrorMsg(err.message);
    }
  };

  const handleDisputeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract || !disputeMilestone) return;

    const respondentId = user?.id === contract.clientId ? contract.freelancerId : contract.clientId;

    try {
      const res = await fetch('/api/disputes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          contractId: contract.id,
          milestoneId: disputeMilestone.id,
          respondentId,
          reason: disputeReason,
          description: disputeDescription,
        }),
      });

      if (!res.ok) throw new Error('Failed to open dispute');

      setDisputeMilestone(null);
      setDisputeDescription('');
      setActionSuccessMsg('Dispute opened. System administrators will mediate.');
      fetchContract();
      setTimeout(() => setActionSuccessMsg(''), 4000);
    } catch (err: any) {
      setActionErrorMsg(err.message);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;

    const revieweeId = user?.id === contract.clientId ? contract.freelancerId : contract.clientId;

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          contractId: contract.id,
          revieweeId,
          ratingOverall: reviewOverall,
          ratingCommunication: reviewComm,
          ratingQuality: reviewQuality,
          ratingDeadlines: reviewDeadlines,
          comment: reviewComment,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to submit review');
      }

      setReviewSubmitted(true);
      setTimeout(() => setShowReviewModal(false), 2000);
    } catch (err: any) {
      setActionErrorMsg(err.message);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
        <p className="text-xs text-slate-500 mt-2">Loading contract and escrow records...</p>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="py-16 text-center text-xs text-slate-500">
        Contract not found or access denied.
      </div>
    );
  }

  const isClient = user?.id === contract.clientId;
  const isFreelancer = user?.id === contract.freelancerId;
  const totalAmount = contract.totalAmountPkr;
  const platformFee = Math.round((totalAmount * (contract.platformFeePct || 5)) / 100);
  const netEarnings = totalAmount - platformFee;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Toast Messages */}
      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}
      {actionErrorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{actionErrorMsg}</span>
        </div>
      )}

      {/* Contract Header */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Contract #{contract.id} · {contract.status.toUpperCase()}
              </span>
              <span className="text-xs text-slate-400">
                Started {new Date(contract.startDate).toLocaleDateString()}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              {contract.jobTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowReviewModal(true)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Leave Review
            </button>
            <button
              onClick={() => onNavigateToMessages?.()}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Open Chat
            </button>
          </div>
        </div>

        {/* Financial Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Contract</span>
            <p className="text-sm font-bold text-slate-900 font-mono">
              PKR {totalAmount.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Platform Fee (5%)</span>
            <p className="text-sm font-bold text-slate-600 font-mono">
              PKR {platformFee.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Net Freelancer Payout</span>
            <p className="text-sm font-bold text-emerald-700 font-mono">
              PKR {netEarnings.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Escrow Protection</span>
            <p className="text-xs font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% Protected</span>
            </p>
          </div>
        </div>

        {/* Parties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
          <div className="p-3 bg-slate-50/60 rounded-lg border border-slate-200/60">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Client / Employer:</span>
            <p className="font-bold text-slate-900 text-sm mt-0.5">{contract.clientName}</p>
            <p className="text-[11px] text-slate-500">{contract.clientEmail}</p>
          </div>
          <div className="p-3 bg-slate-50/60 rounded-lg border border-slate-200/60">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Hired Freelancer:</span>
            <p className="font-bold text-slate-900 text-sm mt-0.5">{contract.freelancerName}</p>
            <p className="text-[11px] text-slate-500">{contract.freelancerEmail}</p>
          </div>
        </div>
      </div>

      {/* Milestones List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Project Milestones & Escrow Ledger</h2>
            <p className="text-xs text-slate-500">
              Funding via JazzCash / Easypaisa deposits into escrow. Funds are only transferred upon work approval.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {contract.milestones && contract.milestones.map((m, index) => {
            const isFunded = m.escrowStatus === 'held' || m.escrowStatus === 'released';
            const isReleased = m.escrowStatus === 'released';
            const isSubmitted = m.status === 'submitted';

            return (
              <div
                key={m.id}
                className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                      {index + 1}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isReleased
                          ? 'bg-emerald-100 text-emerald-800'
                          : m.escrowStatus === 'held'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isReleased
                        ? 'Escrow Released'
                        : m.escrowStatus === 'held'
                        ? 'Funded in Escrow'
                        : 'Unfunded (Action Required)'}
                    </span>

                    <span className="text-xs font-mono font-bold text-slate-900">
                      PKR {m.amountPkr.toLocaleString()}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{m.description}</p>

                {/* Submission deliverables details if submitted */}
                {m.submissionNotes && (
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1 text-xs">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Deliverable Notes:</span>
                    <p className="text-slate-800">{m.submissionNotes}</p>
                    {m.submissionFileUrl && (
                      <a
                        href={m.submissionFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline font-semibold pt-1"
                      >
                        <span>View Deliverable Package / Repository</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Milestone Action Buttons */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-[11px] text-slate-400">
                    Deadline: {m.deadline || 'Flexible'} · Revisions: {m.revisionCount || 0}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* CLIENT ACTIONS */}
                    {isClient && m.escrowStatus === 'unfunded' && (
                      <button
                        onClick={() => setPaymentMilestone(m)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Fund via JazzCash / Easypaisa (PKR {m.amountPkr.toLocaleString()})</span>
                      </button>
                    )}

                    {isClient && isSubmitted && m.escrowStatus === 'held' && (
                      <>
                        <button
                          onClick={() => setRevisionMilestone(m)}
                          className="px-3 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded font-semibold transition-colors cursor-pointer"
                        >
                          Request Revision
                        </button>
                        <button
                          onClick={() => setDisputeMilestone(m)}
                          className="px-3 py-1.5 text-red-700 bg-red-50 hover:bg-red-100 rounded font-semibold transition-colors cursor-pointer"
                        >
                          Dispute
                        </button>
                        <button
                          onClick={() => handleApproveRelease(m)}
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Approve & Release Funds</span>
                        </button>
                      </>
                    )}

                    {/* FREELANCER ACTIONS */}
                    {isFreelancer && m.escrowStatus === 'held' && (
                      <button
                        onClick={() => setSubmitMilestone(m)}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isSubmitted ? 'Update Submission' : 'Submit Completed Work'}</span>
                      </button>
                    )}

                    {isFreelancer && m.escrowStatus === 'unfunded' && (
                      <span className="text-[11px] text-amber-700 italic">
                        Waiting for client to fund escrow deposit before work begins.
                      </span>
                    )}

                    {isReleased && (
                      <div className="flex items-center gap-1 text-emerald-700 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Payment Completed</span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* JAZZCASH / EASYPAISA PAYMENT MODAL */}
      {paymentMilestone && (
        <PaymentModal
          milestone={paymentMilestone}
          onClose={() => setPaymentMilestone(null)}
          onSuccess={() => {
            setPaymentMilestone(null);
            fetchContract();
            setActionSuccessMsg('Milestone funded in Escrow! Freelancer can now proceed.');
          }}
        />
      )}

      {/* SUBMIT WORK DELIVERABLE MODAL */}
      {submitMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Submit Deliverable: {submitMilestone.title}</h3>
              <button onClick={() => setSubmitMilestone(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleDeliverableSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Deliverable Notes & Summary:
                </label>
                <textarea
                  rows={4}
                  required
                  value={deliverableNotes}
                  onChange={(e) => setDeliverableNotes(e.target.value)}
                  placeholder="Explain what has been completed, test instructions, or notes for the client..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Repository / Deliverable ZIP Link:
                </label>
                <input
                  type="url"
                  value={deliverableUrl}
                  onChange={(e) => setDeliverableUrl(e.target.value)}
                  placeholder="https://github.com/... or Google Drive link"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitMilestone(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWork}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg"
                >
                  {isSubmittingWork ? 'Submitting...' : 'Submit to Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REQUEST REVISION MODAL */}
      {revisionMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Request Revision for {revisionMilestone.title}</h3>
              <button onClick={() => setRevisionMilestone(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleRevisionSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Revision Feedback:
                </label>
                <textarea
                  rows={4}
                  required
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Explain exactly what adjustments or fixes are required..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRevisionMilestone(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg"
                >
                  Send Revision Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OPEN DISPUTE MODAL */}
      {disputeMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-red-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Open Arbitration Dispute</h3>
              <button onClick={() => setDisputeMilestone(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleDisputeSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Dispute Reason:</label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Specification Mismatch">Deliverables do not match contract scope</option>
                  <option value="Unresponsive Party">Communication breakdown / unresponsive</option>
                  <option value="Severe Quality Deficiencies">Severe technical or quality bugs</option>
                  <option value="Deadline Breach">Missed critical deadline without explanation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Detailed Case Explanation:</label>
                <textarea
                  rows={4}
                  required
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Provide objective facts for the platform administration team..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDisputeMilestone(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg"
                >
                  Submit for Admin Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RATING & REVIEW MODAL */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Leave Feedback & Review</h3>
              <button onClick={() => setShowReviewModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            {reviewSubmitted ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-900">Review Submitted!</h4>
                <p className="text-xs text-slate-500">Thank you for rating your collaboration.</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">Overall Rating (1-5 Stars):</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewOverall(s)}
                        className="cursor-pointer"
                      >
                        <Star className={`w-6 h-6 ${s <= reviewOverall ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Communication</label>
                    <select
                      value={reviewComm}
                      onChange={(e) => setReviewComm(Number(e.target.value))}
                      className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Quality</label>
                    <select
                      value={reviewQuality}
                      onChange={(e) => setReviewQuality(Number(e.target.value))}
                      className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Deadlines</label>
                    <select
                      value={reviewDeadlines}
                      onChange={(e) => setReviewDeadlines(Number(e.target.value))}
                      className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">Written Feedback:</label>
                  <textarea
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Describe your experience working together..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg"
                  >
                    Post Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
