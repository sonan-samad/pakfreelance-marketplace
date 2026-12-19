import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  Briefcase,
  Users,
  ShieldCheck,
  FileCode2,
  Globe,
  ChevronDown,
  LogOut,
  Wallet,
  MessageSquare,
  PlusCircle,
  FileText,
  UserCheck,
} from 'lucide-react';

interface NavbarProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenDocs: () => void;
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  onOpenDocs,
  currentView,
  onNavigate,
}) => {
  const { user, wallet, logout, switchDemoUser } = useAuth();
  const { language, setLanguage, t, isRtl } = useLanguage();
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const demoAccounts = [
    {
      role: 'freelancer' as const,
      name: 'Ahmed Khan',
      title: 'Full-Stack React & Node (Freelancer)',
      email: 'ahmed.khan@pakfreelance.pk',
      balance: 'PKR 48,500',
    },
    {
      role: 'freelancer' as const,
      name: 'Zainab Ali',
      title: 'UI/UX & Brand Designer (Freelancer)',
      email: 'zainab.ali@pakfreelance.pk',
      balance: 'PKR 32,000',
    },
    {
      role: 'client' as const,
      name: 'Usman Sheikh',
      title: 'CEO, TechCorp Pakistan (Client)',
      email: 'usman.sheikh@techcorp.pk',
      balance: 'PKR 25,000',
    },
    {
      role: 'client' as const,
      name: 'Fatima Noor',
      title: 'PM, Crescent FinTech (Client)',
      email: 'fatima.noor@crescent.pk',
      balance: 'PKR 10,000',
    },
    {
      role: 'admin' as const,
      name: 'Tariq Mehmood',
      title: 'System Administrator (Admin)',
      email: 'admin@pakfreelance.pk',
      balance: 'PKR 15,400 Fees',
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 group text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-sm group-hover:bg-emerald-700 transition-colors">
              پ
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                PakFreelance
              </span>
              <span className="text-[10px] text-emerald-700 font-medium tracking-wide">
                پاک فری لانس · Escrow
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            onClick={() => onNavigate('jobs')}
            className={`cursor-pointer transition-colors hover:text-slate-900 ${
              currentView === 'jobs' ? 'text-emerald-700 font-semibold' : ''
            }`}
          >
            {t('browseJobs')}
          </button>

          <button
            onClick={() => onNavigate('freelancers')}
            className={`cursor-pointer transition-colors hover:text-slate-900 ${
              currentView === 'freelancers' ? 'text-emerald-700 font-semibold' : ''
            }`}
          >
            {t('findFreelancers')}
          </button>

          {user && (
            <button
              onClick={() => onNavigate('dashboard')}
              className={`cursor-pointer transition-colors hover:text-slate-900 ${
                currentView === 'dashboard' ? 'text-emerald-700 font-semibold' : ''
              }`}
            >
              {t('dashboard')}
            </button>
          )}

          {user && (
            <button
              onClick={() => onNavigate('messages')}
              className={`cursor-pointer transition-colors hover:text-slate-900 ${
                currentView === 'messages' ? 'text-emerald-700 font-semibold' : ''
              }`}
            >
              {t('messages')}
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              onClick={() => onNavigate('admin')}
              className={`cursor-pointer transition-colors hover:text-slate-900 ${
                currentView === 'admin' ? 'text-emerald-700 font-semibold' : ''
              }`}
            >
              {t('adminPanel')}
            </button>
          )}

          <button
            onClick={onOpenDocs}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
            title="BS Software Engineering Final Year Project Documentation"
          >
            <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>{t('fypDocs')}</span>
          </button>
        </nav>

        {/* Zone 3: Actions & Role Control */}
        <div className="flex items-center gap-3 shrink-0">
          
          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
            title="Toggle English / اردو"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{language === 'en' ? 'اردو' : 'English'}</span>
          </button>

          {/* Demo User Fast-Switcher */}
          <div className="relative">
            <button
              onClick={() => setDemoMenuOpen(!demoMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors cursor-pointer"
              title="Switch demo role without logging out"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">{user ? user.fullName.split(' ')[0] : 'Demo Users'}</span>
              <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-200/60 px-1 rounded">
                {user?.role || 'Switch'}
              </span>
              <ChevronDown className="w-3 h-3 text-emerald-700" />
            </button>

            {demoMenuOpen && (
              <div
                className={`absolute ${
                  isRtl ? 'left-0' : 'right-0'
                } mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-200 py-2 z-50`}
              >
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  Switch Demo Account (FYP Evaluator)
                </div>
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    onClick={() => {
                      switchDemoUser(acc.role, acc.email);
                      setDemoMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex flex-col hover:bg-slate-50 transition-colors ${
                      user?.email === acc.email ? 'bg-emerald-50/70 border-l-2 border-emerald-600' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{acc.name}</span>
                      <span className="text-[10px] text-emerald-700">{acc.balance}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">{acc.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary CTA / User Profile Menu */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 cursor-pointer p-1 rounded-full hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs overflow-hidden border border-slate-300">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    user.fullName.slice(0, 2).toUpperCase()
                  )}
                </div>
              </button>

              {userMenuOpen && (
                <div
                  className={`absolute ${
                    isRtl ? 'left-0' : 'right-0'
                  } mt-2 w-56 bg-white rounded-lg shadow-xl border border-slate-200 py-1.5 z-50`}
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                      <Wallet className="w-3.5 h-3.5" />
                      <span>PKR {(wallet?.availableBalancePkr || 0).toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onNavigate('dashboard');
                      setUserMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t('dashboard')}</span>
                  </button>

                  {user.role === 'client' && (
                    <button
                      onClick={() => {
                        onNavigate('post-job');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t('postAJob')}</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onNavigate('messages');
                      setUserMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t('messages')}</span>
                  </button>

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={() => {
                      logout();
                      setUserMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-500" />
                    <span>{t('logout')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
              >
                {t('login')}
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                {t('register')}
              </button>
            </div>
          )}

          {/* Quick Post a Job shortcut for clients */}
          {user?.role === 'client' && (
            <button
              onClick={() => onNavigate('post-job')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t('postAJob')}</span>
            </button>
          )}

        </div>

      </div>
    </header>
  );
};
