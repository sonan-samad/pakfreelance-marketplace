import express, { Response } from 'express';
import crypto from 'crypto';
import { eq, and, desc, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  users,
  freelancerProfiles,
  clientProfiles,
  categories,
  jobs,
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
} from '../db/schema.ts';
import {
  authenticateToken,
  AuthenticatedRequest,
  generateToken,
  requireRole,
} from './auth.ts';
import { JazzCashService, EasypaisaService } from './paymentGateways.ts';
import bookmarksRouter from './bookmarks.ts';

const router = express.Router();

// Password hashing & verification helpers (compatible with standard scrypt/sha256 or seeded hashes)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  if (stored.includes(':')) {
    const [salt, key] = stored.split(':');
    const hashBuffer = crypto.scryptSync(password, salt, 64);
    const keyBuffer = Buffer.from(key, 'hex');
    return keyBuffer.length === hashBuffer.length && crypto.timingSafeEqual(keyBuffer, hashBuffer);
  }
  const sha = crypto.createHash('sha256').update(password).digest('hex');
  return stored === sha || stored === password;
}

const isValidPakPhone = (phone?: string) => {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+92|0)?3\d{9}$/.test(cleaned);
};

const isSafeUrl = (url?: string) => {
  if (!url) return true;
  const lower = url.trim().toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  return /^https?:\/\//i.test(lower) || lower.startsWith('/');
};

// In-memory store for pending sandbox payment initiations
const pendingTxns = new Map<
  string,
  { milestoneId: number; clientId: number; gateway: 'jazzcash' | 'easypaisa'; used: boolean }
>();

// Mount bookmarks router
router.use('/bookmarks', bookmarksRouter);

// ==================== 1. AUTHENTICATION ====================
router.post('/auth/register', async (req, res: Response) => {
  try {
    const { email, password, fullName, role = 'freelancer', phone } = req.body;

    if (role === 'admin') {
      return res.status(403).json({ error: 'Cannot self-register as admin.' });
    }
    if (!email || !fullName || !password || String(password).length < 8) {
      return res.status(400).json({ error: 'Valid email, full name, and password (min 8 chars) required.' });
    }
    if (!['client', 'freelancer'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [existing] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (existing) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const [created] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        passwordHash: hashPassword(String(password)),
        fullName: String(fullName).trim(),
        role,
        phone: phone || null,
        status: 'active',
      })
      .returning();

    await db.insert(wallets).values({
      userId: created.id,
      availableBalancePkr: 0,
      escrowBalancePkr: 0,
      totalWithdrawnPkr: 0,
    });

    if (role === 'freelancer') {
      await db.insert(freelancerProfiles).values({ userId: created.id });
    } else {
      await db.insert(clientProfiles).values({ userId: created.id });
    }

    const token = generateToken({
      id: created.id,
      email: created.email,
      role: created.role as 'freelancer' | 'client' | 'admin',
      fullName: created.fullName,
      phone: created.phone || undefined,
    });

    return res.status(201).json({
      token,
      user: {
        id: created.id,
        email: created.email,
        role: created.role,
        fullName: created.fullName,
        phone: created.phone,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/auth/login', async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Account suspended.' });
    }

    // Ensure wallet exists
    const [existingWallet] = await db.select().from(wallets).where(eq(wallets.userId, user.id));
    if (!existingWallet) {
      await db.insert(wallets).values({ userId: user.id });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role as 'freelancer' | 'client' | 'admin',
      fullName: user.fullName,
      phone: user.phone || undefined,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

router.get('/auth/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash: _, ...safeUser } = user;
  return res.json({ user: safeUser });
});

// ==================== 2. CATEGORIES & FREELANCERS ====================
router.get('/categories', async (_req, res: Response) => {
  const list = await db.select().from(categories);
  return res.json(list);
});

router.get('/freelancers', async (_req, res: Response) => {
  const rows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      avatarUrl: users.avatarUrl,
      isVerified: users.isVerified,
      profile: freelancerProfiles,
    })
    .from(users)
    .leftJoin(freelancerProfiles, eq(users.id, freelancerProfiles.userId))
    .where(eq(users.role, 'freelancer'));
  return res.json(rows);
});

// ==================== 3. JOBS & PROPOSALS ====================
router.get('/jobs', async (_req, res: Response) => {
  const list = await db.select().from(jobs).orderBy(desc(jobs.createdAt));
  return res.json(list);
});

router.get('/jobs/:id', async (req, res: Response) => {
  const id = Number(req.params.id);
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const jobProposals = await db.select().from(proposals).where(eq(proposals.jobId, id));
  return res.json({ ...job, proposals: jobProposals });
});

router.post('/jobs', authenticateToken, requireRole('client', 'admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      title,
      description,
      categoryId,
      budgetMinPkr,
      budgetMaxPkr,
      budgetType = 'fixed',
      projectDuration = '1 to 3 months',
      experienceLevel = 'intermediate',
      deadline,
    } = req.body;

    if (!title || !description || !categoryId || !budgetMinPkr || !budgetMaxPkr) {
      return res.status(400).json({ error: 'Missing required job fields.' });
    }

    const [created] = await db
      .insert(jobs)
      .values({
        clientId: req.user!.id,
        categoryId: Number(categoryId),
        title,
        description,
        budgetMinPkr: Number(budgetMinPkr),
        budgetMaxPkr: Number(budgetMaxPkr),
        budgetType,
        projectDuration,
        experienceLevel,
        deadline: deadline || null,
        status: 'open',
      })
      .returning();

    return res.status(201).json(created);
  } catch (err) {
    console.error('Create job error:', err);
    return res.status(500).json({ error: 'Failed to create job.' });
  }
});

