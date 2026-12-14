import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'ur';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  isRtl: boolean;
}

const translations: Record<string, { en: string; ur: string }> = {
  // Brand & Nav
  appName: { en: 'PakFreelance', ur: 'پاک فری لانس' },
  tagline: { en: 'Pakistan’s Premier Freelance & Escrow Marketplace', ur: 'پاکستان کا سب سے معتبر فری لانس اور ایسکرو پلیٹ فارم' },
  browseJobs: { en: 'Browse Jobs', ur: 'پروجیکٹس تلاش کریں' },
  findFreelancers: { en: 'Find Freelancers', ur: 'فری لانسرز تلاش کریں' },
  howItWorks: { en: 'How It Works', ur: 'یہ کیسے کام کرتا ہے' },
  postAJob: { en: 'Post a Job', ur: 'کام پوسٹ کریں' },
  login: { en: 'Sign In', ur: 'لاگ ان' },
  register: { en: 'Join Free', ur: 'رجسٹر ہوں' },
  dashboard: { en: 'Dashboard', ur: 'ڈیش بورڈ' },
  myProposals: { en: 'My Proposals', ur: 'میری تجاویز' },
  contracts: { en: 'Active Contracts', ur: 'فعال معاہدے' },
  wallet: { en: 'Wallet & Escrow', ur: 'والیٹ اور ایسکرو' },
  messages: { en: 'Messages', ur: 'پیغامات' },
  logout: { en: 'Sign Out', ur: 'لاگ آؤٹ' },
  adminPanel: { en: 'Admin CRM', ur: 'انتظامی پینل' },
  switchDemoUser: { en: 'Demo Accounts', ur: 'ڈیمو اکاؤنٹس' },
  fypDocs: { en: 'FYP Software Specs', ur: 'سافٹ ویئر دستاویزات' },

  // Hero
  heroTitle: { en: 'Hire Verified Pakistani Freelancers with Milestone-Safe Escrow', ur: 'تصدیق شدہ پاکستانی فری لانسرز ہائر کریں، مکمل محفوظ ایسکرو ادائیگی کے ساتھ' },
  heroSubtitle: {
    en: 'Empowering local businesses, startups, and students with trusted local payments via JazzCash and Easypaisa. Fair fees, instant withdrawals, and verified contracts.',
    ur: 'جیز کیش اور ایزی پیسہ کے ذریعے محفوظ مقامی ادائیگیاں۔ پاکستانی کاروباروں، اسٹارٹ اپس اور باصلاحیت نوجوانوں کے لیے قابلِ اعتماد پلیٹ فارم۔',
  },
  searchPlaceholder: { en: 'Search React, UI/UX, Content Writing, Python...', ur: 'سافٹ ویئر، گرافک ڈیزائننگ، تحریر یا دیگر ہنر تلاش کریں...' },
  searchButton: { en: 'Search Jobs', ur: 'تلاش کریں' },
  findTalentButton: { en: 'Explore Top Talent', ur: 'بہترین فری لانسرز دیکھیں' },
  postJobFree: { en: 'Post a Job Now', ur: 'پروجیکٹ پوسٹ کریں' },

  // Stats
  statEscrow: { en: 'PKR 15M+ Escrow Protected', ur: '15 ملین+ محفوظ ایسکرو رقم' },
  statFreelancers: { en: '18,500+ Pakistani Freelancers', ur: '18,500+ پاکستانی فری لانسرز' },
  statSuccess: { en: '98.7% Contract Completion', ur: '98.7% مکمل کامیاب منصوبے' },
  statSpeed: { en: 'Instant JazzCash/Easypaisa Payouts', ur: 'فوری جیز کیش اور ایزی پیسہ ٹرانسفر' },

  // Payment Badges
  localPaymentsTitle: { en: 'Official Local Payment Integrations', ur: 'مقامی ادائیگیوں کے معتبر ذرائع' },
  jazzcashLabel: { en: 'JazzCash Sandbox', ur: 'جیز کیش سینڈ باکس' },
  easypaisaLabel: { en: 'Easypaisa Sandbox', ur: 'ایزی پیسہ سینڈ باکس' },
  escrowProtectedBadge: { en: '100% Milestone Escrow Protected', ur: '100% محفوظ مرحلہ وار ایسکرو' },

  // Roles
  freelancerRole: { en: 'Freelancer', ur: 'فری لانسر' },
  clientRole: { en: 'Client / Employer', ur: 'کلائنٹ / آجر' },
  adminRole: { en: 'System Administrator', ur: 'سسٹم ایڈمن' },

  // Actions
  submitProposal: { en: 'Submit Proposal', ur: 'تجویز جمع کروائیں' },
  hireFreelancer: { en: 'Hire Freelancer', ur: 'فری لانسر ہائر کریں' },
  fundMilestone: { en: 'Fund Milestone', ur: 'رقم ایسکرو میں جمع کریں' },
  submitWork: { en: 'Submit Deliverable', ur: 'مکمل کام جمع کروائیں' },
  approveRelease: { en: 'Approve & Release Funds', ur: 'کام منظور کریں اور رقم ریلیز کریں' },
  requestRevision: { en: 'Request Revision', ur: 'ترمیم کی درخواست کریں' },
  raiseDispute: { en: 'Open Dispute', ur: 'تنازعہ درج کروائیں' },
  withdrawFunds: { en: 'Withdraw to JazzCash / Easypaisa', ur: 'رقم نکلوانے کی درخواست' },
  availableBalance: { en: 'Available Balance', ur: 'دستیاب رقم' },
  escrowBalance: { en: 'Held in Escrow', ur: 'ایسکرو میں محفوظ رقم' },
  totalEarned: { en: 'Total Earned', ur: 'کل کمائی' },
  totalSpent: { en: 'Total Spent', ur: 'کل خرچ' },

  // Statuses
  open: { en: 'Open', ur: 'کھلا ہے' },
  inProgress: { en: 'In Progress', ur: 'جاری ہے' },
  completed: { en: 'Completed', ur: 'مکمل' },
  funded: { en: 'Funded in Escrow', ur: 'ایسکرو میں محفوظ' },
  pending: { en: 'Pending', ur: 'زیرِ التواء' },
  submitted: { en: 'Submitted for Review', ur: 'جائزے کے لیے پیش' },
  approved: { en: 'Approved & Released', ur: 'منظور شدہ اور ادا شدہ' },
  disputed: { en: 'Disputed', ur: 'تنازعہ میں' },
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key: string) => key,
  isRtl: false,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('pakfreelance_lang');
    return (saved as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('pakfreelance_lang', lang);
  };

  const isRtl = language === 'ur';

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [isRtl, language]);

  const t = (key: string): string => {
    const entry = translations[key];
    if (!entry) return key;
    return entry[language] || entry.en || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRtl }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
