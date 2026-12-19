export type UserRole = 'freelancer' | 'client' | 'admin';

export interface User {
  id: number;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string | null;
  cnic?: string | null;
  avatarUrl?: string | null;
  isVerified?: boolean;
  preferredLang?: 'en' | 'ur';
}

export interface Wallet {
  id?: number;
  userId: number;
  availableBalancePkr: number;
  escrowBalancePkr: number;
  totalWithdrawnPkr: number;
}

export interface FreelancerProfile {
  id: number;
  userId: number;
  fullName?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  headline?: string | null;
  bio?: string | null;
  hourlyRatePkr?: number;
  experienceLevel?: 'entry' | 'intermediate' | 'expert';
  city?: string;
  ratingAvg?: string;
  reviewsCount?: number;
  totalEarnedPkr?: number;
  completedJobsCount?: number;
  isTopRated?: boolean;
  education?: string | null;
  portfolio?: PortfolioProject[];
  reviews?: Review[];
}

export interface ClientProfile {
  id: number;
  userId: number;
  companyName?: string | null;
  industry?: string | null;
  location?: string | null;
  totalSpentPkr?: number;
  hiresCount?: number;
  aboutCompany?: string | null;
}

export interface Category {
  id: number;
  name: string;
  nameUr: string;
  slug: string;
  description?: string;
  icon?: string;
}

export interface Skill {
  id: number;
  name: string;
  slug: string;
  categoryId?: number;
}

export interface PortfolioProject {
  id: number;
  freelancerId: number;
  title: string;
  description: string;
  projectUrl?: string | null;
  imageUrl?: string | null;
  completionDate?: string | null;
}

export interface Job {
  id: number;
  clientId: number;
  categoryId: number;
  title: string;
  description: string;
  budgetMinPkr: number;
  budgetMaxPkr: number;
  budgetType?: string;
  projectDuration?: string;
  experienceLevel?: string;
  deadline?: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'closed';
  createdAt: string;
  clientName?: string;
  clientAvatar?: string;
  clientVerified?: boolean;
  categoryName?: string;
  categoryNameUr?: string;
  proposalsCount?: number;
  clientProfile?: ClientProfile;
}

export interface Proposal {
  id: number;
  jobId: number;
  freelancerId: number;
  bidAmountPkr: number;
  estimatedDays: number;
  coverLetter: string;
  status: 'submitted' | 'shortlisted' | 'accepted' | 'rejected';
  createdAt: string;
  freelancerName?: string;
  freelancerEmail?: string;
  freelancerAvatar?: string;
  freelancerVerified?: boolean;
  headline?: string;
  city?: string;
  ratingAvg?: string;
  reviewsCount?: number;
  completedJobsCount?: number;
  jobTitle?: string;
  jobBudgetMin?: number;
  jobBudgetMax?: number;
  clientName?: string;
}

export interface Contract {
  id: number;
  jobId: number;
  proposalId?: number;
  clientId: number;
  freelancerId: number;
  totalAmountPkr: number;
  platformFeePct: number;
  status: 'active' | 'completed' | 'disputed' | 'cancelled';
  startDate: string;
  endDate?: string | null;
  jobTitle: string;
  jobDescription?: string;
  clientName: string;
  clientEmail?: string;
  freelancerName: string;
  freelancerEmail?: string;
  milestones?: Milestone[];
}

export interface Milestone {
  id: number;
  contractId: number;
  title: string;
  description?: string;
  amountPkr: number;
  deadline?: string | null;
  status: 'pending' | 'funded' | 'submitted' | 'approved' | 'revision_requested' | 'refunded';
  escrowStatus: 'unfunded' | 'held' | 'released' | 'refunded' | 'disputed';
  submissionNotes?: string | null;
  submissionFileUrl?: string | null;
  revisionCount?: number;
  createdAt: string;
}

export interface EscrowTransaction {
  id: number;
  milestoneId: number;
  contractId: number;
  payerId: number;
  payeeId: number;
  amountPkr: number;
  feePkr: number;
  status: 'held' | 'released' | 'refunded' | 'disputed';
  referenceCode: string;
  createdAt: string;
  releasedAt?: string | null;
  payerName?: string;
  payeeName?: string;
}

export interface PaymentRecord {
  id: number;
  userId: number;
  milestoneId?: number;
  paymentMethod: 'jazzcash' | 'easypaisa';
  gatewayTxId: string;
  amountPkr: number;
  status: 'completed' | 'pending' | 'failed';
  payerPhone?: string;
  createdAt: string;
}

export interface Withdrawal {
  id: number;
  walletId: number;
  userId: number;
  method: 'jazzcash' | 'easypaisa' | 'bank_transfer';
  accountTitle: string;
  accountNumber: string;
  amountPkr: number;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  requestedAt: string;
  processedAt?: string | null;
  userName?: string;
}

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  attachmentUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
  senderName?: string;
  senderAvatar?: string;
}

export interface Conversation {
  id: number;
  contractId?: number;
  clientId: number;
  freelancerId: number;
  lastMessageAt: string;
  clientName: string;
  clientAvatar?: string;
  freelancerName: string;
  freelancerAvatar?: string;
  jobTitle?: string;
}

export interface Review {
  id: number;
  contractId: number;
  reviewerId: number;
  revieweeId: number;
  ratingOverall: number;
  ratingCommunication: number;
  ratingQuality: number;
  ratingDeadlines: number;
  comment: string;
  createdAt: string;
  reviewerName?: string;
  reviewerAvatar?: string;
}

export interface Dispute {
  id: number;
  contractId: number;
  milestoneId?: number;
  initiatorId: number;
  respondentId: number;
  reason: string;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected';
  resolution?: string | null;
  createdAt: string;
  initiatorName?: string;
  respondentName?: string;
}

export interface AdminStats {
  totalUsers: number;
  totalFreelancers: number;
  totalClients: number;
  totalJobs: number;
  activeContracts: number;
  completedContracts: number;
  openDisputes: number;
  totalTransactionVolumePkr: number;
  totalEscrowHeldPkr: number;
  platformFeeRevenuePkr: number;
  pendingWithdrawalsCount: number;
}
