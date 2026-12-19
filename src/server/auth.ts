import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const IS_PROD = process.env.NODE_ENV === 'production';

const JWT_SECRET: string = (() => {
  const s = process.env.JWT_SECRET;
  if (s && s.length >= 16) return s;
  if (IS_PROD) {
    throw new Error('JWT_SECRET must be set (min 16 characters) in production.');
  }
  console.warn('[auth] JWT_SECRET is not set. Using an insecure development-only secret.');
  return 'dev-only-insecure-secret-change-me';
})();

export interface UserPayload {
  id: number;
  uid?: string;
  email: string;
  role: 'freelancer' | 'client' | 'admin';
  fullName: string;
  phone?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserPayload;
}

export function generateToken(payload: UserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

/** Verifies a JWT and returns its payload, or null when invalid/expired. */
export function verifyToken(token?: string): UserPayload | null {
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as UserPayload;
  } catch {
    return null;
  }
}

export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(403).json({ error: 'Invalid or expired session token.' });
  }

  try {
    // Re-check the account on every request so suspensions and role changes
    // take effect immediately instead of waiting for the token to expire.
    const [row] = await db
      .select({ status: users.status, role: users.role })
      .from(users)
      .where(eq(users.id, decoded.id));

    if (!row) {
      return res.status(403).json({ error: 'Account no longer exists.' });
    }
    if (row.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by administration.' });
    }

    req.user = { ...decoded, role: row.role as UserPayload['role'] };
    next();
  } catch (err) {
    console.error('Auth check failed:', err);
    return res.status(500).json({ error: 'Authentication check failed.' });
  }
}

export function requireRole(...roles: Array<'freelancer' | 'client' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: This resource requires one of the following roles: ${roles.join(', ')}`,
      });
    }
    next();
  };
}
