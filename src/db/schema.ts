import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. Users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase UID or unique account identifier
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('freelancer'), // 'freelancer' | 'client' | 'admin'
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  cnic: text('cnic'),
  avatarUrl: text('avatar_url'),
  isVerified: boolean('is_verified').default(false),
  status: text('status').default('active'), // 'active' | 'suspended' | 'pending'
  preferredLang: text('preferred_lang').default('en'), // 'en' | 'ur'
  createdAt: timestamp('created_at').defaultNow(),
});

// 2. Freelancer Profiles
export const freelancerProfiles = pgTable('freelancer_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  headline: text('headline'),
  bio: text('bio'),
  hourlyRatePkr: integer('hourly_rate_pkr').default(1500),
  experienceLevel: text('experience_level').default('intermediate'), // 'entry' | 'intermediate' | 'expert'
  city: text('city').default('Lahore'),
  ratingAvg: text('rating_avg').default('5.0'),
  reviewsCount: integer('reviews_count').default(0),
  totalEarnedPkr: integer('total_earned_pkr').default(0),
  completedJobsCount: integer('completed_jobs_count').default(0),
  isTopRated: boolean('is_top_rated').default(false),
  education: text('education'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Client Profiles
export const clientProfiles = pgTable('client_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  companyName: text('company_name'),
  industry: text('industry'),
  location: text('location').default('Karachi, Pakistan'),
  totalSpentPkr: integer('total_spent_pkr').default(0),
  hiresCount: integer('hires_count').default(0),
  aboutCompany: text('about_company'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 4. Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  nameUr: text('name_ur').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  icon: text('icon').default('Code'),
});

// 5. Skills
export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull(),
  categoryId: integer('category_id').references(() => categories.id),
});

// 6. Freelancer Skills
export const freelancerSkills = pgTable('freelancer_skills', {
  id: serial('id').primaryKey(),
  freelancerId: integer('freelancer_id').references(() => freelancerProfiles.id).notNull(),
  skillId: integer('skill_id').references(() => skills.id).notNull(),
});

// 7. Portfolio Projects
export const portfolioProjects = pgTable('portfolio_projects', {
  id: serial('id').primaryKey(),
  freelancerId: integer('freelancer_id').references(() => freelancerProfiles.id).notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  projectUrl: text('project_url'),
  imageUrl: text('image_url'),
  completionDate: text('completion_date'),
});

// 8. Jobs
export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => users.id).notNull(),
  categoryId: integer('category_id').references(() => categories.id).notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  budgetMinPkr: integer('budget_min_pkr').notNull(),
  budgetMaxPkr: integer('budget_max_pkr').notNull(),
  budgetType: text('budget_type').default('fixed'), // 'fixed' | 'hourly'
  projectDuration: text('project_duration').default('1 to 3 months'),
  experienceLevel: text('experience_level').default('intermediate'),
  deadline: text('deadline'),
  status: text('status').default('open'), // 'open' | 'in_progress' | 'completed' | 'closed'
  createdAt: timestamp('created_at').defaultNow(),
});

// 9. Job Skills
export const jobSkills = pgTable('job_skills', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id).notNull(),
  skillId: integer('skill_id').references(() => skills.id).notNull(),
});

// 10. Proposals
export const proposals = pgTable('proposals', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id).notNull(),
  freelancerId: integer('freelancer_id').references(() => users.id).notNull(),
  bidAmountPkr: integer('bid_amount_pkr').notNull(),
  estimatedDays: integer('estimated_days').notNull(),
  coverLetter: text('cover_letter').notNull(),
  status: text('status').default('submitted'), // 'submitted' | 'shortlisted' | 'accepted' | 'rejected'
  createdAt: timestamp('created_at').defaultNow(),
});

// 11. Contracts
export const contracts = pgTable('contracts', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id).notNull(),
  proposalId: integer('proposal_id').references(() => proposals.id),
  clientId: integer('client_id').references(() => users.id).notNull(),
  freelancerId: integer('freelancer_id').references(() => users.id).notNull(),
  totalAmountPkr: integer('total_amount_pkr').notNull(),
  platformFeePct: integer('platform_fee_pct').default(5),
  status: text('status').default('active'), // 'active' | 'completed' | 'disputed' | 'cancelled'
  startDate: timestamp('start_date').defaultNow(),
  endDate: timestamp('end_date'),
});

