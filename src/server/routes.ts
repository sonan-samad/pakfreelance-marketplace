import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { eq, desc, and, or, sql, like, ilike } from 'drizzle-orm';
import { db } from '../db/index.ts';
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
  disputeEvidence,
  notifications,
  verificationRecords,
  auditLogs,
} from '../db/schema.ts';
import {
  authenticateToken,
  requireRole,
  generateToken,
  AuthenticatedRequest,
} from './auth.ts';
import { JazzCashService, EasypaisaService } from './paymentGateways.ts';

const router = express.Router();

// Helper to log platform audits
async function logAudit(userId: number | null, action: string, entityType: string, entityId?: string, metadata?: string) {
  try {
    await db.insert(auditLogs).values({
      userId: userId || undefined,
      action,
      entityType,
      entityId,
      ipAddress: '127.0.0.1',
      metadata,
    });
  } catch (err) {
    console.error('Audit log failed:', err);
  }
}

// Helper to push notification
async function createNotification(userId: number, title: string, titleUr: string, message: string, messageUr: string, type: string = 'info', link?: string) {
  try {
    await db.insert(notifications).values({
      userId,
      title,
      titleUr,
      message,
      messageUr,
      type,
      link,
    });
  } catch (err) {
    console.error('Notification creation failed:', err);
  }
}

// ==========================================
// 1. AUTHENTICATION & USER MANAGEMENT
// ==========================================

router.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, role, fullName, phone, cnic, preferredLang } = req.body;

    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, password, and full name are required.' });
    }

    const validRoles = ['freelancer', 'client', 'admin'];
    const chosenRole = validRoles.includes(role) ? role : 'freelancer';

    // Check duplicate
    const existing = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [newUser] = await db.insert(users).values({
      email: email.toLowerCase().trim(),
      passwordHash,
      role: chosenRole,
      fullName: fullName.trim(),
      phone: phone || null,
      cnic: cnic || null,
      preferredLang: preferredLang === 'ur' ? 'ur' : 'en',
      status: 'active',
      isVerified: false,
    }).returning();

    // Create wallet with 0 PKR
    await db.insert(wallets).values({
      userId: newUser.id,
      availableBalancePkr: 0,
      escrowBalancePkr: 0,
      totalWithdrawnPkr: 0,
    });

    // Create profile
    if (chosenRole === 'freelancer') {
      await db.insert(freelancerProfiles).values({
        userId: newUser.id,
        headline: 'Professional Freelancer in Pakistan',
        bio: 'Welcome to my profile. Let us collaborate on exceptional projects.',
        city: 'Lahore',
      });
    } else if (chosenRole === 'client') {
      await db.insert(clientProfiles).values({
        userId: newUser.id,
        companyName: fullName + ' Enterprise',
        location: 'Karachi, Pakistan',
      });
    }

    await logAudit(newUser.id, 'USER_REGISTERED', 'USER', newUser.id.toString(), `Role: ${chosenRole}`);
    await createNotification(
      newUser.id,
      'Welcome to PakFreelance!',
      'پاک فری لانس میں خوش آمدید!',
      'Your account has been created. Start exploring jobs or hiring talent today.',
      'آپ کا اکاؤنٹ بن گیا ہے۔ آج ہی پروجیکٹس تلاش کریں یا فری لانسر ہائر کریں۔',
      'info'
    );

    const token = generateToken({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role as any,
      fullName: newUser.fullName,
    });

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        fullName: newUser.fullName,
        phone: newUser.phone,
        preferredLang: newUser.preferredLang,
      },
    });
  } catch (error: any) {
    console.error('Registration failed:', error);
    res.status(500).json({ error: error.message || 'Registration failed' });
  }
});

router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by administration. Contact support@pakfreelance.pk' });
    }

    const isMatch = user.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role as any,
      fullName: user.fullName,
    });

    await logAudit(user.id, 'USER_LOGIN', 'USER', user.id.toString());

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        cnic: user.cnic,
        avatarUrl: user.avatarUrl,
        isVerified: user.isVerified,
        preferredLang: user.preferredLang,
      },
    });
  } catch (error: any) {
    console.error('Login failed:', error);
    res.status(500).json({ error: error.message || 'Login failed' });
  }
});

router.get('/auth/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    let profile = null;

    if (user.role === 'freelancer') {
      const [fProfile] = await db.select().from(freelancerProfiles).where(eq(freelancerProfiles.userId, userId));
      profile = fProfile;
    } else if (user.role === 'client') {
      const [cProfile] = await db.select().from(clientProfiles).where(eq(clientProfiles.userId, userId));
      profile = cProfile;
    }

    const unreadNotifications = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        cnic: user.cnic,
        avatarUrl: user.avatarUrl,
        isVerified: user.isVerified,
        preferredLang: user.preferredLang,
      },
      profile,
      wallet: wallet || { availableBalancePkr: 0, escrowBalancePkr: 0, totalWithdrawnPkr: 0 },
      unreadNotificationsCount: Number(unreadNotifications[0]?.count || 0),
    });
  } catch (error: any) {
    console.error('Get /auth/me failed:', error);
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
});

// ==========================================
// 2. CATEGORIES & SKILLS
// ==========================================

