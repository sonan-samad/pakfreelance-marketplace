import React, { useState, useEffect } from 'react';
import { FreelancerProfile } from '../types/index.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  ExternalLink,
  X,
  Loader2,
  DollarSign,
} from 'lucide-react';

interface FindFreelancersPageProps {
  initialProfileId?: number;
  onNavigateToPostJob: () => void;
}

export const FindFreelancersPage: React.FC<FindFreelancersPageProps> = ({
  initialProfileId,
  onNavigateToPostJob,
}) => {
  const { t, language } = useLanguage();
  const [freelancers, setFreelancers] = useState<FreelancerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [activeProfile, setActiveProfile] = useState<FreelancerProfile | null>(null);

  const fetchFreelancers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCity) params.append('city', selectedCity);
      if (experienceLevel) params.append('experienceLevel', experienceLevel);

      const res = await fetch(`/api/freelancers?${params.toString()}`);
      if (res.ok) {
        setFreelancers(await res.json());
      }
    } catch (err) {
      console.error('Fetch freelancers error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFreelancers();
  }, [search, selectedCity, experienceLevel]);

  const loadProfileDetail = async (id: number) => {
    try {
      const res = await fetch(`/api/freelancers/${id}`);
      if (res.ok) {
        setActiveProfile(await res.json());
      }
    } catch (err) {
      console.error('Load detail error:', err);
    }
  };

  useEffect(() => {
    if (initialProfileId) {
      loadProfileDetail(initialProfileId);
    }
  }, [initialProfileId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header & Filters */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {language === 'ur' ? 'پاکستانی ٹاپ فری لانسرز ڈائرکٹری' : 'Find Top Pakistani Freelancers'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Hire pre-vetted local talent specializing in modern software, design, marketing, and AI.
          </p>
        </div>

        {/* Filter controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, skill (e.g. React, Figma, Python)..."
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">All Pakistani Cities</option>
              <option value="Lahore">Lahore</option>
              <option value="Karachi">Karachi</option>
              <option value="Islamabad">Islamabad</option>
              <option value="Rawalpindi">Rawalpindi</option>
              <option value="Faisalabad">Faisalabad</option>
            </select>
          </div>

          <div>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Any Experience Level</option>
              <option value="entry">Entry Level (Student / Junior)</option>
              <option value="intermediate">Intermediate (2–4 Years)</option>
              <option value="expert">Expert (5+ Years)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading verified Pakistani talent...</p>
        </div>
      ) : freelancers.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-xl border border-slate-200">
          <p className="text-sm font-semibold text-slate-700">No freelancers found matching criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {freelancers.map((f) => (
            <div
              key={f.id}
              onClick={() => loadProfileDetail(f.id)}
              className="p-6 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    {f.avatarUrl ? (
                      <img src={f.avatarUrl} alt={f.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-slate-700 text-xs">
                        {f.fullName?.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-900 hover:text-emerald-700 transition-colors">
                        {f.fullName}
                      </h3>
                      {f.isTopRated && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-800 bg-amber-100">
                          Top Rated
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{f.city || 'Pakistan'}</span>
                      <span>·</span>
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="font-semibold text-slate-800">{f.ratingAvg}</span>
                      <span>({f.reviewsCount})</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs font-semibold text-slate-800 line-clamp-1">{f.headline}</p>
                <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">{f.bio}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400">Hourly Rate:</span>
                  <p className="font-bold text-slate-900 font-mono">
                    PKR {(f.hourlyRatePkr || 1500).toLocaleString()}/hr
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400">Completed Jobs:</span>
                  <p className="font-bold text-emerald-700 font-mono">{f.completedJobsCount || 0}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FULL FREELANCER PROFILE MODAL */}
      {activeProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 border border-slate-700">
                  {activeProfile.avatarUrl ? (
                    <img src={activeProfile.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">
                      {activeProfile.fullName?.slice(0, 2)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                    <span>{activeProfile.fullName}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </h3>
                  <p className="text-xs text-slate-300">{activeProfile.city || 'Pakistan'} · {activeProfile.experienceLevel} level</p>
                </div>
              </div>
              <button
                onClick={() => setActiveProfile(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Stats Bar */}
              <div className="grid grid-cols-4 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Hourly Rate</span>
                  <p className="text-xs font-bold text-slate-900 font-mono">
                    PKR {(activeProfile.hourlyRatePkr || 1500).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Rating</span>
                  <p className="text-xs font-bold text-amber-600 flex items-center justify-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <span>{activeProfile.ratingAvg} ({activeProfile.reviewsCount})</span>
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Completed</span>
                  <p className="text-xs font-bold text-slate-900">{activeProfile.completedJobsCount || 0} Projects</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Earned</span>
                  <p className="text-xs font-bold text-emerald-700 font-mono">
                    PKR {(activeProfile.totalEarnedPkr || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Bio & Education */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Professional Overview</h4>
                <p className="text-xs font-semibold text-slate-800">{activeProfile.headline}</p>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {activeProfile.bio}
                </p>
                {activeProfile.education && (
                  <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
                    <GraduationCap className="w-4 h-4 text-emerald-600" />
                    <span>Education: {activeProfile.education}</span>
                  </div>
                )}
              </div>

              {/* Portfolio Showcase */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Portfolio Projects ({activeProfile.portfolio?.length || 0})
                </h4>
                {activeProfile.portfolio && activeProfile.portfolio.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeProfile.portfolio.map((p) => (
                      <div key={p.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                        <div className="h-28 bg-slate-200 rounded overflow-hidden">
                          {p.imageUrl ? (
                            <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                              Preview
                            </div>
                          )}
                        </div>
                        <h5 className="font-bold text-slate-900 text-xs">{p.title}</h5>
                        <p className="text-[11px] text-slate-600 line-clamp-2">{p.description}</p>
                        {p.projectUrl && (
                          <a
                            href={p.projectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline font-medium"
                          >
                            <span>Live Proof</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No showcase projects uploaded yet.</p>
                )}
              </div>

              {/* Verified Client Reviews */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Verified Client Reviews ({activeProfile.reviews?.length || 0})
                </h4>
                {activeProfile.reviews && activeProfile.reviews.length > 0 ? (
                  <div className="space-y-2">
                    {activeProfile.reviews.map((rev) => (
                      <div key={rev.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-xs">{rev.reviewerName}</span>
                          <div className="flex items-center gap-1 text-amber-500">
                            {[...Array(rev.ratingOverall)].map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-amber-500" />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 italic">"{rev.comment}"</p>
                        <span className="text-[10px] text-slate-400">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No client reviews yet.</p>
                )}
              </div>

            </div>

            {/* Modal Bottom CTA */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500">Interested in hiring {activeProfile.fullName}?</span>
              <button
                onClick={() => {
                  setActiveProfile(null);
                  onNavigateToPostJob();
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Post Job to Invite This Freelancer
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
