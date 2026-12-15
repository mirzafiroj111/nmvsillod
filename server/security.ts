import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const CAPTCHA_SIGNING_KEY = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface RateRecord {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateRecord>();
const loginFailureBuckets = new Map<string, { failures: number; lockedUntil: number; lastAttempt: number }>();
const usedCaptchaNonces = new Map<string, number>();

// Periodic cleanup to keep memory bounded
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (v.timestamps.length === 0 || now - v.timestamps[v.timestamps.length - 1] > 30 * 60 * 1000) {
      rateBuckets.delete(k);
    }
  }
  for (const [k, v] of loginFailureBuckets.entries()) {
    if (now - v.lastAttempt > 60 * 60 * 1000 && v.lockedUntil < now) {
      loginFailureBuckets.delete(k);
    }
  }
  for (const [nonce, exp] of usedCaptchaNonces.entries()) {
    if (exp < now) {
      usedCaptchaNonces.delete(nonce);
    }
  }
}, 5 * 60 * 1000).unref();

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function createRateLimiter(opts: {
  keyPrefix: string;
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const key = `${opts.keyPrefix}:${ip}`;
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const record = rateBuckets.get(key) || { timestamps: [] };
    record.timestamps = record.timestamps.filter((t) => t > cutoff);

    if (record.timestamps.length >= opts.maxRequests) {
      const retrySec = Math.max(1, Math.ceil((record.timestamps[0] + opts.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({ error: opts.message });
      return;
    }

    record.timestamps.push(now);
    rateBuckets.set(key, record);
    next();
  };
}

export function checkLoginLockout(req: Request, username: string): { locked: boolean; retryMinutes: number } {
  const key = `${getClientIp(req)}:${username.toLowerCase()}`;
  const entry = loginFailureBuckets.get(key);
  if (!entry) return { locked: false, retryMinutes: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { locked: true, retryMinutes: Math.max(1, Math.ceil((entry.lockedUntil - now) / 60000)) };
  }
  return { locked: false, retryMinutes: 0 };
}

export function recordLoginFailure(req: Request, username: string): void {
  const key = `${getClientIp(req)}:${username.toLowerCase()}`;
  const now = Date.now();
  const prev = loginFailureBuckets.get(key);
  const resetWindow = !prev || now - prev.lastAttempt > 15 * 60 * 1000;
  const failures = resetWindow ? 1 : prev.failures + 1;
  const lockedUntil = failures >= 8 ? now + 15 * 60 * 1000 : 0;
  loginFailureBuckets.set(key, { failures, lockedUntil, lastAttempt: now });
}

export function clearLoginFailures(req: Request, username: string): void {
  const key = `${getClientIp(req)}:${username.toLowerCase()}`;
  loginFailureBuckets.delete(key);
}

const MARATHI_NUMS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export function toWesternDigits(val: string): string {
  return String(val || '').replace(/[०-९]/g, (ch) => {
    const idx = MARATHI_NUMS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function sanitizePlainText(value: unknown, maxLength = 500): string {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function createCaptchaChallenge(): { token: string; question: string } {
  const a = crypto.randomInt(2, 16);
  const b = crypto.randomInt(1, 14);
  const answer = a + b;
  const nonce = crypto.randomBytes(10).toString('hex');
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ answer, nonce, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', CAPTCHA_SIGNING_KEY).update(payload).digest('base64url');
  return {
    token: `${payload}.${sig}`,
    question: `${a} + ${b} = ?`,
  };
}

export function verifyCaptchaChallenge(token: unknown, userAnswer: unknown): { ok: boolean; error?: string } {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { ok: false, error: 'सुरक्षा पडताळणी (CAPTCHA) अवैध आहे. कृपया पुन्हा प्रयत्न करा.' };
  }
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', CAPTCHA_SIGNING_KEY).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'सुरक्षा पडताळणी (CAPTCHA) अवैध आहे.' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      answer: number;
      nonce: string;
      exp: number;
    };
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return { ok: false, error: 'CAPTCHA ची वेळ संपली आहे. कृपया नवीन प्रश्न सोडवा.' };
    }
    if (usedCaptchaNonces.has(parsed.nonce)) {
      return { ok: false, error: 'ही सुरक्षा पडताळणी आधीच वापरली गेली आहे. कृपया नवीन प्रश्न सोडवा.' };
    }
    const cleanAnswer = Number(toWesternDigits(String(userAnswer ?? '')).trim());
    if (!Number.isFinite(cleanAnswer) || cleanAnswer !== parsed.answer) {
      return { ok: false, error: 'गणिताचे उत्तर चुकीचे आहे. कृपया बरोबर उत्तर भरा.' };
    }
    usedCaptchaNonces.set(parsed.nonce, parsed.exp);
    return { ok: true };
  } catch {
    return { ok: false, error: 'सुरक्षा पडताळणी तपासता आली नाही.' };
  }
}

export function verifyFileMagicBytes(buffer: Buffer, ext: string): boolean {
  if (!buffer || buffer.length < 4) return false;
  const cleanExt = ext.toLowerCase();
  if (cleanExt === '.pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (cleanExt === '.jpg' || cleanExt === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (cleanExt === '.png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (cleanExt === '.webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}
