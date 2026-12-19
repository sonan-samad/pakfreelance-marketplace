import React from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { ShieldCheck, Award, Lock, Sparkles } from 'lucide-react';

interface FooterProps {
  onOpenDocs: () => void;
  onNavigate: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenDocs, onNavigate }) => {
  const { t } = useLanguage();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1: Brand & Purpose */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold text-lg">
                پ
              </div>
              <span className="text-xl font-bold tracking-tight text-white">PakFreelance</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Pakistan’s specialized talent marketplace uniting verified local freelancers with enterprise clients. Built with milestone-based escrow ledgers and local payment gateways.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>State Bank SBP Sandbox Compliant</span>
            </div>
          </div>

          {/* Col 2: For Clients */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">For Clients</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button onClick={() => onNavigate('jobs')} className="hover:text-white transition-colors">
                  {t('browseJobs')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('freelancers')} className="hover:text-white transition-colors">
                  {t('findFreelancers')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('post-job')} className="hover:text-white transition-colors">
                  {t('postAJob')}
                </button>
              </li>
              <li>
                <span className="text-slate-500">Escrow Payment Protection</span>
              </li>
            </ul>
          </div>

          {/* Col 3: For Freelancers */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">For Freelancers</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button onClick={() => onNavigate('jobs')} className="hover:text-white transition-colors">
                  Explore High-Budget Jobs
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('dashboard')} className="hover:text-white transition-colors">
                  Submit Proposals
                </button>
              </li>
              <li>
                <span className="text-slate-500">JazzCash & Easypaisa Instant Payouts</span>
              </li>
              <li>
                <span className="text-slate-500">Student Freelancer Verification</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Fintech Sandbox Partners */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Local Payment Rails</h4>
            <p className="text-xs text-slate-400">
              Test-mode integrated with official Pakistani fintech sandboxes:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <div className="px-3 py-1.5 bg-slate-800 rounded text-xs font-semibold text-red-400 border border-slate-700">
                JazzCash Sandbox
              </div>
              <div className="px-3 py-1.5 bg-slate-800 rounded text-xs font-semibold text-emerald-400 border border-slate-700">
                Easypaisa Sandbox
              </div>
              <div className="px-3 py-1.5 bg-slate-800 rounded text-xs font-semibold text-blue-400 border border-slate-700">
                1Link IBAN Rails
              </div>
            </div>
            <div className="pt-2">
              <button
                onClick={onOpenDocs}
                className="text-xs text-indigo-400 hover:text-indigo-300 underline font-medium cursor-pointer"
              >
                View BS Software Engineering FYP Documentation & ERD →
              </button>
            </div>
          </div>

        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 PakFreelance – Pakistani Freelancer Marketplace. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>ISO 27001 Security Standard</span>
            <span>·</span>
            <span>256-Bit SSL Escrow</span>
            <span>·</span>
            <span>Lahore · Karachi · Islamabad</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
