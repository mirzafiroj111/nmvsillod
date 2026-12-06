import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { dbGet, dbRun } from './db.ts';

export type UserRole = 'super_admin' | 'principal' | 'teacher' | 'parent' | 'student';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  full_name: string;
  ref_id: number | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, key] = parts;
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signToken(user: AuthUser): string {
  const payload = {
    uid: user.id,
    username: user.username,
    role: user.role,
    full_name: user.full_name,
    ref_id: user.ref_id,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    if (decoded.uid === 0 && decoded.role === 'super_admin') {
      return {
        id: 0,
        username: decoded.username || 'admin',
        role: 'super_admin',
        full_name: decoded.full_name || 'मुख्य प्रशासक',
        ref_id: null,
      };
    }
    const row = await dbGet<AuthUser & { active: number }>(
      'SELECT id, username, role, full_name, ref_id, active FROM users WHERE id = ?',
      decoded.uid
    );
    if (!row || Number(row.active) !== 1) return null;
    return {
      id: row.id,
      username: row.username,
      role: row.role,
      full_name: row.full_name,
      ref_id: row.ref_id,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'कृपया प्रणालीमध्ये लॉगिन करा.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const user = await verifyToken(token);
    if (!user) {
      res.status(401).json({ error: 'तुमचे सत्र संपले आहे किंवा अवैध आहे. कृपया पुन्हा लॉगिन करा.' });
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const user = await verifyToken(token);
      if (user) {
        req.user = user;
      }
    }
  } catch {
    // Ignore optional auth lookup failures
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'लॉगिन आवश्यक आहे.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'या सुविधेसाठी तुम्हाला परवानगी नाही.' });
      return;
    }
    next();
  };
}

export async function logAudit(
  user: AuthUser | undefined,
  action: string,
  entity: string,
  entityId: string | number = '',
  details: string = ''
): Promise<void> {
  try {
    await dbRun(
      'INSERT INTO audit_logs (user_id, username, role, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
      user?.id ?? null,
      user?.username ?? 'system',
      user?.role ?? 'system',
      action,
      entity,
      String(entityId),
      details
    );
  } catch (err) {
    console.error('Audit log error:', err);
  }
}