// 12. Milestones
export const milestones = pgTable('milestones', {
  id: serial('id').primaryKey(),
  contractId: integer('contract_id').references(() => contracts.id).notNull(),
  title: text('title').notNull(),
  description: text('description'),
  amountPkr: integer('amount_pkr').notNull(),
  deadline: text('deadline'),
  status: text('status').default('pending'), // 'pending' | 'funded' | 'submitted' | 'approved' | 'revision_requested'
  escrowStatus: text('escrow_status').default('unfunded'), // 'unfunded' | 'held' | 'released' | 'refunded' | 'disputed'
  submissionNotes: text('submission_notes'),
  submissionFileUrl: text('submission_file_url'),
  revisionCount: integer('revision_count').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

// 13. Escrow Transactions
export const escrowTransactions = pgTable('escrow_transactions', {
  id: serial('id').primaryKey(),
  milestoneId: integer('milestone_id').references(() => milestones.id).notNull(),
  contractId: integer('contract_id').references(() => contracts.id).notNull(),
  payerId: integer('payer_id').references(() => users.id).notNull(),
  payeeId: integer('payee_id').references(() => users.id).notNull(),
  amountPkr: integer('amount_pkr').notNull(),
  feePkr: integer('fee_pkr').default(0),
  status: text('status').default('held'), // 'held' | 'released' | 'refunded' | 'disputed'
  referenceCode: text('reference_code').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow(),
  releasedAt: timestamp('released_at'),
});

// 14. Payments
export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  milestoneId: integer('milestone_id').references(() => milestones.id),
  paymentMethod: text('payment_method').notNull(), // 'jazzcash' | 'easypaisa'
  gatewayTxId: text('gateway_tx_id').notNull().unique(),
  amountPkr: integer('amount_pkr').notNull(),
  status: text('status').default('completed'), // 'pending' | 'completed' | 'failed'
  payerPhone: text('payer_phone'),
  rawResponse: text('raw_response'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 15. Wallets
export const wallets = pgTable('wallets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  availableBalancePkr: integer('available_balance_pkr').default(0),
  escrowBalancePkr: integer('escrow_balance_pkr').default(0),
  totalWithdrawnPkr: integer('total_withdrawn_pkr').default(0),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 16. Withdrawals
export const withdrawals = pgTable('withdrawals', {
  id: serial('id').primaryKey(),
  walletId: integer('wallet_id').references(() => wallets.id).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
  method: text('method').notNull(), // 'jazzcash' | 'easypaisa' | 'bank_transfer'
  accountTitle: text('account_title').notNull(),
  accountNumber: text('account_number').notNull(),
  amountPkr: integer('amount_pkr').notNull(),
  status: text('status').default('pending'), // 'pending' | 'approved' | 'rejected' | 'processed'
  requestedAt: timestamp('requested_at').defaultNow(),
  processedAt: timestamp('processed_at'),
});

// 17. Conversations
export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  contractId: integer('contract_id').references(() => contracts.id),
  clientId: integer('client_id').references(() => users.id).notNull(),
  freelancerId: integer('freelancer_id').references(() => users.id).notNull(),
  lastMessageAt: timestamp('last_message_at').defaultNow(),
});

// 18. Messages
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id').references(() => conversations.id).notNull(),
  senderId: integer('sender_id').references(() => users.id).notNull(),
  content: text('content').notNull(),
  attachmentUrl: text('attachment_url'),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 19. Reviews
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  contractId: integer('contract_id').references(() => contracts.id).notNull(),
  reviewerId: integer('reviewer_id').references(() => users.id).notNull(),
  revieweeId: integer('reviewee_id').references(() => users.id).notNull(),
  ratingOverall: integer('rating_overall').notNull(),
  ratingCommunication: integer('rating_communication').default(5),
  ratingQuality: integer('rating_quality').default(5),
  ratingDeadlines: integer('rating_deadlines').default(5),
  comment: text('comment').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 20. Disputes
export const disputes = pgTable('disputes', {
  id: serial('id').primaryKey(),
  contractId: integer('contract_id').references(() => contracts.id).notNull(),
  milestoneId: integer('milestone_id').references(() => milestones.id),
  initiatorId: integer('initiator_id').references(() => users.id).notNull(),
  respondentId: integer('respondent_id').references(() => users.id).notNull(),
  reason: text('reason').notNull(),
  description: text('description').notNull(),
  status: text('status').default('open'), // 'open' | 'under_review' | 'resolved' | 'rejected'
  resolution: text('resolution'),
  resolvedBy: integer('resolved_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
});

// 21. Dispute Evidence
export const disputeEvidence = pgTable('dispute_evidence', {
  id: serial('id').primaryKey(),
  disputeId: integer('dispute_id').references(() => disputes.id).notNull(),
  uploaderId: integer('uploader_id').references(() => users.id).notNull(),
  fileUrl: text('file_url').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 22. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  titleUr: text('title_ur').notNull(),
  message: text('message').notNull(),
  messageUr: text('message_ur').notNull(),
  type: text('type').default('info'), // 'milestone' | 'payment' | 'proposal' | 'message' | 'dispute'
  link: text('link'),
  isRead: boolean('is_read').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 23. Verification Records
export const verificationRecords = pgTable('verification_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  cnicNumber: text('cnic_number'),
  studentInstitution: text('student_institution'),
  status: text('status').default('pending'), // 'pending' | 'approved' | 'rejected'
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 24. Audit Logs
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  ipAddress: text('ip_address'),
  metadata: text('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});
// 25. Bookmarks (Saved Jobs & Saved Freelancers)
export const bookmarks = pgTable('bookmarks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  targetType: text('target_type').notNull(), // 'job' | 'freelancer'
  targetId: integer('target_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relational Definitions
export const usersRelations = relations(users, ({ one, many }) => ({
  freelancerProfile: one(freelancerProfiles, {
    fields: [users.id],
    references: [freelancerProfiles.userId],
  }),
  clientProfile: one(clientProfiles, {
    fields: [users.id],
    references: [clientProfiles.userId],
  }),
  wallet: one(wallets, {
    fields: [users.id],
    references: [wallets.userId],
  }),
  jobs: many(jobs),
  proposals: many(proposals),
  notifications: many(notifications),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  client: one(users, {
    fields: [jobs.clientId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [jobs.categoryId],
    references: [categories.id],
  }),
  proposals: many(proposals),
  jobSkills: many(jobSkills),
}));

export const contractsRelations = relations(contracts, ({ one, many }) => ({
  job: one(jobs, {
    fields: [contracts.jobId],
    references: [jobs.id],
  }),
  client: one(users, {
    fields: [contracts.clientId],
    references: [users.id],
  }),
  freelancer: one(users, {
    fields: [contracts.freelancerId],
    references: [users.id],
  }),
  milestones: many(milestones),
  disputes: many(disputes),
  reviews: many(reviews),
}));

export const milestonesRelations = relations(milestones, ({ one, many }) => ({
  contract: one(contracts, {
    fields: [milestones.contractId],
    references: [contracts.id],
  }),
  escrowTransactions: many(escrowTransactions),
}));
