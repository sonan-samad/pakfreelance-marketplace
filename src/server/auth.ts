import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'pakfreelance-jwt-secret-key-2026-lahore-karachi';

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

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as UserPayload;
    req.user = decoded;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired session token.' });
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