router.get('/proposals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const list = await db.select().from(proposals).orderBy(desc(proposals.createdAt));
  return res.json(list);
});

router.post('/proposals', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { jobId, bidAmountPkr, estimatedDays, coverLetter } = req.body;
    if (!jobId || !bidAmountPkr || !estimatedDays || !coverLetter) {
      return res.status(400).json({ error: 'All proposal fields are required.' });
    }

    const [created] = await db
      .insert(proposals)
      .values({
        jobId: Number(jobId),
        freelancerId: req.user!.id,
        bidAmountPkr: Number(bidAmountPkr),
        estimatedDays: Number(estimatedDays),
        coverLetter,
        status: 'submitted',
      })
      .returning();

    return res.status(201).json(created);
  } catch (err) {
    console.error('Submit proposal error:', err);
    return res.status(500).json({ error: 'Failed to submit proposal.' });
  }
});

// ==================== 4. CONTRACTS & HIRE ====================
router.get('/contracts', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const uid = req.user!.id;
  if (req.user!.role === 'admin') {
    const all = await db.select().from(contracts).orderBy(desc(contracts.startDate));
    return res.json(all);
  }
  const list = await db
    .select()
    .from(contracts)
    .where(sql`${contracts.clientId} = ${uid} OR ${contracts.freelancerId} = ${uid}`)
    .orderBy(desc(contracts.startDate));
  return res.json(list);
});

