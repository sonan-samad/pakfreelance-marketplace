import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { Job, FreelancerProfile, Category } from '../types/index.ts';
import {
  Search,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  MapPin,
  Star,
  DollarSign,
  Briefcase,
  Users,
  Award,
  Clock,
  Sparkles,
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (view: string, params?: any) => void;
  onOpenJobDetail: (jobId: number) => void;
  onOpenFreelancerProfile: (profileId: number) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onOpenJobDetail,
  onOpenFreelancerProfile,
}) => {
  const { t, language, isRtl } = useLanguage();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [topFreelancers, setTopFreelancers] = useState<FreelancerProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [catsRes, jobsRes, freelancersRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/jobs'),
          fetch('/api/freelancers'),
        ]);

        if (catsRes.ok) setCategories(await catsRes.json());
        if (jobsRes.ok) setFeaturedJobs((await jobsRes.json()).slice(0, 4));
        if (freelancersRes.ok) setTopFreelancers((await freelancersRes.json()).slice(0, 3));
      } catch (err) {
        console.error('Home load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('jobs', { search: searchTerm });
  };

  return (
    <div className="space-y-16 pb-16">
      
      {/* 1. HERO SECTION */}
      <section className="relative bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        
        {/* Subtle decorative mesh */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>

        <div className="max-w-6xl mx-auto relative z-10 text-center space-y-6">
          
          {/* SBP & Local Escrow Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{t('escrowProtectedBadge')} · JazzCash & Easypaisa</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight sm:leading-tight">
            {t('heroTitle')}
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t('heroSubtitle')}
          </p>

          {/* Search Bar Form */}
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto mt-8 flex flex-col sm:flex-row gap-2 bg-white/10 p-2 rounded-xl backdrop-blur-md border border-white/20 shadow-2xl"
          >
            <div className="relative flex-1 flex items-center">
              <Search className={`w-4 h-4 text-slate-400 absolute ${isRtl ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isRtl ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3 text-left'
                }`}
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-lg shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              {t('searchButton')}
            </button>
          </form>

          {/* Quick CTA Actions */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={() => onNavigate('freelancers')}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {t('findTalentButton')}
            </button>
            <button
              onClick={() => onNavigate(user?.role === 'client' ? 'post-job' : 'jobs')}
              className="px-5 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {user?.role === 'client' ? t('postJobFree') : t('browseJobs')}
            </button>
          </div>

          {/* 4-Item Statistics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-12 border-t border-slate-800/80 max-w-4xl mx-auto text-left">
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-extrabold text-white font-mono">PKR 15M+</span>
              <p className="text-xs text-slate-400">{t('statEscrow')}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">18,500+</span>
              <p className="text-xs text-slate-400">{t('statFreelancers')}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-extrabold text-white font-mono">98.7%</span>
              <p className="text-xs text-slate-400">{t('statSuccess')}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">0% FX Loss</span>
              <p className="text-xs text-slate-400">{t('statSpeed')}</p>
            </div>
          </div>

        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-baseline justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {language === 'ur' ? 'نمایاں شعبہ جات اور مہارتیں' : 'Explore High-Demand Categories'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Software engineering, creative design, digital marketing, and AI services across Pakistan.
            </p>
          </div>
          <button
            onClick={() => onNavigate('jobs')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
          >
            <span>View All Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onNavigate('jobs', { category: cat.id })}
              className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all text-center group cursor-pointer flex flex-col items-center justify-center space-y-2"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                <Briefcase className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 line-clamp-1">
                {language === 'ur' ? cat.nameUr : cat.name}
              </span>
              <span className="text-[11px] text-slate-400">View Listings</span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. FEATURED ACTIVE JOBS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-baseline justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {language === 'ur' ? 'حالیہ فعال پروجیکٹس' : 'Latest Milestone-Funded Jobs'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Verified Pakistani businesses hiring with guaranteed escrow deposits.
            </p>
          </div>
          <button
            onClick={() => onNavigate('jobs')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
          >
            <span>{t('browseJobs')} →</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {featuredJobs.map((job) => (
            <div
              key={job.id}
              className="p-5 bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-emerald-700">
                    {language === 'ur' ? job.categoryNameUr : job.categoryName}
                  </span>
                  <span>Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                </div>
                <h3
                  onClick={() => onOpenJobDetail(job.id)}
                  className="text-sm font-bold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer line-clamp-1"
                >
                  {job.title}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500">Fixed Budget:</span>
                  <p className="text-xs font-bold text-slate-900 font-mono">
                    PKR {job.budgetMinPkr.toLocaleString()} – {job.budgetMaxPkr.toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => onOpenJobDetail(job.id)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Apply & View
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. WHY PAKFREELANCE VS UPWORK/FIVERR FOR PAKISTAN */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-2xl p-8 sm:p-12 relative overflow-hidden">
          <div className="max-w-2xl space-y-4 relative z-10">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Built Specifically for Pakistan
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Why Pakistani Freelancers & Clients Choose PakFreelance
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              International platforms charge 10–20% freelancer commission plus 5–8% currency conversion loss into PKR. PakFreelance connects you locally with standard 5% platform fees and instant domestic payment settlement.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8 pt-8 border-t border-slate-800 relative z-10">
            <div className="space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                01
              </div>
              <h3 className="text-sm font-bold text-white">Local JazzCash & Easypaisa Rails</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                No international wire delays. Deposit and withdraw directly into your everyday Pakistani mobile wallets or IBAN accounts.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                02
              </div>
              <h3 className="text-sm font-bold text-white">Fair Milestone Escrow</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Funds are held in a double-entry escrow ledger before work starts. Both clients and freelancers are protected with local dispute mediation.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
                03
              </div>
              <h3 className="text-sm font-bold text-white">CNIC & Student Verification</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Verified Pakistani national identity (NADRA CNIC format) and university student badges foster trust between businesses and talent.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TOP RATED FREELANCERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-baseline justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {language === 'ur' ? 'بہترین پاکستانی فری لانسرز' : 'Top Verified Pakistani Talent'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Vetted professionals with verified ratings and completed escrow milestones.
            </p>
          </div>
          <button
            onClick={() => onNavigate('freelancers')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
          >
            <span>{t('findFreelancers')} →</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {topFreelancers.map((f) => (
            <div
              key={f.id}
              className="p-6 bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    {f.avatarUrl ? (
                      <img src={f.avatarUrl} alt={f.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-slate-600">
                        {f.fullName?.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3
                        onClick={() => onOpenFreelancerProfile(f.id)}
                        className="text-sm font-bold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer"
                      >
                        {f.fullName}
                      </h3>
                      {f.isTopRated && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200">
                          Top Rated
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{f.city || 'Pakistan'}</span>
                      <span>·</span>
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="font-semibold text-slate-800">{f.ratingAvg}</span>
                      <span>({f.reviewsCount})</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs font-medium text-slate-800 line-clamp-1">{f.headline}</p>
                <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">{f.bio}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400">Rate:</span>
                  <p className="text-xs font-bold text-slate-900 font-mono">
                    PKR {(f.hourlyRatePkr || 1500).toLocaleString()}/hr
                  </p>
                </div>
                <button
                  onClick={() => onOpenFreelancerProfile(f.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                >
                  View Profile
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};
