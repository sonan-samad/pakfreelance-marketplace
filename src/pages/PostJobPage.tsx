import React, { useState, useEffect } from 'react';
import { Category } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  Briefcase,
  DollarSign,
  Calendar,
  Clock,
  Layers,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface PostJobPageProps {
  onSuccess: (jobId: number) => void;
  onOpenAuth: (mode: 'login') => void;
}

export const PostJobPage: React.FC<PostJobPageProps> = ({ onSuccess, onOpenAuth }) => {
  const { user, token } = useAuth();
  const { t, language } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [budgetMinPkr, setBudgetMinPkr] = useState('35000');
  const [budgetMaxPkr, setBudgetMaxPkr] = useState('60000');
  const [budgetType, setBudgetType] = useState('fixed');
  const [projectDuration, setProjectDuration] = useState('1 to 2 months');
  const [experienceLevel, setExperienceLevel] = useState('intermediate');
  const [deadline, setDeadline] = useState('2026-12-15');

  useEffect(() => {
    async function loadCats() {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
        if (data.length > 0) setCategoryId(data[0].id);
      }
    }
    loadCats();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onOpenAuth('login');
      return;
    }
    if (user?.role !== 'client' && user?.role !== 'admin') {
      setError('Only Clients can publish job listings. Please switch to a Client demo account.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          categoryId: Number(categoryId),
          budgetMinPkr: Number(budgetMinPkr),
          budgetMaxPkr: Number(budgetMaxPkr),
          budgetType,
          projectDuration,
          experienceLevel,
          deadline,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to post job');
      }

      const newJob = await res.json();
      setSuccess(true);
      setTimeout(() => {
        onSuccess(newJob.id);
      }, 1200);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user || (user.role !== 'client' && user.role !== 'admin')) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
          <Briefcase className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Client Account Required</h2>
        <p className="text-xs text-slate-600">
          You need a Client / Employer account to post job listings and fund milestones via JazzCash or Easypaisa.
        </p>
        <p className="text-xs font-semibold text-emerald-700">
          Tip: Click "Demo Accounts" in the top bar and select <strong>Usman Sheikh (Client)</strong> or <strong>Fatima Noor (Client)</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {language === 'ur' ? 'نیا پروجیکٹ پوسٹ کریں' : 'Post a Project on PakFreelance'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Reach thousands of verified Pakistani freelancers. Funds stay in escrow until you approve deliverables.
        </p>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-bold text-emerald-900">Job Posted Successfully!</h3>
          <p className="text-xs text-emerald-700">Redirecting to project view...</p>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        
        {/* Title */}
        <div>
          <label className="block text-xs font-bold text-slate-900 mb-1">
            Project Title:
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Full-Stack React & Node B2B Wholesale Portal with Local Payments"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-bold text-slate-900 mb-1">
            Category & Field:
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {language === 'ur' ? c.nameUr : c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-900 mb-1">
            Detailed Project Scope & Requirements:
          </label>
          <textarea
            required
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the project objectives, required deliverables, technologies or software to use, milestone expectations, and deadlines..."
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Budget in PKR */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Minimum Budget (PKR):
            </label>
            <input
              type="number"
              required
              value={budgetMinPkr}
              onChange={(e) => setBudgetMinPkr(e.target.value)}
              placeholder="30000"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs sm:text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Maximum Budget (PKR):
            </label>
            <input
              type="number"
              required
              value={budgetMaxPkr}
              onChange={(e) => setBudgetMaxPkr(e.target.value)}
              placeholder="60000"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs sm:text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Duration & Experience Level */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Estimated Duration:
            </label>
            <select
              value={projectDuration}
              onChange={(e) => setProjectDuration(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="1 to 2 weeks">1 to 2 weeks</option>
              <option value="3 to 4 weeks">3 to 4 weeks</option>
              <option value="1 to 2 months">1 to 2 months</option>
              <option value="3+ months">3+ months</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Experience Level:
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="entry">Entry Level (Student)</option>
              <option value="intermediate">Intermediate</option>
              <option value="expert">Expert Specialist</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Deadline:
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            />
          </div>
        </div>

        {/* Escrow Notice */}
        <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-900 leading-relaxed">
            Posting a job is free. Once you accept a proposal and hire a freelancer, you will fund each milestone into the secure escrow ledger via JazzCash or Easypaisa sandbox.
          </p>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-lg shadow-sm transition-all flex items-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publish Job Listing</span>
          </button>
        </div>

      </form>
    </div>
  );
};