router.post('/contracts/hire', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { proposalId, milestonesList } = req.body;
    const [prop] = await db.select().from(proposals).where(eq(proposals.id, Number(proposalId)));
    if (!prop) return res.status(404).json({ error: 'Proposal not found.' });

    const [job] = await db.select().from(jobs).where(eq(jobs.id, prop.jobId));
    if (!job || job.clientId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to hire for this job.' });
    }

    if (prop.status === 'accepted') {
      return res.status(409).json({ error: 'Proposal has already been hired.' });
    }

    const totalBid = prop.bidAmountPkr;
    let finalMilestones: Array<{ title: string; amountPkr: number; deadline: string; description?: string }> = [];

    if (Array.isArray(milestonesList) && milestonesList.length > 0) {
      const sum = milestonesList.reduce((acc, m) => acc + Number(m.amountPkr || 0), 0);
      if (sum !== totalBid) {
        return res.status(400).json({ error: 'Milestone amounts must sum up to the total bid amount.' });
      }
      const futureDate = new Date(Date.now() + 14 * 86400000).toISOString();
      finalMilestones = milestonesList.map((m) => ({
        title: m.title,
        description: m.description || '',
        amountPkr: Number(m.amountPkr),
        deadline: m.deadline || futureDate,
      }));
    } else {
      const half1 = Math.floor(totalBid / 2);
      const half2 = totalBid - half1;
      const d1 = new Date(Date.now() + 7 * 86400000).toISOString();
      const d2 = new Date(Date.now() + 14 * 86400000).toISOString();
      finalMilestones = [
        { title: 'Milestone 1: Initial Delivery', amountPkr: half1, deadline: d1 },
        { title: 'Milestone 2: Final Completion', amountPkr: half2, deadline: d2 },
      ];
    }

    const [contract] = await db
      .insert(contracts)
      .values({
        jobId: job.id,
        proposalId: prop.id,
        clientId: req.user!.id,
        freelancerId: prop.freelancerId,
        totalAmountPkr: totalBid,
        platformFeePct: 5,
        status: 'active',
      })
      .returning();

    const createdMilestones = await db
      .insert(milestones)
      .values(
        finalMilestones.map((m) => ({
          contractId: contract.id,
          title: m.title,
          description: m.description || null,
          amountPkr: m.amountPkr,
          deadline: m.deadline,
          status: 'pending',
          escrowStatus: 'unfunded',
        }))
      )
      .returning();

    await db.update(proposals).set({ status: 'accepted' }).where(eq(proposals.id, prop.id));
    await db.update(jobs).set({ status: 'in_progress' }).where(eq(jobs.id, job.id));

    // Create conversation automatically
    await db.insert(conversations).values({
      contractId: contract.id,
      clientId: req.user!.id,
      freelancerId: prop.freelancerId,
    });

    return res.status(201).json({ ...contract, milestones: createdMilestones });
  } catch (err) {
    console.error('Hire error:', err);
    return res.status(500).json({ error: 'Failed to create contract.' });
  }
});

router.get('/contracts/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const [contract] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!contract) return res.status(404).json({ error: 'Contract not found.' });

  const uid = req.user!.id;
  if (req.user!.role !== 'admin' && contract.clientId !== uid && contract.freelancerId !== uid) {
    return res.status(403).json({ error: 'Access denied to this contract.' });
  }

  const contractMilestones = await db
    .select()
    .from(milestones)
    .where(eq(milestones.contractId, id))
    .orderBy(milestones.id);

  return res.json({ ...contract, milestones: contractMilestones });
});

// ==================== 5. SANDBOX PAYMENTS (JAZZCASH & EASYPAISA) ====================
router.post('/payments/:gateway/initiate', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const gateway = req.params.gateway as 'jazzcash' | 'easypaisa';
    if (!['jazzcash', 'easypaisa'].includes(gateway)) {
      return res.status(400).json({ error: 'Unsupported gateway.' });
    }
    if (req.user!.role !== 'client') {
      return res.status(403).json({ error: 'Only clients can initiate payments.' });
    }

    const { milestoneId, payerPhone } = req.body;
    const [ms] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!ms) return res.status(404).json({ error: 'Milestone not found.' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, ms.contractId));
    if (!contract || contract.clientId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized for this milestone.' });
    }

    if (payerPhone && !isValidPakPhone(payerPhone)) {
      return res.status(400).json({ error: 'Invalid Pakistani mobile number.' });
    }

    const result =
      gateway === 'jazzcash'
        ? JazzCashService.initiateSandboxPayment({
            amountPkr: ms.amountPkr,
            billReference: `MS-${ms.id}`,
            description: ms.title,
            payerPhone,
          })
        : EasypaisaService.initiateSandboxPayment({
            amountPkr: ms.amountPkr,
            orderId: `MS-${ms.id}`,
            payerPhone,
          });

    pendingTxns.set(result.transactionReference, {
      milestoneId: ms.id,
      clientId: req.user!.id,
      gateway,
      used: false,
    });

    return res.json(result);
  } catch (err) {
    console.error('Payment initiate error:', err);
    return res.status(500).json({ error: 'Payment initiation failed.' });
  }
});

