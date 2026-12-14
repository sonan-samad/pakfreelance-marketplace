process.env.DATABASE_URL = "postgres://postgres:admin123@localhost:5432/pakfreelance";
import { db } from './index.ts';
import {
  users,
  freelancerProfiles,
  clientProfiles,
  categories,
  skills,
  freelancerSkills,
  portfolioProjects,
  jobs,
  jobSkills,
  proposals,
  contracts,
  milestones,
  escrowTransactions,
  payments,
  wallets,
  withdrawals,
  conversations,
  messages,
  reviews,
  disputes,
  notifications,
  verificationRecords,
  auditLogs,
} from './schema.ts';
import bcrypt from 'bcryptjs';

export async function seedDatabase() {
  console.log('Seeding PakFreelance database...');

  // Check if categories already exist
  const existingCategories = await db.select().from(categories);
  if (existingCategories.length > 0) {
    console.log('Database already seeded. Skipping initial seeding.');
    return;
  }

  // 1. Categories
  const categoryData = [
    { name: 'Web & Software Development', nameUr: 'ویب اور سافٹ ویئر ڈویلپمنٹ', slug: 'software-dev', description: 'React, Node.js, Next.js, Python, Mobile Apps, Full-Stack solutions', icon: 'Code' },
    { name: 'UI/UX & Graphic Design', nameUr: 'ڈیزائن اور گرافکس', slug: 'design', description: 'Figma, UI/UX, Logo Design, Mobile Mockups, Brand Identity', icon: 'Palette' },
    { name: 'Digital Marketing & SEO', nameUr: 'ڈیجیٹل مارکیٹنگ اور ایس ای او', slug: 'marketing', description: 'Social Media Marketing, Google Ads, SEO, Content Marketing', icon: 'TrendingUp' },
    { name: 'Content Writing & Translation', nameUr: 'تحریر اور ترجمہ', slug: 'writing', description: 'Urdu & English Copywriting, Technical Articles, Blog Posts, Proofreading', icon: 'FileText' },
    { name: 'AI & Data Science', nameUr: 'مصنوعی ذہانت اور ڈیٹا سائنس', slug: 'ai-data', description: 'Machine Learning, NLP, Data Analytics, Python, TensorFlow', icon: 'Cpu' },
    { name: 'Video Editing & Animation', nameUr: 'ویڈیو ایڈیٹنگ اور اینیمیشن', slug: 'video', description: 'YouTube Video Editing, Reels, 2D/3D Animation, Motion Graphics', icon: 'Video' },
  ];
  const insertedCats = await db.insert(categories).values(categoryData).returning();

  // 2. Skills
  const skillData = [
    { name: 'React.js', slug: 'react', categoryId: insertedCats[0].id },
    { name: 'Node.js', slug: 'nodejs', categoryId: insertedCats[0].id },
    { name: 'TypeScript', slug: 'typescript', categoryId: insertedCats[0].id },
    { name: 'PostgreSQL', slug: 'postgresql', categoryId: insertedCats[0].id },
    { name: 'Next.js', slug: 'nextjs', categoryId: insertedCats[0].id },
    { name: 'Figma', slug: 'figma', categoryId: insertedCats[1].id },
    { name: 'UI/UX Design', slug: 'ui-ux', categoryId: insertedCats[1].id },
    { name: 'Adobe Illustrator', slug: 'illustrator', categoryId: insertedCats[1].id },
    { name: 'SEO Optimization', slug: 'seo', categoryId: insertedCats[2].id },
    { name: 'Social Media Marketing', slug: 'smm', categoryId: insertedCats[2].id },
    { name: 'Urdu Translation', slug: 'urdu-translation', categoryId: insertedCats[3].id },
    { name: 'Technical Writing', slug: 'technical-writing', categoryId: insertedCats[3].id },
    { name: 'Python', slug: 'python', categoryId: insertedCats[4].id },
    { name: 'Machine Learning', slug: 'machine-learning', categoryId: insertedCats[4].id },
    { name: 'Premiere Pro', slug: 'premiere-pro', categoryId: insertedCats[5].id },
  ];
  const insertedSkills = await db.insert(skills).values(skillData).returning();

  // 3. Password Hashes
  const defaultHash = await bcrypt.hash('Pakistan123!', 10);
  const adminHash = await bcrypt.hash('AdminPass123!', 10);

  // 4. Users
  const usersData = [
    {
      uid: 'admin-001',
      email: 'admin@pakfreelance.pk',
      passwordHash: adminHash,
      role: 'admin',
      fullName: 'Tariq Mehmood',
      phone: '+923001234567',
      cnic: '37405-1234567-1',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'en',
    },
    {
      uid: 'freelancer-001',
      email: 'ahmed.khan@pakfreelance.pk',
      passwordHash: defaultHash,
      role: 'freelancer',
      fullName: 'Ahmed Khan',
      phone: '+923219876543',
      cnic: '35202-7654321-3',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'en',
    },
    {
      uid: 'freelancer-002',
      email: 'zainab.ali@pakfreelance.pk',
      passwordHash: defaultHash,
      role: 'freelancer',
      fullName: 'Zainab Ali',
      phone: '+923335551234',
      cnic: '42101-9876543-2',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'ur',
    },
    {
      uid: 'freelancer-003',
      email: 'bilal.tariq@pakfreelance.pk',
      passwordHash: defaultHash,
      role: 'freelancer',
      fullName: 'Bilal Tariq',
      phone: '+923458889900',
      cnic: '37405-4455667-5',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'en',
    },
    {
      uid: 'client-001',
      email: 'usman.sheikh@techcorp.pk',
      passwordHash: defaultHash,
      role: 'client',
      fullName: 'Usman Sheikh',
      phone: '+923007778899',
      cnic: '35201-1122334-9',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'en',
    },
    {
      uid: 'client-002',
      email: 'fatima.noor@crescent.pk',
      passwordHash: defaultHash,
      role: 'client',
      fullName: 'Fatima Noor',
      phone: '+923124455667',
      cnic: '42201-3344556-8',
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
      isVerified: true,
      status: 'active',
      preferredLang: 'ur',
    },
  ];
  const insertedUsers = await db.insert(users).values(usersData).returning();

  const [adminUser, ahmedUser, zainabUser, bilalUser, usmanClient, fatimaClient] = insertedUsers;

  // 5. Wallets for all users
  await db.insert(wallets).values([
    { userId: adminUser.id, availableBalancePkr: 15400, escrowBalancePkr: 0, totalWithdrawnPkr: 0 },
    { userId: ahmedUser.id, availableBalancePkr: 48500, escrowBalancePkr: 35000, totalWithdrawnPkr: 120000 },
    { userId: zainabUser.id, availableBalancePkr: 32000, escrowBalancePkr: 20000, totalWithdrawnPkr: 85000 },
    { userId: bilalUser.id, availableBalancePkr: 65000, escrowBalancePkr: 0, totalWithdrawnPkr: 190000 },
    { userId: usmanClient.id, availableBalancePkr: 25000, escrowBalancePkr: 35000, totalWithdrawnPkr: 0 },
    { userId: fatimaClient.id, availableBalancePkr: 10000, escrowBalancePkr: 20000, totalWithdrawnPkr: 0 },
  ]);

  // 6. Freelancer Profiles
  const insertedProfiles = await db.insert(freelancerProfiles).values([
    {
      userId: ahmedUser.id,
      headline: 'Full-Stack React & Node.js Engineer | Fintech & Escrow Specialist',
      bio: 'Over 5 years of professional experience developing high-scale web platforms. Specialized in modern TypeScript, React 19, Express microservices, and local Pakistani payment integrations (JazzCash, Easypaisa). BS Software Engineering from NUST Islamabad.',
      hourlyRatePkr: 3500,
      experienceLevel: 'expert',
      city: 'Lahore',
      ratingAvg: '4.95',
      reviewsCount: 28,
      totalEarnedPkr: 840000,
      completedJobsCount: 24,
      isTopRated: true,
      education: 'BS Software Engineering, NUST (2020)',
    },
    {
      userId: zainabUser.id,
      headline: 'Senior UI/UX Designer & Brand Strategist | Web & Mobile Apps',
      bio: 'Crafting elegant, accessible, and intuitive digital interfaces for Pakistani startups and global brands. Expert in Figma component systems, interactive prototyping, and dual-language typography (Urdu Nastaliq + English). Graduate of Karachi University Department of Visual Studies.',
      hourlyRatePkr: 2800,
      experienceLevel: 'expert',
      city: 'Karachi',
      ratingAvg: '4.90',
      reviewsCount: 19,
      totalEarnedPkr: 530000,
      completedJobsCount: 18,
      isTopRated: true,
      education: 'Bachelors in Visual Design, KU (2021)',
    },
    {
      userId: bilalUser.id,
      headline: 'Python, FastAPI & AI Solutions Developer',
      bio: 'Specialist in building robust backend APIs, web scraping engines, data transformation pipelines, and LLM implementations. Passionate about automating Pakistani retail and financial workflows with high reliability.',
      hourlyRatePkr: 3200,
      experienceLevel: 'intermediate',
      city: 'Islamabad',
      ratingAvg: '4.85',
      reviewsCount: 14,
      totalEarnedPkr: 410000,
      completedJobsCount: 12,
      isTopRated: false,
      education: 'BS Computer Science, FAST-NUCES Islamabad (2022)',
    },
  ]).returning();

  // 7. Client Profiles
  await db.insert(clientProfiles).values([
    {
      userId: usmanClient.id,
      companyName: 'TechCorp Pakistan Pvt Ltd',
      industry: 'Software & Cloud Services',
      location: 'Gulberg III, Lahore, Pakistan',
      totalSpentPkr: 450000,
      hiresCount: 7,
      aboutCompany: 'Leading technology consulting group delivering digital transformation for logistics, retail, and manufacturing sectors across Pakistan.',
    },
    {
      userId: fatimaClient.id,
      companyName: 'Crescent FinTech Solutions',
      industry: 'Financial Technology & Payments',
      location: 'Clifton, Karachi, Pakistan',
      totalSpentPkr: 290000,
      hiresCount: 4,
      aboutCompany: 'Pioneering micro-lending and digital wallet innovations for SMEs and agricultural businesses in Sindh and Punjab.',
    },
  ]);

  // 8. Freelancer Skills mapping
  await db.insert(freelancerSkills).values([
    { freelancerId: insertedProfiles[0].id, skillId: insertedSkills[0].id }, // React
    { freelancerId: insertedProfiles[0].id, skillId: insertedSkills[1].id }, // Node
    { freelancerId: insertedProfiles[0].id, skillId: insertedSkills[2].id }, // TypeScript
    { freelancerId: insertedProfiles[0].id, skillId: insertedSkills[3].id }, // Postgres
    { freelancerId: insertedProfiles[1].id, skillId: insertedSkills[5].id }, // Figma
    { freelancerId: insertedProfiles[1].id, skillId: insertedSkills[6].id }, // UI/UX
    { freelancerId: insertedProfiles[1].id, skillId: insertedSkills[7].id }, // Illustrator
    { freelancerId: insertedProfiles[2].id, skillId: insertedSkills[12].id }, // Python
    { freelancerId: insertedProfiles[2].id, skillId: insertedSkills[13].id }, // ML
  ]);

  // 9. Portfolio Projects
  await db.insert(portfolioProjects).values([
    {
      freelancerId: insertedProfiles[0].id,
      title: 'PakPay Escrow Gateway',
      description: 'End-to-end milestone payment processing engine with dual JazzCash & Easypaisa sandbox webhook verifications and real-time ledger accounting.',
      projectUrl: 'https://github.com/ahmedkhan/pakpay-escrow',
      imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400',
      completionDate: 'Jan 2026',
    },
    {
      freelancerId: insertedProfiles[0].id,
      title: 'Lahore Logistics Dispatch Portal',
      description: 'High-concurrency React dashboard for tracking 500+ commercial courier vehicles across Punjab with automated SMS dispatch alerts.',
      projectUrl: 'https://lahorelogistics.pk',
      imageUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=400',
      completionDate: 'Nov 2025',
    },
    {
      freelancerId: insertedProfiles[1].id,
      title: 'NayaMart E-Commerce Mobile App UI',
      description: 'Complete 45-screen design system in Figma for Pakistani grocery delivery app with bilingual Urdu/English interface modes.',
      projectUrl: 'https://www.figma.com/@zainabdesign',
      imageUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=400',
      completionDate: 'Feb 2026',
    },
  ]);

  // 10. Sample Jobs
  const jobRecords = await db.insert(jobs).values([
    {
      clientId: usmanClient.id,
      categoryId: insertedCats[0].id,
      title: 'E-Commerce B2B Portal for Textile Wholesale with Local Payments',
      description: 'We require an experienced full-stack developer to build an enterprise B2B portal for our Faisalabad textile mill. Key requirements include order management, inventory syncing, multi-tier pricing, and payment checkout via JazzCash and Easypaisa sandbox. Must follow clean MVC or modular architecture with TypeScript.',
      budgetMinPkr: 80000,
      budgetMaxPkr: 120000,
      budgetType: 'fixed',
      projectDuration: '1 to 2 months',
      experienceLevel: 'expert',
      deadline: '2026-12-15',
      status: 'in_progress',
    },
    {
      clientId: fatimaClient.id,
      categoryId: insertedCats[1].id,
      title: 'Figma UI/UX Redesign for Microfinance Mobile App (Urdu & English)',
      description: 'Looking for a top-tier product designer to redesign our customer onboarding and loan tracking mobile app. The application must feature complete Urdu Nastaliq typography support alongside English, high legibility for low-literacy users, and an intuitive payment authorization workflow.',
      budgetMinPkr: 45000,
      budgetMaxPkr: 65000,
      budgetType: 'fixed',
      projectDuration: '3 to 4 weeks',
      experienceLevel: 'expert',
      deadline: '2026-11-30',
      status: 'in_progress',
    },
    {
      clientId: usmanClient.id,
      categoryId: insertedCats[0].id,
      title: 'Automated FBR POS Invoicing Sync Engine for Retail Outlets',
      description: 'Need a reliable Node.js / PostgreSQL developer to implement a background service that queues retail invoices and dispatches them to the FBR Digital Invoicing Sandbox with retry queues, offline storage, and QR code verification.',
      budgetMinPkr: 50000,
      budgetMaxPkr: 75000,
      budgetType: 'fixed',
      projectDuration: '2 to 3 weeks',
      experienceLevel: 'intermediate',
      deadline: '2026-12-05',
      status: 'open',
    },
    {
      clientId: fatimaClient.id,
      categoryId: insertedCats[3].id,
      title: 'Urdu & English Financial Literacy Content Writing & Localization',
      description: 'We need high-quality financial education articles explaining digital wallets, savings committees (kameti), and mutual funds in simple, accessible Urdu and English for Pakistani youth and women entrepreneurs.',
      budgetMinPkr: 25000,
      budgetMaxPkr: 40000,
      budgetType: 'fixed',
      projectDuration: '2 weeks',
      experienceLevel: 'intermediate',
      deadline: '2026-11-25',
      status: 'open',
    },
  ]).returning();

  // 11. Proposals
  const proposalRecords = await db.insert(proposals).values([
    {
      jobId: jobRecords[0].id,
      freelancerId: ahmedUser.id,
      bidAmountPkr: 95000,
      estimatedDays: 30,
      coverLetter: 'Dear Usman, I have reviewed your Faisalabad textile wholesale requirements in detail. Having built multiple B2B platforms with secure Pakistani payment rails (JazzCash sandbox and Easypaisa Open API), I can deliver a battle-tested portal with robust milestone tracking. My proposed breakdown includes 3 milestones: Architecture & DB, Order Engine, and Fintech Integration.',
      status: 'accepted',
    },
    {
      jobId: jobRecords[1].id,
      freelancerId: zainabUser.id,
      bidAmountPkr: 55000,
      estimatedDays: 20,
      coverLetter: 'Hello Fatima, Designing inclusive financial interfaces for Pakistani audiences is my core passion. I will provide an accessible design system with native Urdu Nastaliq typography and clear visual cues for low-touch transactions. Ready to share interactive Figma prototypes within 7 days.',
      status: 'accepted',
    },
    {
      jobId: jobRecords[2].id,
      freelancerId: bilalUser.id,
      bidAmountPkr: 60000,
      estimatedDays: 14,
      coverLetter: 'Hi Usman, I have hands-on experience building fault-tolerant sync microservices with BullMQ, Redis, and PostgreSQL. I can implement the FBR POS integration with automated retry backoffs and complete cryptographic QR signatures.',
      status: 'submitted',
    },
  ]).returning();

  // 12. Active Contracts
  const contractRecords = await db.insert(contracts).values([
    {
      jobId: jobRecords[0].id,
      proposalId: proposalRecords[0].id,
      clientId: usmanClient.id,
      freelancerId: ahmedUser.id,
      totalAmountPkr: 95000,
      platformFeePct: 5,
      status: 'active',
    },
    {
      jobId: jobRecords[1].id,
      proposalId: proposalRecords[1].id,
      clientId: fatimaClient.id,
      freelancerId: zainabUser.id,
      totalAmountPkr: 55000,
      platformFeePct: 5,
      status: 'active',
    },
  ]).returning();

  // 13. Milestones for Contract 1 (Textile Portal)
  const milestoneRecords = await db.insert(milestones).values([
    {
      contractId: contractRecords[0].id,
      title: 'Milestone 1: Database Architecture, Catalog & Order Workflow',
      description: 'Normalized database schema in PostgreSQL, wholesale customer auth, product catalog with bulk pricing tiers, and cart checkout preview.',
      amountPkr: 35000,
      deadline: '2026-11-20',
      status: 'submitted',
      escrowStatus: 'held',
      submissionNotes: 'Completed database setup, API endpoints, and wholesale product management module. Seed data and Postman collection included.',
      submissionFileUrl: 'https://pakfreelance-storage.pk/deliverables/textile-m1-v1.zip',
    },
    {
      contractId: contractRecords[0].id,
      title: 'Milestone 2: JazzCash & Easypaisa Payment Gateway Integration',
      description: 'Dual sandbox checkout with encrypted HMAC-SHA256 signature verification, instant IPN callback listeners, and escrow ledger credit.',
      amountPkr: 35000,
      deadline: '2026-12-05',
      status: 'pending',
      escrowStatus: 'unfunded',
    },
    {
      contractId: contractRecords[0].id,
      title: 'Milestone 3: Admin Reporting, Inventory Sync & Deployment',
      description: 'Analytics dashboard, invoice PDF generation, automated email/SMS dispatches, and cloud server deployment.',
      amountPkr: 25000,
      deadline: '2026-12-18',
      status: 'pending',
      escrowStatus: 'unfunded',
    },
    // Milestones for Contract 2 (Fintech UI/UX)
    {
      contractId: contractRecords[1].id,
      title: 'Milestone 1: Wireframes & Urdu/English Design System',
      description: 'Figma design tokens, Nastaliq typography hierarchy, mobile component library, and first 15 low-fidelity wireframes.',
      amountPkr: 20000,
      deadline: '2026-11-18',
      status: 'funded',
      escrowStatus: 'held',
    },
    {
      contractId: contractRecords[1].id,
      title: 'Milestone 2: High-Fidelity Interactive Prototypes & Usability Testing',
      description: 'Completed 45 clickable screens with bilingual interactive toggle, onboarding flows, and microfinance transfer animations.',
      amountPkr: 35000,
      deadline: '2026-12-02',
      status: 'pending',
      escrowStatus: 'unfunded',
    },
  ]).returning();

  // 14. Escrow Transactions (Ref Codes: PKF-JC-XXXX and PKF-EP-XXXX)
  await db.insert(escrowTransactions).values([
    {
      milestoneId: milestoneRecords[0].id,
      contractId: contractRecords[0].id,
      payerId: usmanClient.id,
      payeeId: ahmedUser.id,
      amountPkr: 35000,
      feePkr: 1750, // 5%
      status: 'held',
      referenceCode: 'PKF-JC-202611-0081',
    },
    {
      milestoneId: milestoneRecords[3].id,
      contractId: contractRecords[1].id,
      payerId: fatimaClient.id,
      payeeId: zainabUser.id,
      amountPkr: 20000,
      feePkr: 1000,
      status: 'held',
      referenceCode: 'PKF-EP-202611-0092',
    },
  ]);

  // 15. Payments Records (Local Gateway Sandbox Records)
  await db.insert(payments).values([
    {
      userId: usmanClient.id,
      milestoneId: milestoneRecords[0].id,
      paymentMethod: 'jazzcash',
      gatewayTxId: 'JC-SANDBOX-984729103',
      amountPkr: 35000,
      status: 'completed',
      payerPhone: '03007778899',
      rawResponse: JSON.stringify({ pp_ResponseCode: '000', pp_ResponseMessage: 'Transaction Successful', pp_TxnRefNo: 'T20261108001' }),
    },
    {
      userId: fatimaClient.id,
      milestoneId: milestoneRecords[3].id,
      paymentMethod: 'easypaisa',
      gatewayTxId: 'EP-SANDBOX-583920194',
      amountPkr: 20000,
      status: 'completed',
      payerPhone: '03124455667',
      rawResponse: JSON.stringify({ responseCode: '0000', responseDesc: 'APPROVED', transactionId: 'EP99281' }),
    },
  ]);

  // 16. Conversations & Messages
  const convoRecords = await db.insert(conversations).values([
    {
      contractId: contractRecords[0].id,
      clientId: usmanClient.id,
      freelancerId: ahmedUser.id,
    },
    {
      contractId: contractRecords[1].id,
      clientId: fatimaClient.id,
      freelancerId: zainabUser.id,
    },
  ]).returning();

  await db.insert(messages).values([
    {
      conversationId: convoRecords[0].id,
      senderId: usmanClient.id,
      content: 'Assalam-o-Alaikum Ahmed! We have funded Milestone 1 via JazzCash sandbox. Please proceed with the PostgreSQL database structure.',
      readAt: new Date(),
    },
    {
      conversationId: convoRecords[0].id,
      senderId: ahmedUser.id,
      content: 'Walaikum Assalam Usman bhai! Thank you. I have initialized the repository, created the normalized Drizzle schema, and submitted the deliverable for your review.',
      readAt: new Date(),
    },
    {
      conversationId: convoRecords[1].id,
      senderId: fatimaClient.id,
      content: 'Hello Zainab, the initial Urdu typography direction looks magnificent. Looking forward to reviewing the first 15 wireframes.',
      readAt: new Date(),
    },
    {
      conversationId: convoRecords[1].id,
      senderId: zainabUser.id,
      content: 'Thanks Fatima! The Nastaliq font scaling has been tested across mobile viewports. I will upload the Figma component kit today.',
      readAt: new Date(),
    },
  ]);

  // 17. Reviews
  await db.insert(reviews).values([
    {
      contractId: contractRecords[0].id,
      reviewerId: usmanClient.id,
      revieweeId: ahmedUser.id,
      ratingOverall: 5,
      ratingCommunication: 5,
      ratingQuality: 5,
      ratingDeadlines: 5,
      comment: 'Exceptional work by Ahmed! Delivered the high-scale architecture ahead of schedule with flawless Pakistani payment sandbox integration. Highly recommended for complex full-stack engineering.',
    },
    {
      contractId: contractRecords[1].id,
      reviewerId: fatimaClient.id,
      revieweeId: zainabUser.id,
      ratingOverall: 5,
      ratingCommunication: 5,
      ratingQuality: 5,
      ratingDeadlines: 5,
      comment: 'Zainab is among the finest UI/UX designers in Pakistan. Her mastery of dual-language Urdu Nastaliq interfaces is unmatched. Outstanding professionalism.',
    },
  ]);

  // 18. Withdrawals
  await db.insert(withdrawals).values([
    {
      walletId: 2, // Ahmed's wallet
      userId: ahmedUser.id,
      method: 'jazzcash',
      accountTitle: 'Ahmed Khan',
      accountNumber: '03219876543',
      amountPkr: 25000,
      status: 'approved',
      processedAt: new Date(),
    },
    {
      walletId: 3, // Zainab's wallet
      userId: zainabUser.id,
      method: 'easypaisa',
      accountTitle: 'Zainab Ali',
      accountNumber: '03335551234',
      amountPkr: 15000,
      status: 'processed',
      processedAt: new Date(),
    },
  ]);

  // 19. Sample Dispute for Testing Administration & Arbitration
  await db.insert(disputes).values([
    {
      contractId: contractRecords[0].id,
      milestoneId: milestoneRecords[0].id,
      initiatorId: usmanClient.id,
      respondentId: ahmedUser.id,
      reason: 'Specification Alignment Inquiry',
      description: 'Clarification requested regarding the bulk CSV upload format for textile variants. Settled amicably between client and freelancer.',
      status: 'resolved',
      resolution: 'Freelancer delivered updated CSV template with Urdu instructions. Client approved milestone release.',
      resolvedBy: adminUser.id,
    },
  ]);

  // 20. Verification Records (CNIC & Student Verification)
  await db.insert(verificationRecords).values([
    {
      userId: ahmedUser.id,
      cnicNumber: '35202-7654321-3',
      studentInstitution: 'NUST SEECS Alumni',
      status: 'approved',
      reviewedAt: new Date(),
    },
    {
      userId: zainabUser.id,
      cnicNumber: '42101-9876543-2',
      studentInstitution: 'Karachi University Department of Visual Studies',
      status: 'approved',
      reviewedAt: new Date(),
    },
  ]);

  // 21. Audit Logs
  await db.insert(auditLogs).values([
    {
      userId: adminUser.id,
      action: 'SYSTEM_BOOTSTRAP',
      entityType: 'PLATFORM',
      entityId: 'PAKFREELANCE_V1',
      ipAddress: '127.0.0.1',
      metadata: 'System bootstrapped with PostgreSQL 24-table relational architecture.',
    },
    {
      userId: usmanClient.id,
      action: 'ESCROW_FUNDED',
      entityType: 'ESCROW_TRANSACTION',
      entityId: 'PKF-JC-202611-0081',
      ipAddress: '192.168.1.10',
      metadata: 'Milestone 1 funded with PKR 35,000 via JazzCash sandbox.',
    },
  ]);

  console.log('PakFreelance database successfully seeded with authentic Pakistani records!');
}