router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const allCategories = await db.select().from(categories);
    res.json(allCategories);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/skills', async (req: Request, res: Response) => {
  try {
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const query = categoryId
      ? db.select().from(skills).where(eq(skills.categoryId, categoryId))
      : db.select().from(skills);
    const allSkills = await query;
    res.json(allSkills);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. JOBS MANAGEMENT & SEARCH
// ==========================================

router.get('/jobs', async (req: Request, res: Response) => {
  try {
    const { category, search, minBudget, maxBudget, experienceLevel, status } = req.query;

    let conditions: any[] = [];

    if (status) {
      conditions.push(eq(jobs.status, String(status)));
    } else {
      conditions.push(or(eq(jobs.status, 'open'), eq(jobs.status, 'in_progress')));
    }

    if (category) {
      conditions.push(eq(jobs.categoryId, Number(category)));
    }

    if (experienceLevel) {
      conditions.push(eq(jobs.experienceLevel, String(experienceLevel)));
    }

    if (minBudget) {
      conditions.push(sql`${jobs.budgetMinPkr} >= ${Number(minBudget)}`);
    }

    if (maxBudget) {
      conditions.push(sql`${jobs.budgetMaxPkr} <= ${Number(maxBudget)}`);
    }

    if (search) {
      const term = `%${String(search).trim()}%`;
      conditions.push(or(ilike(jobs.title, term), ilike(jobs.description, term)));
    }

    const jobList = await db
      .select({
        id: jobs.id,
        clientId: jobs.clientId,
        categoryId: jobs.categoryId,
        title: jobs.title,
        description: jobs.description,
        budgetMinPkr: jobs.budgetMinPkr,
        budgetMaxPkr: jobs.budgetMaxPkr,
        budgetType: jobs.budgetType,
        projectDuration: jobs.projectDuration,
        experienceLevel: jobs.experienceLevel,
        deadline: jobs.deadline,
        status: jobs.status,
        createdAt: jobs.createdAt,
        clientName: users.fullName,
        clientAvatar: users.avatarUrl,
        categoryName: categories.name,
        categoryNameUr: categories.nameUr,
      })
      .from(jobs)
      .innerJoin(users, eq(jobs.clientId, users.id))
      .innerJoin(categories, eq(jobs.categoryId, categories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(jobs.createdAt));

    res.json(jobList);
  } catch (error: any) {
    console.error('Get jobs failed:', error);
    res.status(500).json({ error: 'Failed to search jobs' });
  }
});

router.get('/jobs/:id', async (req: Request, res: Response) => {
  try {
    const jobId = Number(req.params.id);
    const [job] = await db
      .select({
        id: jobs.id,
        clientId: jobs.clientId,
        categoryId: jobs.categoryId,
        title: jobs.title,
        description: jobs.description,
        budgetMinPkr: jobs.budgetMinPkr,
        budgetMaxPkr: jobs.budgetMaxPkr,
        budgetType: jobs.budgetType,
        projectDuration: jobs.projectDuration,
        experienceLevel: jobs.experienceLevel,
        deadline: jobs.deadline,
        status: jobs.status,
        createdAt: jobs.createdAt,
        clientName: users.fullName,
        clientEmail: users.email,
        clientPhone: users.phone,
        clientAvatar: users.avatarUrl,
        clientVerified: users.isVerified,
        categoryName: categories.name,
        categoryNameUr: categories.nameUr,
      })
      .from(jobs)
      .innerJoin(users, eq(jobs.clientId, users.id))
      .innerJoin(categories, eq(jobs.categoryId, categories.id))
      .where(eq(jobs.id, jobId));

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Proposals count
    const [proposalCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(proposals)
      .where(eq(proposals.jobId, jobId));

    // Client profile
    const [cProfile] = await db.select().from(clientProfiles).where(eq(clientProfiles.userId, job.clientId));

    res.json({
      ...job,
      proposalsCount: Number(proposalCount?.count || 0),
      clientProfile: cProfile,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/jobs', authenticateToken, requireRole('client', 'admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, categoryId, budgetMinPkr, budgetMaxPkr, budgetType, projectDuration, experienceLevel, deadline } = req.body;

    if (!title || !description || !categoryId || !budgetMinPkr || !budgetMaxPkr) {
      return res.status(400).json({ error: 'Please provide all required job fields.' });
    }

    const [newJob] = await db.insert(jobs).values({
      clientId: req.user!.id,
      categoryId: Number(categoryId),
      title: title.trim(),
      description: description.trim(),
      budgetMinPkr: Number(budgetMinPkr),
      budgetMaxPkr: Number(budgetMaxPkr),
      budgetType: budgetType || 'fixed',
      projectDuration: projectDuration || '1 to 2 months',
      experienceLevel: experienceLevel || 'intermediate',
      deadline: deadline || null,
      status: 'open',
    }).returning();

    await logAudit(req.user!.id, 'JOB_POSTED', 'JOB', newJob.id.toString(), `Title: ${newJob.title}`);
    res.status(201).json(newJob);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 4. FREELANCER PROFILES & SEARCH
// ==========================================

router.get('/freelancers', async (req: Request, res: Response) => {
  try {
    const { city, experienceLevel, minRating, search } = req.query;

    let conditions: any[] = [eq(users.role, 'freelancer'), eq(users.status, 'active')];

    if (city) {
      conditions.push(ilike(freelancerProfiles.city, `%${String(city)}%`));
    }
    if (experienceLevel) {
      conditions.push(eq(freelancerProfiles.experienceLevel, String(experienceLevel)));
    }
    if (search) {
      const term = `%${String(search).trim()}%`;
      conditions.push(or(ilike(users.fullName, term), ilike(freelancerProfiles.headline, term), ilike(freelancerProfiles.bio, term)));
    }

    const result = await db
      .select({
        id: freelancerProfiles.id,
        userId: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        avatarUrl: users.avatarUrl,
        isVerified: users.isVerified,
        headline: freelancerProfiles.headline,
        bio: freelancerProfiles.bio,
        hourlyRatePkr: freelancerProfiles.hourlyRatePkr,
        experienceLevel: freelancerProfiles.experienceLevel,
        city: freelancerProfiles.city,
        ratingAvg: freelancerProfiles.ratingAvg,
        reviewsCount: freelancerProfiles.reviewsCount,
        totalEarnedPkr: freelancerProfiles.totalEarnedPkr,
        completedJobsCount: freelancerProfiles.completedJobsCount,
        isTopRated: freelancerProfiles.isTopRated,
        education: freelancerProfiles.education,
      })
      .from(freelancerProfiles)
      .innerJoin(users, eq(freelancerProfiles.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(freelancerProfiles.isTopRated), desc(freelancerProfiles.reviewsCount));

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/freelancers/:id', async (req: Request, res: Response) => {
  try {
    const profileId = Number(req.params.id);
    const [profile] = await db
      .select({
        id: freelancerProfiles.id,
        userId: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        avatarUrl: users.avatarUrl,
        isVerified: users.isVerified,
        headline: freelancerProfiles.headline,
        bio: freelancerProfiles.bio,
        hourlyRatePkr: freelancerProfiles.hourlyRatePkr,
        experienceLevel: freelancerProfiles.experienceLevel,
        city: freelancerProfiles.city,
        ratingAvg: freelancerProfiles.ratingAvg,
        reviewsCount: freelancerProfiles.reviewsCount,
        totalEarnedPkr: freelancerProfiles.totalEarnedPkr,
        completedJobsCount: freelancerProfiles.completedJobsCount,
        isTopRated: freelancerProfiles.isTopRated,
        education: freelancerProfiles.education,
        createdAt: freelancerProfiles.createdAt,
      })
      .from(freelancerProfiles)
      .innerJoin(users, eq(freelancerProfiles.userId, users.id))
      .where(or(eq(freelancerProfiles.id, profileId), eq(users.id, profileId)));

    if (!profile) {
      return res.status(404).json({ error: 'Freelancer profile not found' });
    }

    // Fetch portfolio projects
    const portfolio = await db
      .select()
      .from(portfolioProjects)
      .where(eq(portfolioProjects.freelancerId, profile.id));

    // Fetch reviews
    const userReviews = await db
      .select({
        id: reviews.id,
        ratingOverall: reviews.ratingOverall,
        ratingCommunication: reviews.ratingCommunication,
        ratingQuality: reviews.ratingQuality,
        ratingDeadlines: reviews.ratingDeadlines,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        reviewerName: users.fullName,
        reviewerAvatar: users.avatarUrl,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.reviewerId, users.id))
      .where(eq(reviews.revieweeId, profile.userId))
      .orderBy(desc(reviews.createdAt));

    res.json({
      ...profile,
      portfolio,
      reviews: userReviews,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/freelancers/profile', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { headline, bio, hourlyRatePkr, city, experienceLevel, education, fullName, phone } = req.body;

    if (fullName || phone) {
      await db.update(users).set({
        fullName: fullName || undefined,
        phone: phone || undefined,
      }).where(eq(users.id, userId));
    }

    const [updated] = await db.update(freelancerProfiles).set({
      headline: headline || undefined,
      bio: bio || undefined,
      hourlyRatePkr: hourlyRatePkr ? Number(hourlyRatePkr) : undefined,
      city: city || undefined,
      experienceLevel: experienceLevel || undefined,
      education: education || undefined,
    }).where(eq(freelancerProfiles.userId, userId)).returning();

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/freelancers/portfolio', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [profile] = await db.select().from(freelancerProfiles).where(eq(freelancerProfiles.userId, userId));
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const { title, description, projectUrl, imageUrl, completionDate } = req.body;
    const [project] = await db.insert(portfolioProjects).values({
      freelancerId: profile.id,
      title: title.trim(),
      description: description.trim(),
      projectUrl: projectUrl || null,
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400',
      completionDate: completionDate || '2026',
    }).returning();

    res.status(201).json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 5. PROPOSALS & BIDDING SYSTEM
// ==========================================

router.post('/proposals', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const freelancerId = req.user!.id;
    const { jobId, bidAmountPkr, estimatedDays, coverLetter } = req.body;

    if (!jobId || !bidAmountPkr || !estimatedDays || !coverLetter) {
      return res.status(400).json({ error: 'All proposal fields are required.' });
    }

    // Check duplicate
    const existing = await db
      .select()
      .from(proposals)
      .where(and(eq(proposals.jobId, Number(jobId)), eq(proposals.freelancerId, freelancerId)));

    if (existing.length > 0) {
      return res.status(409).json({ error: 'You have already submitted a proposal for this job.' });
    }

    const [job] = await db.select().from(jobs).where(eq(jobs.id, Number(jobId)));
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const [newProposal] = await db.insert(proposals).values({
      jobId: Number(jobId),
      freelancerId,
      bidAmountPkr: Number(bidAmountPkr),
      estimatedDays: Number(estimatedDays),
      coverLetter: coverLetter.trim(),
      status: 'submitted',
    }).returning();

    // Notify client
    await createNotification(
      job.clientId,
      `New Proposal for "${job.title.slice(0, 30)}..."`,
      `نئی تجویز: "${job.title.slice(0, 30)}..."`,
      `${req.user!.fullName} submitted a proposal of PKR ${Number(bidAmountPkr).toLocaleString()}.`,
      `${req.user!.fullName} نے PKR ${Number(bidAmountPkr).toLocaleString()} کی تجویز پیش کی۔`,
      'proposal',
      `/client/jobs/${job.id}/proposals`
    );

    res.status(201).json(newProposal);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/proposals/job/:jobId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const jobId = Number(req.params.jobId);
    const proposalList = await db
      .select({
        id: proposals.id,
        jobId: proposals.jobId,
        freelancerId: proposals.freelancerId,
        bidAmountPkr: proposals.bidAmountPkr,
        estimatedDays: proposals.estimatedDays,
        coverLetter: proposals.coverLetter,
        status: proposals.status,
        createdAt: proposals.createdAt,
        freelancerName: users.fullName,
        freelancerEmail: users.email,
        freelancerAvatar: users.avatarUrl,
        freelancerVerified: users.isVerified,
        headline: freelancerProfiles.headline,
        city: freelancerProfiles.city,
        ratingAvg: freelancerProfiles.ratingAvg,
        reviewsCount: freelancerProfiles.reviewsCount,
        completedJobsCount: freelancerProfiles.completedJobsCount,
      })
      .from(proposals)
      .innerJoin(users, eq(proposals.freelancerId, users.id))
      .leftJoin(freelancerProfiles, eq(users.id, freelancerProfiles.userId))
      .where(eq(proposals.jobId, jobId))
      .orderBy(desc(proposals.createdAt));

    res.json(proposalList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/proposals/my', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const freelancerId = req.user!.id;
    const myList = await db
      .select({
        id: proposals.id,
        jobId: proposals.jobId,
        bidAmountPkr: proposals.bidAmountPkr,
        estimatedDays: proposals.estimatedDays,
        coverLetter: proposals.coverLetter,
        status: proposals.status,
        createdAt: proposals.createdAt,
        jobTitle: jobs.title,
        jobBudgetMin: jobs.budgetMinPkr,
        jobBudgetMax: jobs.budgetMaxPkr,
        jobStatus: jobs.status,
        clientName: users.fullName,
      })
      .from(proposals)
      .innerJoin(jobs, eq(proposals.jobId, jobs.id))
      .innerJoin(users, eq(jobs.clientId, users.id))
      .where(eq(proposals.freelancerId, freelancerId))
      .orderBy(desc(proposals.createdAt));

    res.json(myList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 6. CONTRACTS & HIRING WORKFLOW
// ==========================================

router.post('/contracts/hire', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const clientId = req.user!.id;
    const { proposalId, milestonesList } = req.body;

    const [proposal] = await db.select().from(proposals).where(eq(proposals.id, Number(proposalId)));
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    const [job] = await db.select().from(jobs).where(eq(jobs.id, proposal.jobId));
    if (!job || job.clientId !== clientId) {
      return res.status(403).json({ error: 'Unauthorized: You are not the owner of this job.' });
    }

    // Accept proposal & create contract
    await db.update(proposals).set({ status: 'accepted' }).where(eq(proposals.id, proposal.id));
    await db.update(jobs).set({ status: 'in_progress' }).where(eq(jobs.id, job.id));

    const totalAmount = Number(proposal.bidAmountPkr);
    const [contract] = await db.insert(contracts).values({
      jobId: job.id,
      proposalId: proposal.id,
      clientId,
      freelancerId: proposal.freelancerId,
      totalAmountPkr: totalAmount,
      platformFeePct: 5,
      status: 'active',
    }).returning();

    // Create milestones
    const parsedMilestones = Array.isArray(milestonesList) && milestonesList.length > 0
      ? milestonesList
      : [
          {
            title: 'Initial Deliverable & Architecture',
            description: 'Phase 1 core milestones',
            amountPkr: Math.round(totalAmount * 0.5),
            deadline: '2026-11-25',
          },
          {
            title: 'Final Implementation & Testing',
            description: 'Phase 2 final delivery and client acceptance',
            amountPkr: totalAmount - Math.round(totalAmount * 0.5),
            deadline: '2026-12-10',
          },
        ];

    for (const m of parsedMilestones) {
      await db.insert(milestones).values({
        contractId: contract.id,
        title: m.title,
        description: m.description || '',
        amountPkr: Number(m.amountPkr),
        deadline: m.deadline || null,
        status: 'pending',
        escrowStatus: 'unfunded',
      });
    }

    // Create messaging conversation
    await db.insert(conversations).values({
      contractId: contract.id,
      clientId,
      freelancerId: proposal.freelancerId,
    });

    await logAudit(clientId, 'CONTRACT_CREATED', 'CONTRACT', contract.id.toString(), `Total: PKR ${totalAmount}`);
    await createNotification(
      proposal.freelancerId,
      `Hired for "${job.title.slice(0, 30)}..."!`,
      `مبارک ہو! آپ کو پروجیکٹ کے لیے منتخب کر لیا گیا ہے!`,
      `Client has accepted your proposal. Project contract created with PKR ${totalAmount.toLocaleString()}.`,
      `کلائنٹ نے آپ کی تجویز قبول کر لی ہے۔ معاہدہ شروع ہو گیا ہے۔`,
      'milestone',
      `/freelancer/contracts/${contract.id}`
    );

    res.status(201).json(contract);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/contracts', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const condition = userRole === 'admin'
      ? undefined
      : userRole === 'client'
      ? eq(contracts.clientId, userId)
      : eq(contracts.freelancerId, userId);

    const contractList = await db
      .select({
        id: contracts.id,
        jobId: contracts.jobId,
        totalAmountPkr: contracts.totalAmountPkr,
        platformFeePct: contracts.platformFeePct,
        status: contracts.status,
        startDate: contracts.startDate,
        endDate: contracts.endDate,
        jobTitle: jobs.title,
        clientName: users.fullName,
        freelancerName: sql<string>`f_user.full_name`,
      })
      .from(contracts)
      .innerJoin(jobs, eq(contracts.jobId, jobs.id))
      .innerJoin(users, eq(contracts.clientId, users.id))
      .innerJoin(sql`users as f_user`, sql`contracts.freelancer_id = f_user.id`)
      .where(condition)
      .orderBy(desc(contracts.startDate));

    res.json(contractList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/contracts/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const contractId = Number(req.params.id);
    const [contract] = await db
      .select({
        id: contracts.id,
        jobId: contracts.jobId,
        proposalId: contracts.proposalId,
        clientId: contracts.clientId,
        freelancerId: contracts.freelancerId,
        totalAmountPkr: contracts.totalAmountPkr,
        platformFeePct: contracts.platformFeePct,
        status: contracts.status,
        startDate: contracts.startDate,
        endDate: contracts.endDate,
        jobTitle: jobs.title,
        jobDescription: jobs.description,
        clientName: users.fullName,
        clientEmail: users.email,
        freelancerName: sql<string>`f_user.full_name`,
        freelancerEmail: sql<string>`f_user.email`,
      })
      .from(contracts)
      .innerJoin(jobs, eq(contracts.jobId, jobs.id))
      .innerJoin(users, eq(contracts.clientId, users.id))
      .innerJoin(sql`users as f_user`, sql`contracts.freelancer_id = f_user.id`)
      .where(eq(contracts.id, contractId));

    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    const milestoneList = await db
      .select()
      .from(milestones)
      .where(eq(milestones.contractId, contractId))
      .orderBy(milestones.id);

    res.json({
      ...contract,
      milestones: milestoneList,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 7. MILESTONE SUBMISSION, REVISION & ESCROW RELEASE
// ==========================================

router.put('/milestones/:id/submit', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const milestoneId = Number(req.params.id);
    const { submissionNotes, submissionFileUrl } = req.body;

    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, milestoneId));
    if (!milestone) {
      return res.status(404).json({ error: 'Milestone not found' });
    }

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, milestone.contractId));
    if (contract.freelancerId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [updated] = await db
      .update(milestones)
      .set({
        status: 'submitted',
        submissionNotes: submissionNotes || 'Work deliverable submitted.',
        submissionFileUrl: submissionFileUrl || null,
      })
      .where(eq(milestones.id, milestoneId))
      .returning();

    await logAudit(req.user!.id, 'MILESTONE_SUBMITTED', 'MILESTONE', milestoneId.toString());
    await createNotification(
      contract.clientId,
      `Deliverable Submitted: ${milestone.title}`,
      `کام مکمل جمع کروایا گیا: ${milestone.title}`,
      `Freelancer has submitted work for review. Please review and release escrow.`,
      `فری لانسر نے کام جمع کروا دیا ہے۔ جائزہ لیں اور ادائیگی ریلیز کریں۔`,
      'milestone'
    );

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/milestones/:id/request-revision', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const milestoneId = Number(req.params.id);
    const { revisionNotes } = req.body;

    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, milestoneId));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, milestone.contractId));
    if (contract.clientId !== req.user!.id) return res.status(403).json({ error: 'Unauthorized' });

    const [updated] = await db
      .update(milestones)
      .set({
        status: 'revision_requested',
        revisionCount: (milestone.revisionCount || 0) + 1,
        submissionNotes: `Revision requested: ${revisionNotes || 'Please adjust deliverables.'}`,
      })
      .where(eq(milestones.id, milestoneId))
      .returning();

    await createNotification(
      contract.freelancerId,
      `Revision Requested: ${milestone.title}`,
      `تبدیلی کی درخواست: ${milestone.title}`,
      `Client requested revisions on deliverable. Notes: ${revisionNotes || 'Please review.'}`,
      `کلائنٹ نے کام میں مزید بہتری کی درخواست کی ہے۔`,
      'milestone'
    );

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/milestones/:id/approve-release', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const milestoneId = Number(req.params.id);
    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, milestoneId));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, milestone.contractId));
    if (contract.clientId !== req.user!.id) return res.status(403).json({ error: 'Unauthorized' });

    if (milestone.escrowStatus !== 'held') {
      return res.status(400).json({ error: 'Milestone is not currently funded in escrow.' });
    }

    const amount = Number(milestone.amountPkr);
    const feePct = contract.platformFeePct || 5;
    const feeAmount = Math.round((amount * feePct) / 100);
    const netFreelancerAmount = amount - feeAmount;

    // 1. Update Escrow Transaction
    await db
      .update(escrowTransactions)
      .set({
        status: 'released',
        releasedAt: new Date(),
      })
      .where(eq(escrowTransactions.milestoneId, milestoneId));

    // 2. Update Milestone status
    const [updatedMilestone] = await db
      .update(milestones)
      .set({
        status: 'approved',
        escrowStatus: 'released',
      })
      .where(eq(milestones.id, milestoneId))
      .returning();

    // 3. Update Freelancer Wallet (Credit available balance)
    await db
      .update(wallets)
      .set({
        availableBalancePkr: sql`${wallets.availableBalancePkr} + ${netFreelancerAmount}`,
        escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${amount})`,
        updatedAt: new Date(),
      })
      .where(eq(wallets.userId, contract.freelancerId));

    // 4. Update Client Wallet (Deduct escrow balance)
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${amount})`,
        updatedAt: new Date(),
      })
      .where(eq(wallets.userId, contract.clientId));

    // 5. Update Freelancer Profile stats
    await db
      .update(freelancerProfiles)
      .set({
        totalEarnedPkr: sql`${freelancerProfiles.totalEarnedPkr} + ${netFreelancerAmount}`,
        completedJobsCount: sql`${freelancerProfiles.completedJobsCount} + 1`,
      })
      .where(eq(freelancerProfiles.userId, contract.freelancerId));

    // 6. Platform fee credited to Admin wallet
    const [adminUser] = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);
    if (adminUser) {
      await db
        .update(wallets)
        .set({ availableBalancePkr: sql`${wallets.availableBalancePkr} + ${feeAmount}` })
        .where(eq(wallets.userId, adminUser.id));
    }

    await logAudit(
      req.user!.id,
      'ESCROW_RELEASED',
      'MILESTONE',
      milestoneId.toString(),
      `Released PKR ${netFreelancerAmount} to Freelancer (Fee: PKR ${feeAmount})`
    );

    await createNotification(
      contract.freelancerId,
      `Payment Released! PKR ${netFreelancerAmount.toLocaleString()}`,
      `ادائیگی جاری کر دی گئی! PKR ${netFreelancerAmount.toLocaleString()}`,
      `Milestone "${milestone.title}" approved! Funds are now available in your wallet for withdrawal.`,
      `مبارک ہو! کلائنٹ نے کام منظور کر لیا اور رقم آپ کے والیٹ میں منتقل ہو چکی ہے۔`,
      'payment',
      '/freelancer/earnings'
    );

    res.json({
      success: true,
      milestone: updatedMilestone,
      amountReleased: netFreelancerAmount,
      platformFee: feeAmount,
    });
  } catch (error: any) {
    console.error('Escrow release failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 8. JAZZCASH & EASYPAISA SANDBOX PAYMENT WORKFLOWS
// ==========================================

// JazzCash Sandbox Initiate
router.post('/payments/jazzcash/initiate', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { milestoneId, payerPhone, paymentType } = req.body;
    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const billRef = `PKF-JC-${Date.now().toString().slice(-6)}`;
    const checkoutData = JazzCashService.initiateSandboxPayment({
      amountPkr: Number(milestone.amountPkr),
      billReference: billRef,
      description: `Funding Escrow for Milestone #${milestone.id}: ${milestone.title.slice(0, 30)}`,
      payerPhone: payerPhone || req.user?.phone || '03001234567',
      paymentType: paymentType || 'MWALLET',
    });

    res.json(checkoutData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// JazzCash Sandbox Confirm & Escrow Hold
router.post('/payments/jazzcash/confirm', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { milestoneId, transactionReference, payerPhone, amountPkr } = req.body;

    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, milestone.contractId));
    if (!contract) return res.status(404).json({ error: 'Contract not found' });

    const txRef = transactionReference || `JC-SANDBOX-${Date.now()}`;
    const amount = Number(amountPkr || milestone.amountPkr);

    // Record Payment
    await db.insert(payments).values({
      userId: req.user!.id,
      milestoneId: milestone.id,
      paymentMethod: 'jazzcash',
      gatewayTxId: txRef,
      amountPkr: amount,
      status: 'completed',
      payerPhone: payerPhone || '03001234567',
      rawResponse: JSON.stringify({ pp_ResponseCode: '000', pp_ResponseMessage: 'Sandbox Authorized' }),
    });

    // Create Escrow Transaction Record
    const escrowRef = `PKF-JC-${Date.now().toString().slice(-8)}`;
    await db.insert(escrowTransactions).values({
      milestoneId: milestone.id,
      contractId: contract.id,
      payerId: req.user!.id,
      payeeId: contract.freelancerId,
      amountPkr: amount,
      feePkr: Math.round(amount * 0.05),
      status: 'held',
      referenceCode: escrowRef,
    });

    // Update milestone state
    const [updatedMilestone] = await db
      .update(milestones)
      .set({
        status: 'funded',
        escrowStatus: 'held',
      })
      .where(eq(milestones.id, milestone.id))
      .returning();

    // Update Client and Freelancer Escrow balances
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`${wallets.escrowBalancePkr} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(wallets.userId, contract.freelancerId));

    await logAudit(req.user!.id, 'PAYMENT_JAZZCASH_COMPLETED', 'PAYMENT', txRef, `Held PKR ${amount} in Escrow (Ref: ${escrowRef})`);

    await createNotification(
      contract.freelancerId,
      `Milestone Funded via JazzCash! PKR ${amount.toLocaleString()}`,
      `جیز کیش کے ذریعے پروجیکٹ فنڈ کر دیا گیا!`,
      `Client has funded Milestone "${milestone.title}". Funds are held securely in escrow. You can safely start work.`,
      `کلائنٹ نے رقم ایسکرو میں محفوظ کر دی ہے۔ آپ کام شروع کر سکتے ہیں۔`,
      'milestone'
    );

    res.json({
      success: true,
      message: 'JazzCash Sandbox: Payment verified and held in escrow.',
      transactionReference: txRef,
      escrowReference: escrowRef,
      milestone: updatedMilestone,
    });
  } catch (error: any) {
    console.error('JazzCash confirm failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Easypaisa Sandbox Initiate
router.post('/payments/easypaisa/initiate', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { milestoneId, payerPhone } = req.body;
    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const orderId = `EP-ORD-${Date.now().toString().slice(-6)}`;
    const checkoutData = EasypaisaService.initiateSandboxPayment({
      amountPkr: Number(milestone.amountPkr),
      orderId,
      payerPhone: payerPhone || req.user?.phone || '03451234567',
    });

    res.json(checkoutData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Easypaisa Sandbox Confirm & Escrow Hold
router.post('/payments/easypaisa/confirm', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { milestoneId, transactionReference, payerPhone, amountPkr } = req.body;

    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, milestone.contractId));
    if (!contract) return res.status(404).json({ error: 'Contract not found' });

    const txRef = transactionReference || `EP-SANDBOX-${Date.now()}`;
    const amount = Number(amountPkr || milestone.amountPkr);

    // Record Payment
    await db.insert(payments).values({
      userId: req.user!.id,
      milestoneId: milestone.id,
      paymentMethod: 'easypaisa',
      gatewayTxId: txRef,
      amountPkr: amount,
      status: 'completed',
      payerPhone: payerPhone || '03451234567',
      rawResponse: JSON.stringify({ responseCode: '0000', responseDesc: 'APPROVED' }),
    });

    // Create Escrow Transaction Record
    const escrowRef = `PKF-EP-${Date.now().toString().slice(-8)}`;
    await db.insert(escrowTransactions).values({
      milestoneId: milestone.id,
      contractId: contract.id,
      payerId: req.user!.id,
      payeeId: contract.freelancerId,
      amountPkr: amount,
      feePkr: Math.round(amount * 0.05),
      status: 'held',
      referenceCode: escrowRef,
    });

    // Update milestone
    const [updatedMilestone] = await db
      .update(milestones)
      .set({
        status: 'funded',
        escrowStatus: 'held',
      })
      .where(eq(milestones.id, milestone.id))
      .returning();

    // Update Freelancer Escrow balance
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`${wallets.escrowBalancePkr} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(wallets.userId, contract.freelancerId));

    await logAudit(req.user!.id, 'PAYMENT_EASYPAISA_COMPLETED', 'PAYMENT', txRef, `Held PKR ${amount} in Escrow (Ref: ${escrowRef})`);

    await createNotification(
      contract.freelancerId,
      `Milestone Funded via Easypaisa! PKR ${amount.toLocaleString()}`,
      `ایزی پیسہ کے ذریعے پروجیکٹ فنڈ کر دیا گیا!`,
      `Client has funded Milestone "${milestone.title}". Funds are held securely in escrow. You can safely proceed with work.`,
      `کلائنٹ نے رقم ایسکرو میں محفوظ کر دی ہے۔ آپ کام شروع کر سکتے ہیں۔`,
      'milestone'
    );

    res.json({
      success: true,
      message: 'Easypaisa Sandbox: Payment approved and held in escrow.',
      transactionReference: txRef,
      escrowReference: escrowRef,
      milestone: updatedMilestone,
    });
  } catch (error: any) {
    console.error('Easypaisa confirm failed:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/payments/history', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const list = userRole === 'admin'
      ? await db.select().from(payments).orderBy(desc(payments.createdAt))
      : await db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt));

    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 9. ESCROW LEDGER & WALLET & WITHDRAWALS
// ==========================================

router.get('/escrow/summary', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [heldResult] = await db
      .select({ totalHeld: sql<number>`COALESCE(sum(amount_pkr), 0)` })
      .from(escrowTransactions)
      .where(eq(escrowTransactions.status, 'held'));

    const [releasedResult] = await db
      .select({ totalReleased: sql<number>`COALESCE(sum(amount_pkr), 0)` })
      .from(escrowTransactions)
      .where(eq(escrowTransactions.status, 'released'));

    const [feeResult] = await db
      .select({ totalFees: sql<number>`COALESCE(sum(fee_pkr), 0)` })
      .from(escrowTransactions)
      .where(eq(escrowTransactions.status, 'released'));

    res.json({
      totalEscrowHeldPkr: Number(heldResult?.totalHeld || 0),
      totalEscrowReleasedPkr: Number(releasedResult?.totalReleased || 0),
      platformFeeRevenuePkr: Number(feeResult?.totalFees || 0),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/escrow/ledger', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const condition = userRole === 'admin'
      ? undefined
      : or(eq(escrowTransactions.payerId, userId), eq(escrowTransactions.payeeId, userId));

    const ledger = await db
      .select({
        id: escrowTransactions.id,
        milestoneId: escrowTransactions.milestoneId,
        contractId: escrowTransactions.contractId,
        amountPkr: escrowTransactions.amountPkr,
        feePkr: escrowTransactions.feePkr,
        status: escrowTransactions.status,
        referenceCode: escrowTransactions.referenceCode,
        createdAt: escrowTransactions.createdAt,
        releasedAt: escrowTransactions.releasedAt,
        payerName: users.fullName,
        payeeName: sql<string>`payee.full_name`,
      })
      .from(escrowTransactions)
      .innerJoin(users, eq(escrowTransactions.payerId, users.id))
      .innerJoin(sql`users as payee`, sql`escrow_transactions.payee_id = payee.id`)
      .where(condition)
      .orderBy(desc(escrowTransactions.createdAt));

    res.json(ledger);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/wallet', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    res.json(wallet || { availableBalancePkr: 0, escrowBalancePkr: 0, totalWithdrawnPkr: 0 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/wallet/withdraw', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { method, accountTitle, accountNumber, amountPkr } = req.body;

    const withdrawAmount = Number(amountPkr);
    if (!withdrawAmount || withdrawAmount < 1000) {
      return res.status(400).json({ error: 'Minimum withdrawal amount is PKR 1,000.' });
    }

    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    if (!wallet || (wallet.availableBalancePkr || 0) < withdrawAmount) {
      return res.status(400).json({ error: 'Insufficient available balance.' });
    }

    // Deduct available balance and create withdrawal record
    await db
      .update(wallets)
      .set({
        availableBalancePkr: sql`${wallets.availableBalancePkr} - ${withdrawAmount}`,
        totalWithdrawnPkr: sql`${wallets.totalWithdrawnPkr} + ${withdrawAmount}`,
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));

    const [newWithdrawal] = await db.insert(withdrawals).values({
      walletId: wallet.id,
      userId,
      method: method || 'jazzcash',
      accountTitle: accountTitle.trim(),
      accountNumber: accountNumber.trim(),
      amountPkr: withdrawAmount,
      status: 'pending',
    }).returning();

    await logAudit(userId, 'WITHDRAWAL_REQUESTED', 'WITHDRAWAL', newWithdrawal.id.toString(), `PKR ${withdrawAmount} to ${method}`);
    await createNotification(
      userId,
      `Withdrawal Request Submitted: PKR ${withdrawAmount.toLocaleString()}`,
      `رقم نکلوانے کی درخواست موصول ہوئی: PKR ${withdrawAmount.toLocaleString()}`,
      `Your payout request to ${method.toUpperCase()} (${accountNumber}) is pending review.`,
      `آپ کی درخواست کا جائزہ لیا جا رہا ہے۔ جلد آپ کے اکاؤنٹ میں رقم منتقل کر دی جائے گی۔`,
      'payment'
    );

    res.status(201).json(newWithdrawal);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/wallet/withdrawals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const condition = userRole === 'admin' ? undefined : eq(withdrawals.userId, userId);
    const list = await db
      .select({
        id: withdrawals.id,
        walletId: withdrawals.walletId,
        userId: withdrawals.userId,
        method: withdrawals.method,
        accountTitle: withdrawals.accountTitle,
        accountNumber: withdrawals.accountNumber,
        amountPkr: withdrawals.amountPkr,
        status: withdrawals.status,
        requestedAt: withdrawals.requestedAt,
        processedAt: withdrawals.processedAt,
        userName: users.fullName,
      })
      .from(withdrawals)
      .innerJoin(users, eq(withdrawals.userId, users.id))
      .where(condition)
      .orderBy(desc(withdrawals.requestedAt));

    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 10. REAL-TIME MESSAGING
// ==========================================

router.get('/messages/conversations', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const convos = await db
      .select({
        id: conversations.id,
        contractId: conversations.contractId,
        clientId: conversations.clientId,
        freelancerId: conversations.freelancerId,
        lastMessageAt: conversations.lastMessageAt,
        clientName: users.fullName,
        clientAvatar: users.avatarUrl,
        freelancerName: sql<string>`f_user.full_name`,
        freelancerAvatar: sql<string>`f_user.avatar_url`,
        jobTitle: jobs.title,
      })
      .from(conversations)
      .innerJoin(users, eq(conversations.clientId, users.id))
      .innerJoin(sql`users as f_user`, sql`conversations.freelancer_id = f_user.id`)
      .leftJoin(contracts, eq(conversations.contractId, contracts.id))
      .leftJoin(jobs, eq(contracts.jobId, jobs.id))
      .where(or(eq(conversations.clientId, userId), eq(conversations.freelancerId, userId)))
      .orderBy(desc(conversations.lastMessageAt));

    res.json(convos);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/messages/conversations/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convoId = Number(req.params.id);
    const userId = req.user!.id;

    const [convo] = await db.select().from(conversations).where(eq(conversations.id, convoId));
    if (!convo || (convo.clientId !== userId && convo.freelancerId !== userId && req.user!.role !== 'admin')) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const msgList = await db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        content: messages.content,
        attachmentUrl: messages.attachmentUrl,
        readAt: messages.readAt,
        createdAt: messages.createdAt,
        senderName: users.fullName,
        senderAvatar: users.avatarUrl,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, convoId))
      .orderBy(messages.createdAt);

    res.json(msgList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/messages/conversations/:id/send', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convoId = Number(req.params.id);
    const senderId = req.user!.id;
    const { content, attachmentUrl } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const [newMsg] = await db.insert(messages).values({
      conversationId: convoId,
      senderId,
      content: content.trim(),
      attachmentUrl: attachmentUrl || null,
    }).returning();

    await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, convoId));

    res.status(201).json(newMsg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 11. RATINGS & REVIEWS
// ==========================================

router.post('/reviews', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reviewerId = req.user!.id;
    const { contractId, revieweeId, ratingOverall, ratingCommunication, ratingQuality, ratingDeadlines, comment } = req.body;

    // Check duplicate
    const existing = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.contractId, Number(contractId)), eq(reviews.reviewerId, reviewerId)));

    if (existing.length > 0) {
      return res.status(409).json({ error: 'You have already submitted a review for this contract.' });
    }

    const [newReview] = await db.insert(reviews).values({
      contractId: Number(contractId),
      reviewerId,
      revieweeId: Number(revieweeId),
      ratingOverall: Number(ratingOverall),
      ratingCommunication: Number(ratingCommunication || 5),
      ratingQuality: Number(ratingQuality || 5),
      ratingDeadlines: Number(ratingDeadlines || 5),
      comment: comment.trim(),
    }).returning();

    // Recalculate freelancer rating
    const [stats] = await db
      .select({
        avg: sql<string>`ROUND(AVG(rating_overall), 2)`,
        count: sql<number>`count(*)`,
      })
      .from(reviews)
      .where(eq(reviews.revieweeId, Number(revieweeId)));

    if (stats) {
      await db
        .update(freelancerProfiles)
        .set({
          ratingAvg: stats.avg?.toString() || '5.0',
          reviewsCount: Number(stats.count),
          isTopRated: Number(stats.count) >= 5 && Number(stats.avg) >= 4.8,
        })
        .where(eq(freelancerProfiles.userId, Number(revieweeId)));
    }

    res.status(201).json(newReview);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 12. DISPUTE MANAGEMENT & ARBITRATION
// ==========================================

router.post('/disputes', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const initiatorId = req.user!.id;
    const { contractId, milestoneId, respondentId, reason, description, evidenceUrl } = req.body;

    const [newDispute] = await db.insert(disputes).values({
      contractId: Number(contractId),
      milestoneId: milestoneId ? Number(milestoneId) : null,
      initiatorId,
      respondentId: Number(respondentId),
      reason: reason.trim(),
      description: description.trim(),
      status: 'open',
    }).returning();

    if (evidenceUrl) {
      await db.insert(disputeEvidence).values({
        disputeId: newDispute.id,
        uploaderId: initiatorId,
        fileUrl: evidenceUrl,
        note: 'Initial dispute proof attachment',
      });
    }

    await logAudit(initiatorId, 'DISPUTE_RAISED', 'DISPUTE', newDispute.id.toString(), `Reason: ${reason}`);

    // Notify respondent and admins
    await createNotification(
      Number(respondentId),
      `Dispute Opened: Contract #${contractId}`,
      `تنازعہ درج کر دیا گیا: معاہدہ #${contractId}`,
      `A dispute has been raised regarding milestone deliverables. Platform administrators will mediate.`,
      `معاہدے کے حوالے سے تنازعہ درج ہوا ہے۔ منتظمین اس کا جائزہ لیں گے۔`,
      'dispute'
    );

    res.status(201).json(newDispute);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/disputes', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const condition = userRole === 'admin'
      ? undefined
      : or(eq(disputes.initiatorId, userId), eq(disputes.respondentId, userId));

    const list = await db
      .select({
        id: disputes.id,
        contractId: disputes.contractId,
        milestoneId: disputes.milestoneId,
        initiatorId: disputes.initiatorId,
        respondentId: disputes.respondentId,
        reason: disputes.reason,
        description: disputes.description,
        status: disputes.status,
        resolution: disputes.resolution,
        createdAt: disputes.createdAt,
        initiatorName: users.fullName,
        respondentName: sql<string>`resp.full_name`,
      })
      .from(disputes)
      .innerJoin(users, eq(disputes.initiatorId, users.id))
      .innerJoin(sql`users as resp`, sql`disputes.respondent_id = resp.id`)
      .where(condition)
      .orderBy(desc(disputes.createdAt));

    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/disputes/:id/resolve', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const disputeId = Number(req.params.id);
    const { resolutionDecision, notes, refundAction } = req.body; // 'refund_client' | 'release_freelancer' | 'split'

    const [dispute] = await db.select().from(disputes).where(eq(disputes.id, disputeId));
    if (!dispute) return res.status(404).json({ error: 'Dispute not found' });

    const [updated] = await db
      .update(disputes)
      .set({
        status: 'resolved',
        resolution: `${resolutionDecision}: ${notes || 'Arbitrated by administration.'}`,
        resolvedBy: req.user!.id,
      })
      .where(eq(disputes.id, disputeId))
      .returning();

    await logAudit(req.user!.id, 'DISPUTE_RESOLVED', 'DISPUTE', disputeId.toString(), `Action: ${refundAction}`);

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 13. ADMIN DASHBOARD & ANALYTICS
// ==========================================

router.get('/admin/stats', authenticateToken, requireRole('admin'), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [freelancerCount] = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'freelancer'));
    const [clientCount] = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'client'));
    const [jobCount] = await db.select({ count: sql<number>`count(*)` }).from(jobs);
    const [contractCount] = await db.select({ count: sql<number>`count(*)` }).from(contracts).where(eq(contracts.status, 'active'));
    const [completedContractCount] = await db.select({ count: sql<number>`count(*)` }).from(contracts).where(eq(contracts.status, 'completed'));
    const [disputeCount] = await db.select({ count: sql<number>`count(*)` }).from(disputes).where(eq(disputes.status, 'open'));

    const [txSum] = await db.select({ total: sql<number>`COALESCE(sum(amount_pkr), 0)` }).from(payments);
    const [heldSum] = await db.select({ total: sql<number>`COALESCE(sum(amount_pkr), 0)` }).from(escrowTransactions).where(eq(escrowTransactions.status, 'held'));
    const [feeSum] = await db.select({ total: sql<number>`COALESCE(sum(fee_pkr), 0)` }).from(escrowTransactions).where(eq(escrowTransactions.status, 'released'));
    const [pendingWithdrawals] = await db.select({ count: sql<number>`count(*)` }).from(withdrawals).where(eq(withdrawals.status, 'pending'));

    res.json({
      totalUsers: Number(userCount?.count || 0),
      totalFreelancers: Number(freelancerCount?.count || 0),
      totalClients: Number(clientCount?.count || 0),
      totalJobs: Number(jobCount?.count || 0),
      activeContracts: Number(contractCount?.count || 0),
      completedContracts: Number(completedContractCount?.count || 0),
      openDisputes: Number(disputeCount?.count || 0),
      totalTransactionVolumePkr: Number(txSum?.total || 0),
      totalEscrowHeldPkr: Number(heldSum?.total || 0),
      platformFeeRevenuePkr: Number(feeSum?.total || 0),
      pendingWithdrawalsCount: Number(pendingWithdrawals?.count || 0),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/users', authenticateToken, requireRole('admin'), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const userList = await db.select().from(users).orderBy(desc(users.createdAt));
    res.json(userList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/admin/users/:id/status', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = Number(req.params.id);
    const { status } = req.body; // 'active' | 'suspended'

    const [updated] = await db.update(users).set({ status }).where(eq(users.id, targetUserId)).returning();
    await logAudit(req.user!.id, 'USER_STATUS_CHANGE', 'USER', targetUserId.toString(), `Status: ${status}`);

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/admin/verify/:id', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = Number(req.params.id);
    const { isVerified } = req.body;

    const [updated] = await db.update(users).set({ isVerified: Boolean(isVerified) }).where(eq(users.id, targetUserId)).returning();
    await logAudit(req.user!.id, 'USER_VERIFICATION_UPDATE', 'USER', targetUserId.toString(), `Verified: ${isVerified}`);

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/admin/withdrawals/:id', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const withdrawalId = Number(req.params.id);
    const { status } = req.body; // 'approved' | 'processed' | 'rejected'

    const [updated] = await db
      .update(withdrawals)
      .set({
        status,
        processedAt: status === 'processed' || status === 'approved' ? new Date() : undefined,
      })
      .where(eq(withdrawals.id, withdrawalId))
      .returning();

    await logAudit(req.user!.id, 'WITHDRAWAL_STATUS_CHANGE', 'WITHDRAWAL', withdrawalId.toString(), `Status: ${status}`);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/audit-logs', authenticateToken, requireRole('admin'), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