router.post('/payments/:gateway/confirm', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const gateway = req.params.gateway as 'jazzcash' | 'easypaisa';
    const { milestoneId, transactionReference, responseCode } = req.body;

    const pending = pendingTxns.get(transactionReference);
    if (!pending || pending.milestoneId !== Number(milestoneId) || pending.gateway !== gateway) {
      return res.status(400).json({ error: 'Invalid or uninitiated transaction reference.' });
    }
    if (pending.clientId !== req.user!.id) {
      return res.status(403).json({ error: 'Cannot confirm another user\'s payment.' });
    }
    if (pending.used) {
      const [checkMs] = await db.select().from(milestones).where(eq(milestones.id, pending.milestoneId));
      if (checkMs?.escrowStatus === 'held') {
        return res.status(409).json({ error: 'Transaction already confirmed.' });
      }
      return res.status(400).json({ error: 'Transaction reference already consumed or declined.' });
    }

    pending.used = true;

    const code = responseCode ?? (gateway === 'jazzcash' ? '000' : '0000');
    const verification =
      gateway === 'jazzcash'
        ? JazzCashService.verifyConfirmation({
            pp_TxnRefNo: transactionReference,
            pp_Amount: '0',
            pp_ResponseCode: code,
          })
        : EasypaisaService.verifyConfirmation({
            orderId: `MS-${milestoneId}`,
            transactionId: transactionReference,
            responseCode: code,
          });

    if (!verification.isApproved) {
      return res.status(402).json({ error: verification.message });
    }

    const [ms] = await db.select().from(milestones).where(eq(milestones.id, Number(milestoneId)));
    if (!ms) return res.status(404).json({ error: 'Milestone not found.' });
    if (ms.escrowStatus === 'held') {
      return res.status(409).json({ error: 'Milestone already funded.' });
    }

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, ms.contractId));
    const amountPkr = ms.amountPkr;

    const [updatedMs] = await db
      .update(milestones)
      .set({ status: 'funded', escrowStatus: 'held' })
      .where(eq(milestones.id, ms.id))
      .returning();

    await db.insert(payments).values({
      userId: req.user!.id,
      milestoneId: ms.id,
      paymentMethod: gateway,
      gatewayTxId: transactionReference,
      amountPkr,
      status: 'completed',
    });

    await db.insert(escrowTransactions).values({
      milestoneId: ms.id,
      contractId: contract.id,
      payerId: contract.clientId,
      payeeId: contract.freelancerId,
      amountPkr,
      feePkr: Math.round(amountPkr * 0.05),
      status: 'held',
      referenceCode: transactionReference,
    });

    await db
      .update(wallets)
      .set({ escrowBalancePkr: sql`${wallets.escrowBalancePkr} + ${amountPkr}` })
      .where(eq(wallets.userId, contract.clientId));

    await db
      .update(wallets)
      .set({ escrowBalancePkr: sql`${wallets.escrowBalancePkr} + ${amountPkr}` })
      .where(eq(wallets.userId, contract.freelancerId));

    return res.json({ success: true, milestone: updatedMs });
  } catch (err) {
    console.error('Payment confirm error:', err);
    return res.status(500).json({ error: 'Payment confirmation failed.' });
  }
});

