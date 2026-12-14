import React, { useState, useEffect } from 'react';
import { Job, Category } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  Search,
  Filter,
  DollarSign,
  Briefcase,
  MapPin,
  Clock,
  ShieldCheck,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

interface BrowseJobsPageProps {
  initialSearch?: string;
  initialCategory?: number;
  onOpenContract?: (contractId: number) => void;
  onOpenAuth: (mode: 'login') => void;
}

export const BrowseJobsPage: React.FC<BrowseJobsPageProps> = ({
  initialSearch = '',
  initialCategory,
  onOpenAuth,
}) => {
  const { user, token } = useAuth();
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(initialCategory);
  const [experienceLevel, setExperienceLevel] = useState<string>('');
  const [budgetRange, setBudgetRange] = useState<string>(''); // 'all' | 'under30k' | '30k-80k' | '80k+'

  // Selected job for detail modal
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  // Proposal submission state
  const [bidAmount, setBidAmount] = useState<string>('');
  const [estimatedDays, setEstimatedDays] = useState<string>('14');
  const [coverLetter, setCoverLetter] = useState<string>('');
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [proposalSuccess, setProposalSuccess] = useState(false);
  const [proposalError, setProposalError] = useState('');

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory) params.append('category', selectedCategory.toString());
      if (experienceLevel) params.append('experienceLevel', experienceLevel);

      if (budgetRange === 'under30k') {
        params.append('maxBudget', '30000');
      } else if (budgetRange === '30k-80k') {
        params.append('minBudget', '30000');
        params.append('maxBudget', '80000');
      } else if (budgetRange === '80k+') {
        params.append('minBudget', '80000');
      }

      const res = await fetch(`/api/jobs?${params.toString()}`);
      if (res.ok) {
        setJobs(await res.json());
      }
    } catch (err) {
      console.error('Fetch jobs error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function loadCategories() {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    }
    loadCategories();
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [search, selectedCategory, experienceLevel, budgetRange]);

  const handleOpenJob = async (jobId: number) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (res.ok) {
        const jobData = await res.json();
        setActiveJob(jobData);
        setBidAmount(jobData.budgetMaxPkr.toString());
        setCoverLetter('');
        setProposalSuccess(false);
        setProposalError('');
      }
    } catch (err) {
      console.error('Fetch job detail failed:', err);
    }
  };

  const handleProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onOpenAuth('login');
      return;
    }
    if (!bidAmount || !estimatedDays || !coverLetter.trim()) {
      setProposalError('Please provide bid amount, estimated days, and a cover letter.');
      return;
    }

    setSubmittingProposal(true);
    setProposalError('');

    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId: activeJob?.id,
          bidAmountPkr: Number(bidAmount),
          estimatedDays: Number(estimatedDays),
          coverLetter: coverLetter.trim(),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to submit proposal');
      }

      setProposalSuccess(true);
      fetchJobs();
    } catch (err: any) {
      setProposalError(err.message);
    } finally {
      setSubmittingProposal(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Title & Search bar */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {language === 'ur' ? 'پروجیکٹس اور جاب لسٹنگز' : 'Browse Projects in Pakistan'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Discover verified jobs funded through JazzCash & Easypaisa escrow guarantees.
          </p>
        </div>

        {/* Search & Filters Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by keywords, framework, or title..."
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <select
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'ur' ? c.nameUr : c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Any Budget (PKR)</option>
              <option value="under30k">Under PKR 30,000</option>
              <option value="30k-80k">PKR 30,000 – 80,000</option>
              <option value="80k+">PKR 80,000 & Above</option>
            </select>
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading active jobs from PostgreSQL...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-xl border border-slate-200 space-y-3">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">No projects found matching criteria</h3>
          <p className="text-xs text-slate-500">Try clearing filters or searching for different keywords.</p>
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory(undefined);
              setBudgetRange('');
              setExperienceLevel('');
            }}
            className="px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <span className="text-xs font-semibold text-slate-500">
            Showing {jobs.length} active opportunities in Pakistan:
          </span>

          <div className="grid grid-cols-1 gap-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                onClick={() => handleOpenJob(job.id)}
                className="p-6 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                      {language === 'ur' ? job.categoryNameUr : job.categoryName}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5 hover:text-emerald-700 transition-colors">
                      {job.title}
                    </h2>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-xs text-slate-400">Budget (PKR):</span>
                    <p className="text-sm font-bold text-slate-900 font-mono">
                      PKR {job.budgetMinPkr.toLocaleString()} – {job.budgetMaxPkr.toLocaleString()}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-slate-700">{job.clientName}</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <span>·</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.projectDuration || '1 to 2 months'}</span>
                    </div>
                    <span>·</span>
                    <span>Experience: {job.experienceLevel || 'Intermediate'}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-400">
                      Posted {new Date(job.createdAt).toLocaleDateString()}
                    </span>
                    <button className="px-3 py-1 bg-slate-900 text-white rounded font-medium text-xs hover:bg-slate-800 transition-colors">
                      View Details & Bid
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* JOB DETAIL & PROPOSAL SUBMISSION DRAWER / MODAL */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] text-emerald-400 font-semibold uppercase">
                  {activeJob.categoryName}
                </span>
                <h3 className="text-base font-bold text-white truncate max-w-md">{activeJob.title}</h3>
              </div>
              <button
                onClick={() => setActiveJob(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Job summary bar */}
              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Budget (PKR)</span>
                  <p className="text-xs font-bold text-slate-900 font-mono">
                    {activeJob.budgetMinPkr.toLocaleString()} – {activeJob.budgetMaxPkr.toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Duration</span>
                  <p className="text-xs font-bold text-slate-900">{activeJob.projectDuration}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Proposals</span>
                  <p className="text-xs font-bold text-emerald-700">{activeJob.proposalsCount || 0} Submitted</p>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Project Description</h4>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/50 p-3.5 rounded-lg border border-slate-100">
                  {activeJob.description}
                </p>
              </div>

              {/* Client Profile Box */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Client Organization</span>
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{activeJob.clientName}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeJob.clientProfile?.companyName || 'Verified Pakistani Business'} · {activeJob.clientProfile?.location || 'Pakistan'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400">Total Spent:</span>
                  <p className="text-xs font-bold text-emerald-700 font-mono">
                    PKR {(activeJob.clientProfile?.totalSpentPkr || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Submit Proposal Section */}
              {user?.role === 'freelancer' ? (
                <div className="pt-4 border-t border-slate-200 space-y-4">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Submit Your Bid Proposal
                  </h4>

                  {proposalSuccess ? (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                      <p className="text-xs font-bold text-emerald-900">
                        Proposal Submitted Successfully!
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        The client has been notified. You can track this proposal in your Freelancer Dashboard.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleProposalSubmit} className="space-y-4">
                      {proposalError && (
                        <div className="p-2.5 bg-red-50 text-red-700 text-xs rounded-md border border-red-200">
                          {proposalError}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Your Bid Amount (PKR):
                          </label>
                          <input
                            type="number"
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            placeholder="e.g. 50000"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Estimated Days to Complete:
                          </label>
                          <input
                            type="number"
                            value={estimatedDays}
                            onChange={(e) => setEstimatedDays(e.target.value)}
                            placeholder="14"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Cover Letter & Methodology:
                        </label>
                        <textarea
                          rows={4}
                          value={coverLetter}
                          onChange={(e) => setCoverLetter(e.target.value)}
                          placeholder="Introduce yourself, your relevant Pakistani project experience, and how you will execute this project..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                          required
                        />
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveJob(null)}
                          className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submittingProposal}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          {submittingProposal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Proposal</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : user?.role === 'client' ? (
                <div className="p-3 bg-slate-100 rounded-lg text-xs text-slate-600 text-center">
                  You are logged in as a <strong>Client</strong>. Only freelancers can submit bid proposals. Switch to a freelancer demo account to submit a bid.
                </div>
              ) : (
                <div className="p-4 bg-slate-100 rounded-lg text-center space-y-2">
                  <p className="text-xs font-semibold text-slate-800">Ready to bid on this job?</p>
                  <button
                    onClick={() => onOpenAuth('login')}
                    className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors"
                  >
                    Log In to Submit Proposal
                  </button>
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