// ==================== 6. MILESTONE WORKFLOW ====================
router.put('/milestones/:id/submit', authenticateToken, requireRole('freelancer'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { submissionNotes, submissionFileUrl } = req.body;

    const [ms] = await db.select().from(milestones).where(eq(milestones.id, id));
    if (!ms) return res.status(404).json({ error: 'Milestone not found.' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, ms.contractId));
    if (!contract || contract.freelancerId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to submit this milestone.' });
    }

    if (ms.escrowStatus !== 'held') {
      return res.status(400).json({ error: 'Cannot submit an unfunded milestone.' });
    }
    if (submissionFileUrl && !isSafeUrl(submissionFileUrl)) {
      return res.status(400).json({ error: 'Unsafe deliverable URL rejected.' });
    }

    const [updated] = await db
      .update(milestones)
      .set({
        status: 'submitted',
        submissionNotes: submissionNotes || null,
        submissionFileUrl: submissionFileUrl || null,
      })
      .where(eq(milestones.id, id))
      .returning();

    return res.json(updated);
  } catch (err) {
    console.error('Milestone submit error:', err);
    return res.status(500).json({ error: 'Failed to submit milestone.' });
  }
});

router.put('/milestones/:id/approve-release', authenticateToken, requireRole('client'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [ms] = await db.select().from(milestones).where(eq(milestones.id, id));
    if (!ms) return res.status(404).json({ error: 'Milestone not found.' });

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, ms.contractId));
    if (!contract || contract.clientId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    if (ms.escrowStatus !== 'held' || contract.status === 'disputed') {
      return res.status(400).json({ error: 'Milestone cannot be released in its current state.' });
    }

    const platformFee = Math.round(ms.amountPkr * ((contract.platformFeePct || 5) / 100));
    const amountReleased = ms.amountPkr - platformFee;

    const [updated] = await db
      .update(milestones)
      .set({ status: 'approved', escrowStatus: 'released' })
      .where(and(eq(milestones.id, id), eq(milestones.escrowStatus, 'held')))
      .returning();

    if (!updated) {
      return res.status(400).json({ error: 'Milestone already released.' });
    }

    await db
      .update(escrowTransactions)
      .set({ status: 'released', releasedAt: new Date() })
      .where(eq(escrowTransactions.milestoneId, id));

    // Deduct escrow from client
    await db
      .update(wallets)
      .set({ escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${ms.amountPkr})` })
      .where(eq(wallets.userId, contract.clientId));

    // Deduct escrow and credit net available balance to freelancer
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${ms.amountPkr})`,
        availableBalancePkr: sql`${wallets.availableBalancePkr} + ${amountReleased}`,
      })
      .where(eq(wallets.userId, contract.freelancerId));

    // Credit platform fee to admin wallet
    const [adminUser] = await db.select().from(users).where(eq(users.role, 'admin'));
    if (adminUser && platformFee > 0) {
      await db
        .update(wallets)
        .set({ availableBalancePkr: sql`${wallets.availableBalancePkr} + ${platformFee}` })
        .where(eq(wallets.userId, adminUser.id));
    }

    // Check if all milestones in contract are settled
    const allMs = await db.select().from(milestones).where(eq(milestones.contractId, contract.id));
    if (allMs.every((m) => ['released', 'refunded'].includes(m.escrowStatus || ''))) {
      await db.update(contracts).set({ status: 'completed', endDate: new Date() }).where(eq(contracts.id, contract.id));
    }

    return res.json({ success: true, milestone: updated, amountReleased, platformFee });
  } catch (err) {
    console.error('Approve release error:', err);
    return res.status(500).json({ error: 'Failed to release funds.' });
  }
});

// ==================== 7. DISPUTES ====================
router.post('/disputes', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { contractId, milestoneId, reason, description, evidenceUrl } = req.body;
    const [contract] = await db.select().from(contracts).where(eq(contracts.id, Number(contractId)));
    if (!contract) return res.status(404).json({ error: 'Contract not found.' });

    const uid = req.user!.id;
    if (contract.clientId !== uid && contract.freelancerId !== uid) {
      return res.status(403).json({ error: 'Not a participant in this contract.' });
    }

    if (milestoneId) {
      const existingDisputes = await db
        .select()
        .from(disputes)
        .where(eq(disputes.milestoneId, Number(milestoneId)));
      if (existingDisputes.length > 0) {
        return res.status(400).json({ error: 'This milestone is already disputed.' });
      }
    }

    const respondentId = uid === contract.clientId ? contract.freelancerId : contract.clientId;

    const [created] = await db
      .insert(disputes)
      .values({
        contractId: contract.id,
        milestoneId: milestoneId ? Number(milestoneId) : null,
        initiatorId: uid,
        respondentId,
        reason,
        description,
        status: 'open',
      })
      .returning();

    if (evidenceUrl && isSafeUrl(evidenceUrl)) {
      await db.insert(disputeEvidence).values({
        disputeId: created.id,
        uploaderId: uid,
        fileUrl: evidenceUrl,
      });
    }

    await db.update(contracts).set({ status: 'disputed' }).where(eq(contracts.id, contract.id));
    if (milestoneId) {
      await db
        .update(milestones)
        .set({ escrowStatus: 'disputed' })
        .where(eq(milestones.id, Number(milestoneId)));
    }

    return res.status(201).json(created);
  } catch (err) {
    console.error('Create dispute error:', err);
    return res.status(500).json({ error: 'Failed to raise dispute.' });
  }
});

router.patch('/disputes/:id/resolve', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { resolutionDecision, splitFreelancerPct = 50, notes } = req.body;

    if (!['refund_client', 'release_freelancer', 'split'].includes(resolutionDecision)) {
      return res.status(400).json({ error: 'Invalid resolution decision.' });
    }

    const [dispute] = await db.select().from(disputes).where(eq(disputes.id, id));
    if (!dispute) return res.status(404).json({ error: 'Dispute not found.' });
    if (dispute.status === 'resolved') {
      return res.status(409).json({ error: 'Dispute already resolved.' });
    }

    const [contract] = await db.select().from(contracts).where(eq(contracts.id, dispute.contractId));
    const [ms] = dispute.milestoneId
      ? await db.select().from(milestones).where(eq(milestones.id, dispute.milestoneId))
      : [];

    const totalEscrow = ms ? ms.amountPkr : contract.totalAmountPkr;
    let grossToFreelancer = 0;
    let refundedToClient = 0;

    if (resolutionDecision === 'refund_client') {
      refundedToClient = totalEscrow;
    } else if (resolutionDecision === 'release_freelancer') {
      grossToFreelancer = totalEscrow;
    } else {
      const pct = Math.max(0, Math.min(100, Number(splitFreelancerPct)));
      grossToFreelancer = Math.round((totalEscrow * pct) / 100);
      refundedToClient = totalEscrow - grossToFreelancer;
    }

    const fee = Math.round(grossToFreelancer * 0.05);
    const toFreelancer = grossToFreelancer - fee;

    await db
      .update(disputes)
      .set({
        status: 'resolved',
        resolution: notes || resolutionDecision,
        resolvedBy: req.user!.id,
      })
      .where(eq(disputes.id, id));

    if (ms) {
      const isFullRefund = resolutionDecision === 'refund_client';
      await db
        .update(milestones)
        .set({
          status: isFullRefund ? 'refunded' : 'approved',
          escrowStatus: isFullRefund ? 'refunded' : 'released',
        })
        .where(eq(milestones.id, ms.id));
    }

    // Update client wallet
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${totalEscrow})`,
        availableBalancePkr: sql`${wallets.availableBalancePkr} + ${refundedToClient}`,
      })
      .where(eq(wallets.userId, contract.clientId));

    // Update freelancer wallet
    await db
      .update(wallets)
      .set({
        escrowBalancePkr: sql`GREATEST(0, ${wallets.escrowBalancePkr} - ${totalEscrow})`,
        availableBalancePkr: sql`${wallets.availableBalancePkr} + ${toFreelancer}`,
      })
      .where(eq(wallets.userId, contract.freelancerId));

    // Credit platform fee to admin wallet
    if (fee > 0) {
      await db
        .update(wallets)
        .set({ availableBalancePkr: sql`${wallets.availableBalancePkr} + ${fee}` })
        .where(eq(wallets.userId, req.user!.id));
    }

    // Check overall contract status
    const allMs = await db.select().from(milestones).where(eq(milestones.contractId, contract.id));
    const allDone = allMs.every((m) => ['released', 'refunded'].includes(m.escrowStatus || ''));
    await db
      .update(contracts)
      .set({ status: allDone ? 'completed' : 'active' })
      .where(eq(contracts.id, contract.id));

    return res.json({
      success: true,
      settlement: { toFreelancer, fee, refundedToClient },
    });
  } catch (err) {
    console.error('Resolve dispute error:', err);
    return res.status(500).json({ error: 'Failed to resolve dispute.' });
  }
});

// ==================== 8. REVIEWS ====================
router.post('/reviews', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { contractId, ratingOverall, ratingCommunication = 5, ratingQuality = 5, ratingDeadlines = 5, comment } = req.body;
    const [contract] = await db.select().from(contracts).where(eq(contracts.id, Number(contractId)));
    if (!contract) return res.status(404).json({ error: 'Contract not found.' });

    const uid = req.user!.id;
    if (contract.clientId !== uid && contract.freelancerId !== uid) {
      return res.status(403).json({ error: 'Only contract participants can leave a review.' });
    }

    const rating = Number(ratingOverall);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    const existing = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.contractId, contract.id), eq(reviews.reviewerId, uid)));
    if (existing.length > 0) {
      return res.status(409).json({ error: 'You have already reviewed this contract.' });
    }

    const revieweeId = uid === contract.clientId ? contract.freelancerId : contract.clientId;
    const [created] = await db
      .insert(reviews)
      .values({
        contractId: contract.id,
        reviewerId: uid,
        revieweeId,
        ratingOverall: rating,
        ratingCommunication,
        ratingQuality,
        ratingDeadlines,
        comment: comment || '',
      })
      .returning();

    return res.status(201).json(created);
  } catch (err) {
    console.error('Review error:', err);
    return res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// ==================== 9. WALLET & WITHDRAWALS ====================
router.get('/wallet', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  let [w] = await db.select().from(wallets).where(eq(wallets.userId, req.user!.id));
  if (!w) {
    [w] = await db.insert(wallets).values({ userId: req.user!.id }).returning();
  }
  const userWithdrawals = await db
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.userId, req.user!.id))
    .orderBy(desc(withdrawals.requestedAt));
  return res.json({ wallet: w, withdrawals: userWithdrawals });
});

router.post('/wallet/withdraw', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { method, accountTitle, accountNumber, amountPkr } = req.body;
    const amount = Number(amountPkr);

    if (!['jazzcash', 'easypaisa', 'bank_transfer'].includes(method) || !accountTitle || amount <= 0) {
      return res.status(400).json({ error: 'Invalid withdrawal parameters.' });
    }
    if (['jazzcash', 'easypaisa'].includes(method) && !isValidPakPhone(accountNumber)) {
      return res.status(400).json({ error: 'Invalid Pakistani mobile number for payout.' });
    }

    // Atomic conditional balance deduction prevents race-condition double withdrawals
    const [updatedWallet] = await db
      .update(wallets)
      .set({
        availableBalancePkr: sql`${wallets.availableBalancePkr} - ${amount}`,
      })
      .where(and(eq(wallets.userId, req.user!.id), sql`${wallets.availableBalancePkr} >= ${amount}`))
      .returning();

    if (!updatedWallet) {
      return res.status(400).json({ error: 'Insufficient available balance.' });
    }

    const [created] = await db
      .insert(withdrawals)
      .values({
        walletId: updatedWallet.id,
        userId: req.user!.id,
        method,
        accountTitle,
        accountNumber,
        amountPkr: amount,
        status: 'pending',
      })
      .returning();

    return res.status(201).json(created);
  } catch (err) {
    console.error('Withdrawal error:', err);
    return res.status(500).json({ error: 'Withdrawal failed.' });
  }
});

// ==================== 10. MESSAGING ====================
router.get('/messages/conversations', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const uid = req.user!.id;
  const list = await db
    .select()
    .from(conversations)
    .where(sql`${conversations.clientId} = ${uid} OR ${conversations.freelancerId} = ${uid}`)
    .orderBy(desc(conversations.lastMessageAt));
  return res.json(list);
});

router.get('/messages/conversations/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const [convo] = await db.select().from(conversations).where(eq(conversations.id, id));
  if (!convo) return res.status(404).json({ error: 'Conversation not found.' });

  const uid = req.user!.id;
  if (convo.clientId !== uid && convo.freelancerId !== uid) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(messages.createdAt);
  return res.json(msgs);
});

router.post('/messages/conversations/:id/send', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { content, attachmentUrl } = req.body;

    const [convo] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!convo) return res.status(404).json({ error: 'Conversation not found.' });

    const uid = req.user!.id;
    if (convo.clientId !== uid && convo.freelancerId !== uid) {
      return res.status(403).json({ error: 'Not a participant in this conversation.' });
    }
    if (attachmentUrl && !isSafeUrl(attachmentUrl)) {
      return res.status(400).json({ error: 'Unsafe attachment URL rejected.' });
    }

    const [msg] = await db
      .insert(messages)
      .values({
        conversationId: id,
        senderId: uid,
        content: content || '',
        attachmentUrl: attachmentUrl || null,
      })
      .returning();

    await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, id));

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${id}`).emit('new_message', msg);
    }

    return res.status(201).json(msg);
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

// ==================== 11. ADMIN ROUTES ====================
router.get('/admin/users', authenticateToken, requireRole('admin'), async (_req, res: Response) => {
  const list = await db.select().from(users);
  return res.json(list.map(({ passwordHash: _, ...u }) => u));
});

router.patch('/admin/users/:id/status', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!['active', 'suspended', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid user status.' });
  }
  const [updated] = await db.update(users).set({ status }).where(eq(users.id, id)).returning();
  return res.json(updated);
});

router.patch('/admin/withdrawals/:id', authenticateToken, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!['approved', 'rejected', 'processed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid withdrawal status.' });
    }

    const [wd] = await db.select().from(withdrawals).where(eq(withdrawals.id, id));
    if (!wd) return res.status(404).json({ error: 'Withdrawal not found.' });
    if (['rejected', 'processed'].includes(wd.status || '')) {
      return res.status(409).json({ error: 'Withdrawal already finalized.' });
    }

    const [updated] = await db
      .update(withdrawals)
      .set({ status, processedAt: new Date() })
      .where(eq(withdrawals.id, id))
      .returning();

    if (status === 'rejected') {
      await db
        .update(wallets)
        .set({ availableBalancePkr: sql`${wallets.availableBalancePkr} + ${wd.amountPkr}` })
        .where(eq(wallets.id, wd.walletId));
    } else if (status === 'processed') {
      await db
        .update(wallets)
        .set({ totalWithdrawnPkr: sql`${wallets.totalWithdrawnPkr} + ${wd.amountPkr}` })
        .where(eq(wallets.id, wd.walletId));
    }

    return res.json(updated);
  } catch (err) {
    console.error('Admin withdrawal error:', err);
    return res.status(500).json({ error: 'Failed to update withdrawal.' });
  }
});

router.get('/notifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const list = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, req.user!.id))
    .orderBy(desc(notifications.createdAt));
  return res.json(list);
});

export default router;
