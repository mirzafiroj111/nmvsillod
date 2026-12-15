import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  hashPassword,
  logAudit,
  optionalAuth,
  requireAuth,
  requireRole,
  signToken,
  verifyPassword,
  type AuthUser,
  type UserRole,
} from './auth.ts';
import {
  dbAll,
  dbGet,
  dbInsert,
  dbRun,
  dbTransaction,
  nowTimestampStr,
  orderByRollNoExpr,
  syncPgSequences,
  todayDateStr,
  uploadsDir,
  isPostgres,
} from './db.ts';
import { ALLOWED_UPLOAD_EXTENSIONS, getStoredUploadedFile, saveUploadedFile } from './storage.ts';
import {
  checkLoginLockout,
  clearLoginFailures,
  createCaptchaChallenge,
  createRateLimiter,
  recordLoginFailure,
  sanitizePlainText,
  toWesternDigits,
  verifyCaptchaChallenge,
} from './security.ts';

const loginRateLimiter = createRateLimiter({
  keyPrefix: 'auth_login',
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'लॉगिनचे खूप जास्त प्रयत्न झाले आहेत. कृपया १५ मिनिटांनंतर पुन्हा प्रयत्न करा.',
});

const setupAdminLimiter = createRateLimiter({
  keyPrefix: 'auth_setup',
  windowMs: 15 * 60 * 1000,
  maxRequests: 8,
  message: 'खूप जास्त विनंत्या आल्या आहेत. कृपया थोड्या वेळाने प्रयत्न करा.',
});

const admissionLimiter = createRateLimiter({
  keyPrefix: 'public_admission',
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: 'प्रवेश अर्जाच्या खूप जास्त विनंत्या आल्या आहेत. कृपया १५ मिनिटांनंतर प्रयत्न करा.',
});

const uploadLimiter = createRateLimiter({
  keyPrefix: 'public_upload',
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'खूप जास्त फाईल अपलोड विनंत्या आल्या आहेत. कृपया थोड्या वेळाने प्रयत्न करा.',
});

const publicTrackLimiter = createRateLimiter({
  keyPrefix: 'public_track',
  windowMs: 10 * 60 * 1000,
  maxRequests: 40,
  message: 'खूप जास्त शोध विनंत्या आल्या आहेत. कृपया थोड्या वेळाने प्रयत्न करा.',
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      cb(new Error('फक्त PDF, JPG, PNG किंवा WEBP फाईल अपलोड करण्याची परवानगी आहे.'));
      return;
    }
    cb(null, true);
  },
});

const asyncHandler =
  (fn: (req: express.Request, res: express.Response, next: express.NextFunction) => Promise<void> | void) =>
  (req: express.Request, res: express.Response, next: express.NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function constantTimeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function getTeacherAssignedClasses(user: AuthUser): Promise<string[]> {
  if (user.role !== 'teacher' || !user.ref_id) return [];
  const row = await dbGet<{ assigned_classes: string }>('SELECT assigned_classes FROM teachers WHERE id = ?', user.ref_id);
  if (!row) return [];
  try {
    const parsed = JSON.parse(row.assigned_classes);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function getTeacherAssignedSubjects(user: AuthUser): Promise<string[]> {
  if (user.role !== 'teacher' || !user.ref_id) return [];
  const row = await dbGet<{ assigned_subjects: string }>('SELECT assigned_subjects FROM teachers WHERE id = ?', user.ref_id);
  if (!row) return [];
  try {
    const parsed = JSON.parse(row.assigned_subjects);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function getStudentInfo(user: AuthUser): Promise<{ id: number; class_name: string; division: string } | null> {
  if ((user.role !== 'parent' && user.role !== 'student') || !user.ref_id) return null;
  const row = await dbGet<{ id: number; class_name: string; division: string }>(
    "SELECT id, class_name, division FROM students WHERE id = ? AND COALESCE(status, 'active') = 'active'",
    user.ref_id
  );
  return row || null;
}

async function isTeacherUnderPrincipal(teacherId: number, user: AuthUser): Promise<boolean> {
  if (user.role === 'super_admin') return true;
  if (user.role !== 'principal') return false;
  const row = await dbGet<{ id: number; principal_id: number | null }>(
    'SELECT id, principal_id FROM teachers WHERE id = ?',
    teacherId
  );
  if (!row) return false;
  return row.principal_id === null || row.principal_id === user.id;
}

function getTodayMarathiDay(): string {
  const days = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  return days[new Date().getDay()] || 'सोमवार';
}

const DEVANAGARI_DIGITS_MAP = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
function toWesternDigitsServer(val: string): string {
  return String(val).replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS_MAP.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function getTodayISTInfo(): { day: number; month: number; year: number; formatted: string } {
  const iso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [yStr, mStr, dStr] = iso.split('-');
  return {
    day: Number(dStr),
    month: Number(mStr),
    year: Number(yStr),
    formatted: `${dStr}/${mStr}/${yStr}`,
  };
}

function extractDobDayMonth(dobRaw?: string | null): { day: number; month: number } | null {
  if (!dobRaw) return null;
  const clean = toWesternDigitsServer(String(dobRaw)).trim();
  if (!clean) return null;
  // YYYY-MM-DD or YYYY/MM/DD
  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymd) {
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return { day, month };
  }
  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  const dmy = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return { day, month };
  }
  return null;
}

function normalizeDateForStorage(raw: unknown): string {
  const clean = toWesternDigitsServer(String(raw ?? '')).trim();
  if (!clean) return '';
  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) {
    const y = Number(ymd[1]);
    const m = Number(ymd[2]);
    const d = Number(ymd[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  const dmy = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const y = Number(dmy[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return clean;
}

async function getSettingsObject(): Promise<Record<string, string>> {
  const rows = await dbAll<{ key: string; value: string }>('SELECT key, value FROM school_settings');
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function calculateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+ (उत्कृष्ट)';
  if (percentage >= 75) return 'A (विशेष प्राविण्य)';
  if (percentage >= 60) return 'B+ (प्रथम श्रेणी)';
  if (percentage >= 45) return 'B (द्वितीय श्रेणी)';
  if (percentage >= 35) return 'C (उत्तीर्ण)';
  return 'D (सुधारणा आवश्यक)';
}

export function registerRoutes(app: express.Application) {
  // Ensure API responses are never stale-cached by browsers or reverse proxies
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    next();
  });

  // Safe static serving for local / database-persisted uploads with strict path confinement
  app.get(
    '/uploads/:filename',
    asyncHandler(async (req, res) => {
      const requested = path.basename(req.params.filename || '');
      if (!requested) {
        res.status(404).json({ error: 'फाईल सापडली नाही.' });
        return;
      }
      const resolved = path.resolve(uploadsDir, requested);
      if (!resolved.startsWith(uploadsDir + path.sep)) {
        res.status(404).json({ error: 'फाईल सापडली नाही.' });
        return;
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000');

      if (fs.existsSync(resolved)) {
        res.sendFile(resolved);
        return;
      }

      const stored = await getStoredUploadedFile(requested);
      if (!stored) {
        res.status(404).json({ error: 'फाईल सापडली नाही.' });
        return;
      }

      const safeMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
      const contentType = safeMimeTypes.has(stored.mimeType) ? stored.mimeType : 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.send(stored.buffer);
    })
  );

  // ==========================================
  // 1. AUTHENTICATION & ADMIN BOOTSTRAP
  // ==========================================
  app.get(
    '/api/auth/status',
    asyncHandler(async (_req, res) => {
      const adminRow = await dbGet<{ id: number }>("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
      const envPasscodeActive = getEnvAdminPasscode().length > 0;
      res.json({
        adminConfigured: Boolean(adminRow) || envPasscodeActive,
        envPasscodeActive,
        hasDbAdmin: Boolean(adminRow),
      });
    })
  );

  app.get(
    '/api/db/status',
    asyncHandler(async (_req, res) => {
      res.json({
        isPostgres,
        databaseUrlConfigured: Boolean(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL),
        supabaseStorageConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      });
    })
  );

  app.post(
    '/api/auth/setup-admin',
    setupAdminLimiter,
    asyncHandler(async (req, res) => {
      if (getEnvAdminPasscode().length > 0) {
        res.status(403).json({ error: 'प्रशासक पासकोड सर्व्हर सेटिंग्जमधून आधीच निश्चित केलेला आहे.' });
        return;
      }
      const existingAdmin = await dbGet<{ id: number }>("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
      if (existingAdmin) {
        res.status(403).json({ error: 'मुख्य प्रशासक खाते आधीच तयार केलेले आहे.' });
        return;
      }

      const username = String(req.body?.username || 'admin').trim();
      const password = String(req.body?.password || '');
      const fullName = String(req.body?.full_name || 'मुख्य प्रशासक').trim();

      if (username.length < 3) {
        res.status(400).json({ error: 'युजरनेम किमान ३ अक्षरांचे असावे.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'पासवर्ड किमान ६ अक्षरांचा असावा.' });
        return;
      }

      const existingUser = await dbGet<{ id: number }>('SELECT id FROM users WHERE username = ?', username);
      if (existingUser) {
        res.status(409).json({ error: 'हा युजरनेम आधीपासून अस्तित्वात आहे.' });
        return;
      }

      const hash = hashPassword(password);
      const userId = await dbInsert(
        "INSERT INTO users (username, password_hash, role, full_name, active) VALUES (?, ?, 'super_admin', ?, 1)",
        username,
        hash,
        fullName
      );

      const authUser: AuthUser = {
        id: userId,
        username,
        role: 'super_admin',
        full_name: fullName,
        ref_id: null,
      };
      await logAudit(authUser, 'CREATE', 'admin_setup', authUser.id, 'प्रथम वेळ मुख्य प्रशासक खाते सेटअप पूर्ण');
      res.json({ token: signToken(authUser), user: authUser });
    })
  );

  app.post(
    '/api/auth/login',
    loginRateLimiter,
    asyncHandler(async (req, res) => {
      const username = sanitizePlainText(req.body?.username || '', 80);
      const password = String(req.body?.password || '');
      const expectedRole = req.body?.role ? String(req.body.role) : undefined;

      if (!username || !password) {
        res.status(400).json({ error: 'युजरनेम आणि पासवर्ड दोन्ही आवश्यक आहेत.' });
        return;
      }

      const lockout = checkLoginLockout(req, username);
      if (lockout.locked) {
        res.status(429).json({
          error: `सलग चुकीच्या पासवर्डमुळे खाते तात्पुरते लॉक केले आहे. कृपया ${lockout.retryMinutes} मिनिटांनंतर पुन्हा प्रयत्न करा.`,
        });
        return;
      }

      const envPass = getEnvAdminPasscode();
      if (envPass.length > 0 && (username === 'admin' || expectedRole === 'super_admin')) {
        if (constantTimeCompareStrings(password, envPass)) {
          clearLoginFailures(req, username);
          const authUser: AuthUser = {
            id: 0,
            username: 'admin',
            role: 'super_admin',
            full_name: 'मुख्य प्रशासक',
            ref_id: null,
          };
          await logAudit(authUser, 'LOGIN', 'auth', '0', 'प्रशासक लॉगिन (Env Passcode)');
          res.json({ token: signToken(authUser), user: authUser });
          return;
        }
      }

      const user = await dbGet<{
        id: number;
        username: string;
        password_hash: string;
        role: UserRole;
        full_name: string;
        ref_id: number | null;
        active: number;
      }>('SELECT id, username, password_hash, role, full_name, ref_id, active FROM users WHERE username = ?', username);

      if (!user || !verifyPassword(password, user.password_hash)) {
        recordLoginFailure(req, username);
        res.status(401).json({ error: 'अवैध युजरनेम किंवा पासवर्ड.' });
        return;
      }

      if (Number(user.active) !== 1) {
        res.status(403).json({ error: 'तुमचे खाते तात्पुरते बंद केले आहे. प्रशासकाशी संपर्क साधा.' });
        return;
      }

      if (expectedRole && user.role !== expectedRole) {
        recordLoginFailure(req, username);
        res.status(403).json({ error: 'निवडलेल्या भूमिकेशी (Role) तुमचे खाते जुळत नाही.' });
        return;
      }

      clearLoginFailures(req, username);
      const authUser: AuthUser = {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name,
        ref_id: user.ref_id,
      };
      await logAudit(authUser, 'LOGIN', 'auth', user.id, `${user.role} लॉगिन यशस्वी`);
      res.json({ token: signToken(authUser), user: authUser });
    })
  );

  app.get(
    '/api/auth/me',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      let profile: unknown = null;
      if (user.role === 'teacher' && user.ref_id) {
        profile = await dbGet('SELECT * FROM teachers WHERE id = ?', user.ref_id);
      } else if ((user.role === 'parent' || user.role === 'student') && user.ref_id) {
        profile = await dbGet('SELECT * FROM students WHERE id = ?', user.ref_id);
      }
      res.json({
        user,
        profile,
        assignedClasses: await getTeacherAssignedClasses(user),
        assignedSubjects: await getTeacherAssignedSubjects(user),
      });
    })
  );

  app.post(
    '/api/auth/change-password',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      if (user.id === 0) {
        res.status(400).json({ error: 'पर्यावरण पासकोड सर्व्हर सेटिंग्जमधूनच बदलता येतो.' });
        return;
      }
      const oldPassword = String(req.body?.old_password || '');
      const newPassword = String(req.body?.new_password || '');
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'नवीन पासवर्ड किमान ६ अक्षरांचा असावा.' });
        return;
      }
      const row = await dbGet<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', user.id);
      if (!row || !verifyPassword(oldPassword, row.password_hash)) {
        res.status(400).json({ error: 'सध्याचा पासवर्ड चुकीचा आहे.' });
        return;
      }
      await dbRun('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(newPassword), user.id);
      await logAudit(user, 'UPDATE', 'password', user.id, 'वापरकर्त्याने पासवर्ड बदलला');
      res.json({ message: 'पासवर्ड यशस्वीरित्या बदलला आहे.' });
    })
  );

  // ==========================================
  // 2. PUBLIC SCHOOL WEBSITE ENDPOINTS
  // ==========================================
  app.get(
    '/api/public/home',
    asyncHandler(async (_req, res) => {
      const today = todayDateStr();
      const settings = await getSettingsObject();
      const teachers = await dbAll(
        'SELECT id, emp_code, full_name, photo_url, qualification, designation, assigned_classes, assigned_subjects, joining_date, bio, show_on_home FROM teachers WHERE show_on_home = 1 ORDER BY id ASC'
      );
      const notices = await dbAll(
        "SELECT * FROM notices WHERE target_audience IN ('all', 'parents', 'students') AND (expiry_date = '' OR expiry_date >= ?) ORDER BY is_important DESC, notice_date DESC, id DESC LIMIT 12",
        today
      );
      const gallery = await dbAll('SELECT * FROM gallery ORDER BY id DESC LIMIT 20');
      const totalStudents = Number((await dbGet<{ c: number }>("SELECT COUNT(*) as c FROM students WHERE COALESCE(status, 'active') = 'active'"))?.c || 0);
      const totalTeachers = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM teachers'))?.c || 0);
      const totalBooks = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM library_books'))?.c || 0);
      const totalQuizzes = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM mcq_quizzes WHERE is_published = 1'))?.c || 0);

      res.json({
        settings,
        teachers,
        notices,
        gallery,
        stats: { totalStudents, totalTeachers, totalBooks, totalQuizzes },
      });
    })
  );

  app.get(
    '/api/public/birthdays',
    asyncHandler(async (_req, res) => {
      const todayIst = getTodayISTInfo();
      const rows = await dbAll<{
        id: number;
        full_name: string;
        class_name: string;
        division: string;
        photo_url: string;
        dob: string;
      }>(
        `SELECT id, full_name, class_name, division, photo_url, dob
         FROM students
         WHERE dob != '' AND COALESCE(status, 'active') = 'active'
         ORDER BY class_name ASC, division ASC, full_name ASC`
      );
      const students = rows.filter((st) => {
        const dm = extractDobDayMonth(st.dob);
        return dm !== null && dm.day === todayIst.day && dm.month === todayIst.month;
      });
      res.json({
        today: todayIst.formatted,
        students,
      });
    })
  );

  app.get(
    '/api/public/materials',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const user = req.user;
      const className = String(req.query.class_name || '').trim();
      const subject = String(req.query.subject || '').trim();
      const materialType = String(req.query.material_type || '').trim();

      let sql = 'SELECT * FROM study_materials WHERE 1=1';
      const params: unknown[] = [];

      if (user && (user.role === 'parent' || user.role === 'student')) {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        sql += ' AND class_name = ?';
        params.push(stu.class_name);
      } else if (user && user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        sql += ` AND class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }

      if (className && className !== 'सर्व') {
        sql += ' AND class_name = ?';
        params.push(className);
      }
      if (subject && subject !== 'सर्व') {
        sql += ' AND subject = ?';
        params.push(subject);
      }
      if (materialType && materialType !== 'all') {
        sql += ' AND material_type = ?';
        params.push(materialType);
      }
      sql += ' ORDER BY id DESC';
      res.json(await dbAll(sql, ...params));
    })
  );

  app.get(
    '/api/public/library',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const user = req.user;
      const search = String(req.query.search || '').trim();
      const className = String(req.query.class_name || '').trim();
      const subject = String(req.query.subject || '').trim();

      let sql = 'SELECT * FROM library_books WHERE 1=1';
      const params: unknown[] = [];
      if (user && (user.role === 'parent' || user.role === 'student')) {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        sql += " AND (class_name = ? OR class_name = 'सर्व')";
        params.push(stu.class_name);
      }
      if (search) {
        sql += ' AND (title LIKE ? OR author LIKE ? OR subject LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      if (className && className !== 'सर्व') {
        sql += " AND (class_name = ? OR class_name = 'सर्व')";
        params.push(className);
      }
      if (subject && subject !== 'सर्व') {
        sql += ' AND subject = ?';
        params.push(subject);
      }
      sql += ' ORDER BY id DESC';
      res.json(await dbAll(sql, ...params));
    })
  );

  app.post(
    '/api/public/library/:id/download',
    asyncHandler(async (req, res) => {
      await dbRun('UPDATE library_books SET downloads = downloads + 1 WHERE id = ?', Number(req.params.id));
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/public/exams',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const user = req.user;
      if (user && (user.role === 'parent' || user.role === 'student')) {
        const stu = await getStudentInfo(user);
        res.json(stu ? await dbAll('SELECT * FROM exams WHERE class_name = ? ORDER BY exam_date DESC, id DESC', stu.class_name) : []);
        return;
      }
      if (user && user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            `SELECT * FROM exams WHERE class_name IN (${assigned.map(() => '?').join(',')}) ORDER BY exam_date DESC, id DESC`,
            ...assigned
          )
        );
        return;
      }
      const exams = await dbAll('SELECT * FROM exams ORDER BY exam_date DESC, id DESC');
      res.json(exams);
    })
  );

  app.get(
    '/api/public/quizzes',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const user = req.user;
      let where = 'q.is_published = 1';
      const params: unknown[] = [];
      if (user && (user.role === 'parent' || user.role === 'student')) {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        where += ' AND q.class_name = ?';
        params.push(stu.class_name);
      } else if (user && user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        where += ` AND q.class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }
      const quizzes = await dbAll(
        `SELECT q.*, (SELECT COUNT(*) FROM mcq_questions mq WHERE mq.quiz_id = q.id) as question_count
         FROM mcq_quizzes q WHERE ${where} ORDER BY q.id DESC`,
        ...params
      );
      res.json(quizzes);
    })
  );

  app.get(
    '/api/public/quizzes/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const quiz = await dbGet<{
        id: number;
        title: string;
        class_name: string;
        subject: string;
        duration_minutes: number;
        shuffle_questions: number;
        shuffle_options: number;
      }>('SELECT * FROM mcq_quizzes WHERE id = ? AND is_published = 1', id);
      if (!quiz) {
        res.status(404).json({ error: 'प्रश्नमंजुषा सापडली नाही.' });
        return;
      }
      const questions = await dbAll<{
        id: number;
        question_text: string;
        option_a: string;
        option_b: string;
        option_c: string;
        option_d: string;
      }>('SELECT id, question_text, option_a, option_b, option_c, option_d FROM mcq_questions WHERE quiz_id = ?', id);

      const ordered = [...questions];
      if (Number(quiz.shuffle_questions) === 1) {
        ordered.sort(() => Math.random() - 0.5);
      }

      const formatted = ordered.map((q) => {
        const opts = [
          { key: 'A', text: q.option_a },
          { key: 'B', text: q.option_b },
          { key: 'C', text: q.option_c },
          { key: 'D', text: q.option_d },
        ];
        if (Number(quiz.shuffle_options) === 1) {
          opts.sort(() => Math.random() - 0.5);
        }
        return { id: q.id, question_text: q.question_text, options: opts };
      });

      res.json({ quiz, questions: formatted });
    })
  );

  app.post(
    '/api/public/quizzes/:id/submit',
    publicTrackLimiter,
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const studentName = String(req.body?.student_name || '').trim();
      const className = String(req.body?.class_name || '').trim();
      const studentId = req.body?.student_id ? Number(req.body.student_id) : null;
      const answers = (req.body?.answers || {}) as Record<string, string>;

      if (!studentName) {
        res.status(400).json({ error: 'कृपया विद्यार्थ्याचे नाव प्रविष्ट करा.' });
        return;
      }

      const quiz = await dbGet<{ id: number; title: string; class_name: string }>(
        'SELECT * FROM mcq_quizzes WHERE id = ?',
        id
      );
      if (!quiz) {
        res.status(404).json({ error: 'चाचणी सापडली नाही.' });
        return;
      }

      const questions = await dbAll<{
        id: number;
        question_text: string;
        option_a: string;
        option_b: string;
        option_c: string;
        option_d: string;
        correct_option: string;
        explanation: string;
      }>('SELECT * FROM mcq_questions WHERE quiz_id = ?', id);

      let score = 0;
      const review = questions.map((q) => {
        const selected = String(answers[String(q.id)] || '');
        const isCorrect = selected === q.correct_option;
        if (isCorrect) score++;
        return {
          id: q.id,
          question_text: q.question_text,
          selected,
          correct_option: q.correct_option,
          is_correct: isCorrect,
          explanation: q.explanation,
          options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
        };
      });

      await dbRun(
        'INSERT INTO mcq_attempts (quiz_id, student_id, student_name, class_name, score, total_questions, answers_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id,
        studentId,
        studentName,
        className || quiz.class_name,
        score,
        questions.length,
        JSON.stringify(answers)
      );

      res.json({
        score,
        total_questions: questions.length,
        percentage: questions.length ? Math.round((score / questions.length) * 100) : 0,
        review,
      });
    })
  );

  // Public CAPTCHA challenge endpoint for spam-protected public forms
  app.get(
    '/api/public/captcha',
    (_req, res) => {
      res.json(createCaptchaChallenge());
    }
  );

  // Public Admission Submission & Tracking
  app.post(
    '/api/admissions',
    admissionLimiter,
    asyncHandler(async (req, res) => {
      const body = req.body || {};

      // Honeypot check to trap automated bots
      if (String(body.website_hp || '').trim().length > 0) {
        res.status(400).json({ error: 'अवैध विनंती आढळली.' });
        return;
      }

      const captchaCheck = verifyCaptchaChallenge(body.captcha_token, body.captcha_answer);
      if (!captchaCheck.ok) {
        res.status(400).json({ error: captchaCheck.error });
        return;
      }

      const studentName = sanitizePlainText(body.student_name, 120);
      const dob = sanitizePlainText(body.dob, 30);
      const gender = sanitizePlainText(body.gender || 'मुलगा', 20);
      const applyingClass = sanitizePlainText(body.applying_class, 40);
      const parentName = sanitizePlainText(body.parent_name, 120);
      const parentMobile = toWesternDigits(sanitizePlainText(body.parent_mobile, 20)).replace(/\D/g, '');
      const address = sanitizePlainText(body.address, 300);
      const previousSchool = sanitizePlainText(body.previous_school, 150);
      const previousClass = sanitizePlainText(body.previous_class, 40);
      const documentsInfo = sanitizePlainText(body.documents_info, 250);
      const documentUrl = sanitizePlainText(body.document_url, 300);

      if (!studentName || studentName.length < 2 || !dob || !applyingClass || !parentName || parentName.length < 2 || !parentMobile || !address || address.length < 4) {
        res.status(400).json({ error: 'कृपया सर्व आवश्यक माहिती अचूक भरा.' });
        return;
      }
      if (!/^[6-9][0-9]{9}$/.test(parentMobile)) {
        res.status(400).json({ error: 'पालकांचा मोबाईल क्रमांक वैध १० अंकी भारतीय मोबाईल क्र. असावा.' });
        return;
      }
      const normalizedDob = normalizeDateForStorage(dob);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDob) || normalizedDob > todayDateStr()) {
        res.status(400).json({ error: 'कृपया वैध जन्मतारीख निवडा.' });
        return;
      }
      if (documentUrl && !documentUrl.startsWith('/uploads/') && !/^https:\/\//i.test(documentUrl)) {
        res.status(400).json({ error: 'कागदपत्राची लिंक अवैध आहे.' });
        return;
      }

      // Duplicate submission protection for pending applications
      const existingPending = await dbGet<{ application_no: string }>(
        "SELECT application_no FROM admissions WHERE LOWER(student_name) = LOWER(?) AND dob = ? AND parent_mobile = ? AND status = 'pending' LIMIT 1",
        studentName,
        normalizedDob,
        parentMobile
      );
      if (existingPending) {
        res.status(409).json({
          error: `या विद्यार्थ्याचा प्रवेश अर्ज आधीच नोंदवलेला आहे (अर्ज क्र.: ${existingPending.application_no}). कृपया अर्जाची स्थिती तपासा.`,
        });
        return;
      }

      const appNo = `ADM-${new Date().getFullYear()}-${String(crypto.randomInt(1000, 9999))}`;
      const newId = await dbInsert(
        `INSERT INTO admissions (application_no, student_name, dob, gender, applying_class, parent_name, parent_mobile, address, previous_school, previous_class, documents_info, document_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        appNo,
        studentName,
        normalizedDob,
        gender,
        applyingClass,
        parentName,
        parentMobile,
        address,
        previousSchool,
        previousClass,
        documentsInfo,
        documentUrl
      );

      res.status(201).json({
        id: newId,
        application_no: appNo,
        status: 'pending',
        message: 'तुमचा ऑनलाइन प्रवेश अर्ज यशस्वीरित्या नोंदवला गेला आहे.',
      });
    })
  );

  app.get(
    '/api/admissions/track/:appNo',
    publicTrackLimiter,
    asyncHandler(async (req, res) => {
      const appNo = sanitizePlainText(req.params.appNo || '', 40).toUpperCase();
      if (!/^ADM-\d{4}-\d{4}$/.test(appNo)) {
        res.status(400).json({ error: 'कृपया वैध अर्ज क्रमांक टाका (उदा. ADM-2026-1234).' });
        return;
      }
      const row = await dbGet(
        'SELECT application_no, student_name, applying_class, parent_name, status, remarks, created_at, updated_at FROM admissions WHERE application_no = ?',
        appNo
      );
      if (!row) {
        res.status(404).json({ error: 'या अर्ज क्रमांकाचा कोणताही प्रवेश अर्ज सापडला नाही.' });
        return;
      }
      res.json(row);
    })
  );

  // Public admission document upload (Supabase Storage or local fallback)
  app.post(
    '/api/admissions/upload',
    uploadLimiter,
    upload.single('file'),
    asyncHandler(async (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'फाईल निवडलेली नाही.' });
        return;
      }
      const saved = await saveUploadedFile(req.file);
      res.json({ url: saved.url, filename: saved.filename });
    })
  );

  // Protected general file upload (Supabase Storage or local fallback)
  app.post(
    '/api/upload',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    upload.single('file'),
    asyncHandler(async (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'फाईल निवडलेली नाही.' });
        return;
      }
      const saved = await saveUploadedFile(req.file);
      await logAudit(req.user, 'UPLOAD', 'file', saved.storageKey, saved.filename);
      res.json({ url: saved.url, filename: saved.filename });
    })
  );

  // ==========================================
  // 3. SCHOOL SETTINGS (ADMIN / PRINCIPAL)
  // ==========================================
  app.get(
    '/api/public/settings',
    asyncHandler(async (_req, res) => {
      res.json(await getSettingsObject());
    })
  );

  app.put(
    '/api/settings',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (req, res) => {
      const updates = req.body as Record<string, string>;
      if (!updates || typeof updates !== 'object') {
        res.status(400).json({ error: 'अवैध माहिती.' });
        return;
      }
      if (typeof updates.ga_measurement_id === 'string') {
        const ga = updates.ga_measurement_id.trim();
        if (ga && !/^(G|GT|AW)-[A-Z0-9]{4,18}$/i.test(ga)) {
          res.status(400).json({ error: 'Google Analytics ID स्वरूप अवैध आहे (उदा. G-XXXXXXXXXX).' });
          return;
        }
      }
      await dbTransaction(async (tx) => {
        for (const [k, v] of Object.entries(updates)) {
          if (typeof v === 'string') {
            await tx.run(
              'INSERT INTO school_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
              k,
              v
            );
          }
        }
      });
      await logAudit(req.user, 'UPDATE', 'school_settings', 'all', 'शाळेची माहिती अद्ययावत केली');
      res.json(await getSettingsObject());
    })
  );

  // ==========================================
  // 4. DASHBOARD STATS (ROLE-ISOLATED)
  // ==========================================
  app.get(
    '/api/dashboard/stats',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const today = String(req.query.date || todayDateStr());
      const todayDay = getTodayMarathiDay();

      if (user.role === 'parent' || user.role === 'student') {
        const studentId = user.ref_id;
        const student = studentId
          ? await dbGet<{ id: number; class_name: string; division: string }>('SELECT * FROM students WHERE id = ?', studentId)
          : null;
        const attSummary = studentId
          ? (await dbGet<{ total_days: number; present_days: number | null; absent_days: number | null; leave_days: number | null }>(
              `SELECT
                COUNT(*) as total_days,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_days
               FROM attendance WHERE student_id = ?`,
              studentId
            )) || { total_days: 0, present_days: 0, absent_days: 0, leave_days: 0 }
          : { total_days: 0, present_days: 0, absent_days: 0, leave_days: 0 };
        const audienceFilter = user.role === 'parent' ? "('all', 'parents')" : "('all', 'students')";
        const notices = student
          ? await dbAll(
              `SELECT * FROM notices WHERE (target_class = 'सर्व' OR target_class = ?) AND target_audience IN ${audienceFilter} ORDER BY is_important DESC, notice_date DESC LIMIT 5`,
              student.class_name
            )
          : [];
        const todayTimetable = student
          ? await dbAll(
              `SELECT tt.*, t.full_name as teacher_name FROM timetables tt LEFT JOIN teachers t ON t.id = tt.teacher_id
               WHERE tt.class_name = ? AND (tt.division = 'सर्व' OR tt.division = ?) AND tt.day_of_week = ? ORDER BY tt.period_no ASC`,
              student.class_name,
              student.division,
              todayDay
            )
          : [];
        res.json({
          student,
          attendance: {
            total_days: Number(attSummary.total_days || 0),
            present_days: Number(attSummary.present_days || 0),
            absent_days: Number(attSummary.absent_days || 0),
            leave_days: Number(attSummary.leave_days || 0),
          },
          notices,
          todayTimetable,
        });
        return;
      }

      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        const assignedSubjects = await getTeacherAssignedSubjects(user);
        if (assigned.length === 0) {
          res.json({
            totalStudents: 0,
            totalTeachers: 1,
            presentToday: 0,
            absentToday: 0,
            leaveToday: 0,
            totalClasses: 0,
            activeExams: 0,
            newNotices: 0,
            pendingAdmissions: 0,
            attendancePercent: 0,
            recentLogs: [],
            classCounts: [],
            examPerf: [],
            assignedClasses: [],
            assignedSubjects,
            todayTimetable: [],
          });
          return;
        }

        const placeholders = assigned.map(() => '?').join(',');
        const totalStudents = Number(
          (await dbGet<{ c: number }>(`SELECT COUNT(*) as c FROM students WHERE COALESCE(status, 'active') = 'active' AND class_name IN (${placeholders})`, ...assigned))?.c || 0
        );
        const activeExams = Number(
          (await dbGet<{ c: number }>(`SELECT COUNT(*) as c FROM exams WHERE class_name IN (${placeholders})`, ...assigned))?.c || 0
        );
        const newNotices = Number(
          (
            await dbGet<{ c: number }>(
              `SELECT COUNT(*) as c FROM notices WHERE target_class = 'सर्व' OR target_class IN (${placeholders})`,
              ...assigned
            )
          )?.c || 0
        );

        const attToday = (await dbGet<{
          present_count: number | null;
          absent_count: number | null;
          leave_count: number | null;
          marked_count: number;
        }>(
          `SELECT
            SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_count,
            SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_count,
            SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_count,
            COUNT(*) as marked_count
           FROM attendance WHERE date = ? AND class_name IN (${placeholders})`,
          today,
          ...assigned
        )) || { present_count: 0, absent_count: 0, leave_count: 0, marked_count: 0 };

        const presentToday = Number(attToday.present_count || 0);
        const absentToday = Number(attToday.absent_count || 0);
        const leaveToday = Number(attToday.leave_count || 0);
        const markedCount = Number(attToday.marked_count || 0);
        const attendancePercent = markedCount > 0 ? Math.round((presentToday / markedCount) * 100) : 0;

        const classCounts = await dbAll(
          `SELECT class_name, COUNT(*) as count FROM students WHERE COALESCE(status, 'active') = 'active' AND class_name IN (${placeholders}) GROUP BY class_name ORDER BY class_name`,
          ...assigned
        );

        const examPerf = await dbAll(
          `SELECT e.title, e.class_name, e.exam_type,
                  ROUND(CAST(AVG(CASE WHEN em.is_absent = 0 THEN (em.total_marks * 100.0 / NULLIF(e.max_marks + e.oral_max_marks + e.internal_max_marks, 0)) END) AS NUMERIC), 1) as avg_pct,
                  COUNT(em.id) as graded_count
           FROM exams e LEFT JOIN exam_marks em ON e.id = em.exam_id
           WHERE e.class_name IN (${placeholders})
           GROUP BY e.id ORDER BY e.id DESC LIMIT 6`,
          ...assigned
        );

        const todayTimetable = user.ref_id
          ? await dbAll(
              `SELECT tt.*, t.full_name as teacher_name FROM timetables tt LEFT JOIN teachers t ON t.id = tt.teacher_id
               WHERE (tt.teacher_id = ? OR tt.class_name IN (${placeholders})) AND tt.day_of_week = ?
               ORDER BY tt.period_no ASC`,
              user.ref_id,
              ...assigned,
              todayDay
            )
          : [];

        res.json({
          totalStudents,
          totalTeachers: 1,
          presentToday,
          absentToday,
          leaveToday,
          totalClasses: assigned.length,
          activeExams,
          newNotices,
          pendingAdmissions: 0,
          attendancePercent,
          recentLogs: [],
          classCounts,
          examPerf,
          assignedClasses: assigned,
          assignedSubjects,
          todayTimetable,
        });
        return;
      }

      const totalStudents = Number((await dbGet<{ c: number }>("SELECT COUNT(*) as c FROM students WHERE COALESCE(status, 'active') = 'active'"))?.c || 0);
      const totalTeachers =
        user.role === 'principal'
          ? Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM teachers WHERE principal_id = ? OR principal_id IS NULL', user.id))?.c || 0)
          : Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM teachers'))?.c || 0);
      const totalClasses = Number((await dbGet<{ c: number }>("SELECT COUNT(DISTINCT class_name) as c FROM students WHERE COALESCE(status, 'active') = 'active'"))?.c || 0);
      const activeExams = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM exams'))?.c || 0);
      const newNotices = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM notices'))?.c || 0);
      const pendingAdmissions = Number((await dbGet<{ c: number }>("SELECT COUNT(*) as c FROM admissions WHERE status = 'pending'"))?.c || 0);

      const attToday = (await dbGet<{
        present_count: number | null;
        absent_count: number | null;
        leave_count: number | null;
        marked_count: number;
      }>(
        `SELECT
          SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_count,
          SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_count,
          SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_count,
          COUNT(*) as marked_count
         FROM attendance WHERE date = ?`,
        today
      )) || { present_count: 0, absent_count: 0, leave_count: 0, marked_count: 0 };

      const presentToday = Number(attToday.present_count || 0);
      const absentToday = Number(attToday.absent_count || 0);
      const leaveToday = Number(attToday.leave_count || 0);
      const markedCount = Number(attToday.marked_count || 0);
      const attendancePercent = markedCount > 0 ? Math.round((presentToday / markedCount) * 100) : 0;

      const recentLogs =
        user.role === 'super_admin' ? await dbAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 8') : [];
      const classCounts = await dbAll(
        "SELECT class_name, COUNT(*) as count FROM students WHERE COALESCE(status, 'active') = 'active' GROUP BY class_name ORDER BY class_name"
      );

      const examPerf = await dbAll(
        `SELECT e.title, e.class_name, e.exam_type,
                ROUND(CAST(AVG(CASE WHEN em.is_absent = 0 THEN (em.total_marks * 100.0 / NULLIF(e.max_marks + e.oral_max_marks + e.internal_max_marks, 0)) END) AS NUMERIC), 1) as avg_pct,
                COUNT(em.id) as graded_count
         FROM exams e LEFT JOIN exam_marks em ON e.id = em.exam_id
         GROUP BY e.id ORDER BY e.id DESC LIMIT 6`
      );

      const principalsTeachers =
        user.role === 'principal'
          ? await dbAll(
              'SELECT id, emp_code, full_name, designation, assigned_classes, assigned_subjects, mobile, photo_url FROM teachers WHERE principal_id = ? OR principal_id IS NULL ORDER BY id ASC',
              user.id
            )
          : [];
      const totalTimetableSlots =
        user.role === 'principal'
          ? Number(
              (
                await dbGet<{ c: number }>(
                  'SELECT COUNT(*) as c FROM timetables tt JOIN teachers t ON t.id = tt.teacher_id WHERE t.principal_id = ? OR t.principal_id IS NULL',
                  user.id
                )
              )?.c || 0
            )
          : Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM timetables'))?.c || 0);

      res.json({
        totalStudents,
        totalTeachers,
        presentToday,
        absentToday,
        leaveToday,
        totalClasses,
        activeExams,
        newNotices,
        pendingAdmissions,
        attendancePercent,
        recentLogs,
        classCounts,
        examPerf,
        principalsTeachers,
        totalTimetableSlots,
      });
    })
  );

  // ==========================================
  // 5. STUDENTS MANAGEMENT + EXCEL BULK IMPORT
  // ==========================================
  app.get(
    '/api/students',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      if (user.role === 'parent' || user.role === 'student') {
        if (!user.ref_id) {
          res.json({ students: [], total: 0 });
          return;
        }
        const student = await dbGet(
          "SELECT * FROM students WHERE id = ? AND COALESCE(status, 'active') = 'active'",
          user.ref_id
        );
        res.json({ students: student ? [student] : [], total: student ? 1 : 0 });
        return;
      }

      const search = String(req.query.search || '').trim();
      const className = String(req.query.class_name || '').trim();
      const division = String(req.query.division || '').trim();
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(5000, Math.max(1, Number(req.query.limit || 100)));
      const offset = (page - 1) * limit;

      let where = "WHERE COALESCE(status, 'active') = 'active'";
      const params: unknown[] = [];

      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json({ students: [], total: 0, page, limit });
          return;
        }
        where += ` AND class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }

      if (search) {
        where += ' AND (full_name LIKE ? OR gr_no LIKE ? OR parent_mobile LIKE ? OR parent_name LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      }
      if (className && className !== 'सर्व') {
        where += ' AND class_name = ?';
        params.push(className);
      }
      if (division && division !== 'सर्व') {
        where += ' AND division = ?';
        params.push(division);
      }

      const total = Number((await dbGet<{ c: number }>(`SELECT COUNT(*) as c FROM students ${where}`, ...params))?.c || 0);
      const students = await dbAll(
        `SELECT * FROM students ${where} ORDER BY class_name ASC, division ASC, ${orderByRollNoExpr()} ASC, id ASC LIMIT ? OFFSET ?`,
        ...params,
        limit,
        offset
      );

      res.json({ students, total, page, limit });
    })
  );

  app.post(
    '/api/students',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const s = req.body || {};
      if (!s.gr_no || !s.full_name || !s.class_name) {
        res.status(400).json({ error: 'जनरल रजिस्टर क्रमांक (GR), विद्यार्थ्याचे पूर्ण नाव आणि इयत्ता आवश्यक आहे.' });
        return;
      }

      const dup = await dbGet('SELECT id FROM students WHERE gr_no = ?', String(s.gr_no).trim());
      if (dup) {
        res.status(409).json({ error: `GR क्रमांक "${s.gr_no}" चा विद्यार्थी आधीच नोंदवलेला आहे. दुबार नोंद अनुमत नाही.` });
        return;
      }

      const newId = await dbInsert(
        `INSERT INTO students (gr_no, roll_no, full_name, photo_url, dob, gender, blood_group, class_name, division, admission_date, parent_name, parent_mobile, address, academic_info, religion, caste, category)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        String(s.gr_no).trim(),
        String(s.roll_no || '').trim(),
        String(s.full_name).trim(),
        String(s.photo_url || '').trim(),
        normalizeDateForStorage(s.dob),
        String(s.gender || 'मुलगा'),
        String(s.blood_group || '').trim(),
        String(s.class_name).trim(),
        String(s.division || 'अ').trim(),
        normalizeDateForStorage(s.admission_date || todayDateStr()),
        String(s.parent_name || '').trim(),
        String(s.parent_mobile || '').trim(),
        String(s.address || '').trim(),
        String(s.academic_info || '').trim(),
        String(s.religion || '').trim(),
        String(s.caste || '').trim(),
        String(s.category || '').trim()
      );

      await logAudit(req.user, 'CREATE', 'student', String(newId), `${s.full_name} (${s.gr_no})`);
      const created = await dbGet('SELECT * FROM students WHERE id = ?', newId);
      res.status(201).json(created);
    })
  );

  app.put(
    '/api/students/:id',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await dbGet<{ id: number; class_name: string }>('SELECT * FROM students WHERE id = ?', id);
      if (!existing) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      const s = req.body || {};
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (assigned.length === 0 || !assigned.includes(existing.class_name)) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गातील विद्यार्थ्यांची माहिती बदलू शकता.' });
          return;
        }
        if (s.class_name && !assigned.includes(String(s.class_name).trim())) {
          res.status(403).json({ error: 'तुम्ही विद्यार्थ्याची इयत्ता तुमच्या वर्गाबाहेर बदलू शकत नाही.' });
          return;
        }
      }

      const dup = await dbGet('SELECT id FROM students WHERE gr_no = ? AND id != ?', String(s.gr_no).trim(), id);
      if (dup) {
        res.status(409).json({ error: `GR क्रमांक "${s.gr_no}" दुसऱ्या विद्यार्थ्याकडे आहे.` });
        return;
      }

      await dbRun(
        `UPDATE students SET gr_no = ?, roll_no = ?, full_name = ?, photo_url = ?, dob = ?, gender = ?, blood_group = ?, class_name = ?, division = ?, admission_date = ?, parent_name = ?, parent_mobile = ?, address = ?, academic_info = ?, religion = ?, caste = ?, category = ?, updated_at = ?
         WHERE id = ?`,
        String(s.gr_no).trim(),
        String(s.roll_no || '').trim(),
        String(s.full_name).trim(),
        String(s.photo_url || '').trim(),
        normalizeDateForStorage(s.dob),
        String(s.gender || 'मुलगा'),
        String(s.blood_group || '').trim(),
        String(s.class_name).trim(),
        String(s.division || 'अ').trim(),
        normalizeDateForStorage(s.admission_date),
        String(s.parent_name || '').trim(),
        String(s.parent_mobile || '').trim(),
        String(s.address || '').trim(),
        String(s.academic_info || '').trim(),
        String(s.religion || '').trim(),
        String(s.caste || '').trim(),
        String(s.category || '').trim(),
        nowTimestampStr(),
        id
      );

      await logAudit(req.user, 'UPDATE', 'student', id, `${s.full_name} (${s.gr_no})`);
      res.json(await dbGet('SELECT * FROM students WHERE id = ?', id));
    })
  );

  app.delete(
    '/api/students/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await dbGet<{ full_name: string; gr_no: string }>(
        'SELECT full_name, gr_no FROM students WHERE id = ?',
        id
      );
      if (!existing) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      await dbRun('DELETE FROM students WHERE id = ?', id);
      await logAudit(req.user, 'DELETE', 'student', id, `${existing.full_name} (${existing.gr_no})`);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/students/bulk',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
      const allowOverwrite = Boolean(req.body?.allowOverwrite);
      if (rows.length === 0) {
        res.status(400).json({ error: 'आयात करण्यासाठी कोणतीही माहिती आढळली नाही.' });
        return;
      }

      let inserted = 0;
      let updated = 0;
      let skipped = 0;
      const errors: string[] = [];
      const nowStr = nowTimestampStr();
      const today = todayDateStr();

      await dbTransaction(async (tx) => {
        for (let idx = 0; idx < rows.length; idx++) {
          const r = rows[idx] as Record<string, unknown>;
          const grNo = String(r.gr_no || '').trim();
          const fullName = String(r.full_name || '').trim();
          const className = String(r.class_name || '').trim();
          if (!grNo || !fullName || !className) {
            errors.push(`ओळ ${idx + 1}: GR क्रमांक, नाव किंवा इयत्ता रिकामी आहे.`);
            continue;
          }
          const existing = await tx.get<{ id: number; status?: string }>(
            'SELECT id, status FROM students WHERE gr_no = ?',
            grNo
          );
          if (existing) {
            if (allowOverwrite && (existing.status || 'active') === 'active') {
              await tx.run(
                `UPDATE students SET roll_no = ?, full_name = ?, dob = ?, gender = ?, blood_group = ?, class_name = ?, division = ?, admission_date = ?, parent_name = ?, parent_mobile = ?, address = ?, academic_info = ?, religion = ?, caste = ?, category = ?, updated_at = ?
                 WHERE id = ?`,
                String(r.roll_no || ''),
                fullName,
                normalizeDateForStorage(r.dob),
                String(r.gender || 'मुलगा'),
                String(r.blood_group || ''),
                className,
                String(r.division || 'अ'),
                normalizeDateForStorage(r.admission_date),
                String(r.parent_name || ''),
                String(r.parent_mobile || ''),
                String(r.address || ''),
                String(r.academic_info || ''),
                String(r.religion || ''),
                String(r.caste || ''),
                String(r.category || ''),
                nowStr,
                existing.id
              );
              updated++;
            } else {
              skipped++;
            }
          } else {
            await tx.run(
              `INSERT INTO students (gr_no, roll_no, full_name, dob, gender, blood_group, class_name, division, admission_date, parent_name, parent_mobile, address, academic_info, religion, caste, category)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              grNo,
              String(r.roll_no || ''),
              fullName,
              normalizeDateForStorage(r.dob),
              String(r.gender || 'मुलगा'),
              String(r.blood_group || ''),
              className,
              String(r.division || 'अ'),
              normalizeDateForStorage(r.admission_date || today),
              String(r.parent_name || ''),
              String(r.parent_mobile || ''),
              String(r.address || ''),
              String(r.academic_info || ''),
              String(r.religion || ''),
              String(r.caste || ''),
              String(r.category || '')
            );
            inserted++;
          }
        }
      });

      await logAudit(req.user, 'BULK_IMPORT', 'students', rows.length, `नवीन: ${inserted}, अद्ययावत: ${updated}, वगळलेले: ${skipped}`);
      res.json({ inserted, updated, skipped, errors });
    })
  );

  // ==========================================
  // 6. TEACHERS, TIMETABLES & USER ACCOUNTS
  // ==========================================
  app.get(
    '/api/principals',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (_req, res) => {
      res.json(
        await dbAll("SELECT id, username, full_name FROM users WHERE role = 'principal' AND active = 1 ORDER BY id ASC")
      );
    })
  );

  app.get(
    '/api/teachers',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      if (user.role === 'principal') {
        res.json(
          await dbAll('SELECT * FROM teachers WHERE principal_id = ? OR principal_id IS NULL ORDER BY id ASC', user.id)
        );
        return;
      }
      if (user.role === 'teacher') {
        res.json(user.ref_id ? await dbAll('SELECT * FROM teachers WHERE id = ?', user.ref_id) : []);
        return;
      }
      if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        const all = await dbAll<{ assigned_classes: string }>(
          'SELECT id, full_name, designation, qualification, assigned_classes, assigned_subjects, photo_url FROM teachers'
        );
        res.json(
          all.filter((t) => {
            try {
              const cls = JSON.parse(t.assigned_classes);
              return Array.isArray(cls) && cls.includes(stu.class_name);
            } catch {
              return false;
            }
          })
        );
        return;
      }
      res.json(await dbAll('SELECT * FROM teachers ORDER BY id ASC'));
    })
  );

  app.post(
    '/api/teachers',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const t = req.body || {};
      if (!t.emp_code || !t.full_name) {
        res.status(400).json({ error: 'शिक्षक कोड आणि पूर्ण नाव आवश्यक आहे.' });
        return;
      }
      const dup = await dbGet('SELECT id FROM teachers WHERE emp_code = ?', String(t.emp_code).trim());
      if (dup) {
        res.status(409).json({ error: 'हा शिक्षक कोड आधीपासून अस्तित्वात आहे.' });
        return;
      }
      const principalId =
        req.user!.role === 'principal' ? req.user!.id : t.principal_id ? Number(t.principal_id) : null;
      const newId = await dbInsert(
        `INSERT INTO teachers (emp_code, full_name, photo_url, qualification, designation, assigned_classes, assigned_subjects, mobile, email, joining_date, bio, show_on_home, principal_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        String(t.emp_code).trim(),
        String(t.full_name).trim(),
        String(t.photo_url || ''),
        String(t.qualification || ''),
        String(t.designation || 'सहशिक्षक'),
        JSON.stringify(Array.isArray(t.assigned_classes) ? t.assigned_classes : []),
        JSON.stringify(Array.isArray(t.assigned_subjects) ? t.assigned_subjects : []),
        String(t.mobile || ''),
        String(t.email || ''),
        String(t.joining_date || ''),
        String(t.bio || ''),
        t.show_on_home === false ? 0 : 1,
        principalId
      );
      await logAudit(req.user, 'CREATE', 'teacher', String(newId), t.full_name);
      res.status(201).json(await dbGet('SELECT * FROM teachers WHERE id = ?', newId));
    })
  );

  app.put(
    '/api/teachers/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await dbGet<{ id: number; principal_id: number | null }>(
        'SELECT id, principal_id FROM teachers WHERE id = ?',
        id
      );
      if (!existing) {
        res.status(404).json({ error: 'शिक्षक नोंद सापडली नाही.' });
        return;
      }
      if (!(await isTeacherUnderPrincipal(id, req.user!))) {
        res.status(403).json({ error: 'हा शिक्षक तुमच्या अखत्यारीत नाही.' });
        return;
      }
      const t = req.body || {};
      const principalId =
        req.user!.role === 'principal'
          ? existing.principal_id ?? req.user!.id
          : t.principal_id !== undefined
          ? t.principal_id
            ? Number(t.principal_id)
            : null
          : existing.principal_id;

      await dbRun(
        `UPDATE teachers SET emp_code = ?, full_name = ?, photo_url = ?, qualification = ?, designation = ?, assigned_classes = ?, assigned_subjects = ?, mobile = ?, email = ?, joining_date = ?, bio = ?, show_on_home = ?, principal_id = ? WHERE id = ?`,
        String(t.emp_code).trim(),
        String(t.full_name).trim(),
        String(t.photo_url || ''),
        String(t.qualification || ''),
        String(t.designation || 'सहशिक्षक'),
        JSON.stringify(Array.isArray(t.assigned_classes) ? t.assigned_classes : []),
        JSON.stringify(Array.isArray(t.assigned_subjects) ? t.assigned_subjects : []),
        String(t.mobile || ''),
        String(t.email || ''),
        String(t.joining_date || ''),
        String(t.bio || ''),
        t.show_on_home ? 1 : 0,
        principalId,
        id
      );
      await logAudit(req.user, 'UPDATE', 'teacher', id, t.full_name);
      res.json(await dbGet('SELECT * FROM teachers WHERE id = ?', id));
    })
  );

  app.delete(
    '/api/teachers/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      if (!(await isTeacherUnderPrincipal(id, req.user!))) {
        res.status(403).json({ error: 'हा शिक्षक तुमच्या अखत्यारीत नाही.' });
        return;
      }
      await dbRun('DELETE FROM teachers WHERE id = ?', id);
      await logAudit(req.user, 'DELETE', 'teacher', id, 'शिक्षक नोंद हटवली');
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/teachers/bulk',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
      let inserted = 0;
      let skipped = 0;
      const principalId = req.user!.role === 'principal' ? req.user!.id : null;

      await dbTransaction(async (tx) => {
        for (const r of rows) {
          const code = String(r.emp_code || '').trim();
          const name = String(r.full_name || '').trim();
          if (!code || !name) continue;
          const exists = await tx.get('SELECT id FROM teachers WHERE emp_code = ?', code);
          if (exists) {
            skipped++;
          } else {
            const classes = String(r.assigned_classes || '')
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean);
            const subjects = String(r.assigned_subjects || '')
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean);
            await tx.run(
              `INSERT INTO teachers (emp_code, full_name, qualification, designation, assigned_classes, assigned_subjects, mobile, email, joining_date, bio, show_on_home, principal_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
              code,
              name,
              String(r.qualification || ''),
              String(r.designation || 'सहशिक्षक'),
              JSON.stringify(classes),
              JSON.stringify(subjects),
              String(r.mobile || ''),
              String(r.email || ''),
              String(r.joining_date || ''),
              String(r.bio || ''),
              principalId
            );
            inserted++;
          }
        }
      });

      await logAudit(req.user, 'BULK_IMPORT', 'teachers', rows.length, `नवीन: ${inserted}, वगळलेले: ${skipped}`);
      res.json({ inserted, skipped });
    })
  );

  // Timetables Management
  app.get(
    '/api/timetables',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const teacherId = req.query.teacher_id ? Number(req.query.teacher_id) : null;
      const className = String(req.query.class_name || '').trim();

      let sql = `
        SELECT tt.*, t.full_name as teacher_name, t.emp_code
        FROM timetables tt
        JOIN teachers t ON t.id = tt.teacher_id
        WHERE 1=1
      `;
      const params: unknown[] = [];

      if (user.role === 'principal') {
        sql += ' AND (t.principal_id = ? OR t.principal_id IS NULL)';
        params.push(user.id);
      } else if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (!user.ref_id && assigned.length === 0) {
          res.json([]);
          return;
        }
        if (user.ref_id && assigned.length > 0) {
          sql += ` AND (tt.teacher_id = ? OR tt.class_name IN (${assigned.map(() => '?').join(',')}))`;
          params.push(user.ref_id, ...assigned);
        } else if (user.ref_id) {
          sql += ' AND tt.teacher_id = ?';
          params.push(user.ref_id);
        } else {
          sql += ` AND tt.class_name IN (${assigned.map(() => '?').join(',')})`;
          params.push(...assigned);
        }
      } else if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        sql += " AND tt.class_name = ? AND (tt.division = 'सर्व' OR tt.division = ?)";
        params.push(stu.class_name, stu.division);
      }

      if (teacherId) {
        sql += ' AND tt.teacher_id = ?';
        params.push(teacherId);
      }
      if (className && className !== 'सर्व') {
        sql += ' AND tt.class_name = ?';
        params.push(className);
      }

      sql += ' ORDER BY tt.period_no ASC, tt.id ASC';
      res.json(await dbAll(sql, ...params));
    })
  );

  app.post(
    '/api/timetables',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const b = req.body || {};
      const teacherId = Number(b.teacher_id || 0);
      if (!teacherId || !b.class_name || !b.day_of_week || !b.time_slot || !b.subject) {
        res.status(400).json({ error: 'शिक्षक, इयत्ता, वार, तासिका वेळ आणि विषय आवश्यक आहे.' });
        return;
      }
      if (!(await isTeacherUnderPrincipal(teacherId, req.user!))) {
        res.status(403).json({ error: 'तुम्ही फक्त तुमच्या अखत्यारीत असलेल्या शिक्षकांचे वेळापत्रक अपडेट करू शकता.' });
        return;
      }
      const newId = await dbInsert(
        `INSERT INTO timetables (teacher_id, class_name, division, day_of_week, period_no, time_slot, subject, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        teacherId,
        String(b.class_name).trim(),
        String(b.division || 'अ').trim(),
        String(b.day_of_week).trim(),
        Number(b.period_no || 1),
        String(b.time_slot).trim(),
        String(b.subject).trim(),
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'timetable', String(newId), `${b.class_name} (${b.day_of_week} - ${b.subject})`);
      res.status(201).json(
        await dbGet(
          'SELECT tt.*, t.full_name as teacher_name, t.emp_code FROM timetables tt JOIN teachers t ON t.id = tt.teacher_id WHERE tt.id = ?',
          newId
        )
      );
    })
  );

  app.put(
    '/api/timetables/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await dbGet<{ id: number; teacher_id: number }>('SELECT * FROM timetables WHERE id = ?', id);
      if (!existing) {
        res.status(404).json({ error: 'वेळापत्रक नोंद सापडली नाही.' });
        return;
      }
      const b = req.body || {};
      const targetTeacherId = Number(b.teacher_id || existing.teacher_id);
      if (
        !(await isTeacherUnderPrincipal(existing.teacher_id, req.user!)) ||
        !(await isTeacherUnderPrincipal(targetTeacherId, req.user!))
      ) {
        res.status(403).json({ error: 'तुम्ही फक्त तुमच्या अखत्यारीत असलेल्या शिक्षकांचे वेळापत्रक बदलू शकता.' });
        return;
      }
      await dbRun(
        `UPDATE timetables SET teacher_id = ?, class_name = ?, division = ?, day_of_week = ?, period_no = ?, time_slot = ?, subject = ?, updated_by = ?, updated_at = ? WHERE id = ?`,
        targetTeacherId,
        String(b.class_name).trim(),
        String(b.division || 'अ').trim(),
        String(b.day_of_week).trim(),
        Number(b.period_no || 1),
        String(b.time_slot).trim(),
        String(b.subject).trim(),
        req.user!.full_name,
        nowTimestampStr(),
        id
      );
      await logAudit(req.user, 'UPDATE', 'timetable', id, `${b.class_name} (${b.day_of_week})`);
      res.json(
        await dbGet(
          'SELECT tt.*, t.full_name as teacher_name, t.emp_code FROM timetables tt JOIN teachers t ON t.id = tt.teacher_id WHERE tt.id = ?',
          id
        )
      );
    })
  );

  app.delete(
    '/api/timetables/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await dbGet<{ id: number; teacher_id: number }>('SELECT id, teacher_id FROM timetables WHERE id = ?', id);
      if (!existing) {
        res.status(404).json({ error: 'नोंद सापडली नाही.' });
        return;
      }
      if (!(await isTeacherUnderPrincipal(existing.teacher_id, req.user!))) {
        res.status(403).json({ error: 'परवानगी नाही.' });
        return;
      }
      await dbRun('DELETE FROM timetables WHERE id = ?', id);
      await logAudit(req.user, 'DELETE', 'timetable', id, 'तासिका नोंद हटवली');
      res.json({ ok: true });
    })
  );

  // User Accounts Management (Admin / Principal)
  app.get(
    '/api/users',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      if (req.user!.role === 'principal') {
        const rows = await dbAll(
          `SELECT u.id, u.username, u.role, u.full_name, u.ref_id, u.phone, u.email, u.active, u.created_at
           FROM users u
           LEFT JOIN teachers t ON u.role = 'teacher' AND u.ref_id = t.id
           WHERE u.role != 'super_admin'
             AND (u.role != 'teacher' OR u.ref_id IS NULL OR t.principal_id IS NULL OR t.principal_id = ?)
           ORDER BY u.id DESC`,
          req.user!.id
        );
        res.json(rows);
        return;
      }
      const rows = await dbAll(
        'SELECT id, username, role, full_name, ref_id, phone, email, active, created_at FROM users ORDER BY id DESC'
      );
      res.json(rows);
    })
  );

  app.post(
    '/api/users',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const { username, password, role, full_name, ref_id, phone, email } = req.body || {};
      if (!username || !password || !role || !full_name) {
        res.status(400).json({ error: 'युजरनेम, पासवर्ड, भूमिका आणि नाव आवश्यक आहे.' });
        return;
      }
      if (String(password).length < 6) {
        res.status(400).json({ error: 'पासवर्ड किमान ६ अक्षरांचा असावा.' });
        return;
      }
      const allowedRoles: UserRole[] = ['super_admin', 'principal', 'teacher', 'parent', 'student'];
      if (!allowedRoles.includes(role as UserRole)) {
        res.status(400).json({ error: 'अवैध वापरकर्ता भूमिका (Role).' });
        return;
      }
      if (req.user!.role === 'principal' && role === 'super_admin') {
        res.status(403).json({ error: 'मुख्याध्यापक मुख्य प्रशासक खाते तयार करू शकत नाहीत.' });
        return;
      }
      if (
        req.user!.role === 'principal' &&
        role === 'teacher' &&
        ref_id &&
        !(await isTeacherUnderPrincipal(Number(ref_id), req.user!))
      ) {
        res.status(403).json({ error: 'हा शिक्षक तुमच्या अखत्यारीत नाही.' });
        return;
      }
      const exists = await dbGet('SELECT id FROM users WHERE username = ?', String(username).trim());
      if (exists) {
        res.status(409).json({ error: 'हा युजरनेम आधीच वापरला गेला आहे.' });
        return;
      }
      const newId = await dbInsert(
        'INSERT INTO users (username, password_hash, role, full_name, ref_id, phone, email, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
        String(username).trim(),
        hashPassword(String(password)),
        String(role),
        String(full_name).trim(),
        ref_id ? Number(ref_id) : null,
        String(phone || ''),
        String(email || '')
      );
      await logAudit(req.user, 'CREATE', 'user', String(newId), `${username} (${role})`);
      res.status(201).json({ id: newId, username, role, full_name, ref_id: ref_id || null, active: 1 });
    })
  );

  app.patch(
    '/api/users/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const target = await dbGet<{ id: number; role: UserRole; ref_id: number | null }>(
        'SELECT id, role, ref_id FROM users WHERE id = ?',
        id
      );
      if (!target) {
        res.status(404).json({ error: 'वापरकर्ता सापडला नाही.' });
        return;
      }
      if (req.user!.role === 'principal' && target.role === 'super_admin') {
        res.status(403).json({ error: 'परवानगी नाही.' });
        return;
      }
      if (
        req.user!.role === 'principal' &&
        target.role === 'teacher' &&
        target.ref_id &&
        !(await isTeacherUnderPrincipal(target.ref_id, req.user!))
      ) {
        res.status(403).json({ error: 'हा शिक्षक तुमच्या अखत्यारीत नाही.' });
        return;
      }
      const { active, password, full_name, ref_id } = req.body || {};
      if (
        req.user!.role === 'principal' &&
        target.role === 'teacher' &&
        ref_id &&
        !(await isTeacherUnderPrincipal(Number(ref_id), req.user!))
      ) {
        res.status(403).json({ error: 'निवडलेला शिक्षक तुमच्या अखत्यारीत नाही.' });
        return;
      }
      if (typeof active === 'boolean' || typeof active === 'number') {
        await dbRun('UPDATE users SET active = ? WHERE id = ?', active ? 1 : 0, id);
      }
      if (password && String(password).length >= 6) {
        await dbRun('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(String(password)), id);
      }
      if (full_name) {
        await dbRun('UPDATE users SET full_name = ? WHERE id = ?', String(full_name).trim(), id);
      }
      if (ref_id !== undefined) {
        await dbRun('UPDATE users SET ref_id = ? WHERE id = ?', ref_id ? Number(ref_id) : null, id);
      }
      await logAudit(req.user, 'UPDATE', 'user', id, 'वापरकर्ता खाते अद्ययावत केले');
      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/users/:id',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      if (id === req.user!.id) {
        res.status(400).json({ error: 'तुम्ही स्वतःचे खाते हटवू शकत नाही.' });
        return;
      }
      await dbRun('DELETE FROM users WHERE id = ?', id);
      await logAudit(req.user, 'DELETE', 'user', id, 'वापरकर्ता खाते हटवले');
      res.json({ ok: true });
    })
  );

  // ==========================================
  // 7. DIGITAL ATTENDANCE SYSTEM
  // ==========================================
  app.get(
    '/api/attendance',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const date = String(req.query.date || todayDateStr());
      const className = String(req.query.class_name || '').trim();
      const division = String(req.query.division || '').trim();

      if (user.role === 'parent' || user.role === 'student') {
        if (!user.ref_id) {
          res.json([]);
          return;
        }
        const rows = await dbAll('SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC LIMIT 60', user.ref_id);
        res.json(rows);
        return;
      }

      let sql = `
        SELECT s.id as student_id, s.gr_no, s.roll_no, s.full_name, s.class_name, s.division, s.parent_mobile, s.parent_name,
               a.id as attendance_id, COALESCE(a.status, 'unmarked') as status, a.marked_by, a.updated_at
        FROM students s
        LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
        WHERE COALESCE(s.status, 'active') = 'active'
      `;
      const params: unknown[] = [date];
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        sql += ` AND s.class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }
      if (className && className !== 'सर्व') {
        sql += ' AND s.class_name = ?';
        params.push(className);
      }
      if (division && division !== 'सर्व') {
        sql += ' AND s.division = ?';
        params.push(division);
      }
      sql += ` ORDER BY s.class_name ASC, s.division ASC, ${orderByRollNoExpr('s')} ASC, s.id ASC`;
      res.json(await dbAll(sql, ...params));
    })
  );

  app.post(
    '/api/attendance/bulk',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const date = String(req.body?.date || todayDateStr());
      const reason = String(req.body?.reason || '').trim();
      const records = Array.isArray(req.body?.records) ? req.body.records : [];

      if (records.length === 0) {
        res.status(400).json({ error: 'हजेरी नोंदी रिकाम्या आहेत.' });
        return;
      }

      const assigned = user.role === 'teacher' ? await getTeacherAssignedClasses(user) : [];
      if (user.role === 'teacher' && assigned.length === 0) {
        res.status(403).json({ error: 'तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही.' });
        return;
      }

      const nowStr = nowTimestampStr();
      await dbTransaction(async (tx) => {
        for (const r of records) {
          const studentId = Number(r.student_id);
          const status = String(r.status);
          if (!['present', 'absent', 'leave'].includes(status)) continue;

          const stu = await tx.get<{ id: number; full_name: string; class_name: string; division: string }>(
            "SELECT id, full_name, class_name, division FROM students WHERE id = ? AND COALESCE(status, 'active') = 'active'",
            studentId
          );
          if (!stu) continue;
          if (user.role === 'teacher' && !assigned.includes(stu.class_name)) continue;

          const existing = await tx.get<{ id: number; status: string }>(
            'SELECT id, status FROM attendance WHERE student_id = ? AND date = ?',
            studentId,
            date
          );
          if (existing) {
            if (existing.status !== status) {
              await tx.run(
                'UPDATE attendance SET status = ?, marked_by = ?, updated_at = ? WHERE id = ?',
                status,
                user.full_name,
                nowStr,
                existing.id
              );
              await tx.run(
                'INSERT INTO attendance_logs (attendance_id, student_id, student_name, date, old_status, new_status, changed_by, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                existing.id,
                studentId,
                stu.full_name,
                date,
                existing.status,
                status,
                user.full_name,
                reason
              );
            }
          } else {
            const attId = await tx.insert(
              'INSERT INTO attendance (student_id, date, class_name, division, status, marked_by) VALUES (?, ?, ?, ?, ?, ?)',
              studentId,
              date,
              stu.class_name,
              stu.division,
              status,
              user.full_name
            );
            await tx.run(
              'INSERT INTO attendance_logs (attendance_id, student_id, student_name, date, old_status, new_status, changed_by, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              attId,
              studentId,
              stu.full_name,
              date,
              '',
              status,
              user.full_name,
              'प्रथम नोंद'
            );
          }
        }
      });

      await logAudit(user, 'ATTENDANCE', 'attendance', date, `${records.length} विद्यार्थ्यांची हजेरी जतन केली`);
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/attendance/monthly',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const month = String(req.query.month || new Date().toISOString().slice(0, 7));
      const className = String(req.query.class_name || '').trim();
      const division = String(req.query.division || '').trim();

      if (user.role === 'parent' || user.role === 'student') {
        if (!user.ref_id) {
          res.json([]);
          return;
        }
        const rows = await dbAll(
          'SELECT date, status, marked_by FROM attendance WHERE student_id = ? AND substr(date, 1, 7) = ? ORDER BY date ASC',
          user.ref_id,
          month
        );
        res.json(rows);
        return;
      }

      let sql = `
        SELECT s.id as student_id, s.gr_no, s.roll_no, s.full_name, s.class_name, s.division,
               COUNT(a.id) as total_days,
               SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
               SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
               SUM(CASE WHEN a.status = 'leave' THEN 1 ELSE 0 END) as leave_days
        FROM students s
        LEFT JOIN attendance a ON a.student_id = s.id AND substr(a.date, 1, 7) = ?
        WHERE COALESCE(s.status, 'active') = 'active'
      `;
      const params: unknown[] = [month];
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        sql += ` AND s.class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }
      if (className && className !== 'सर्व') {
        sql += ' AND s.class_name = ?';
        params.push(className);
      }
      if (division && division !== 'सर्व') {
        sql += ' AND s.division = ?';
        params.push(division);
      }
      sql += ` GROUP BY s.id ORDER BY s.class_name ASC, s.division ASC, ${orderByRollNoExpr('s')} ASC`;
      res.json(await dbAll(sql, ...params));
    })
  );

  app.get(
    '/api/attendance/logs',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const user = req.user!;
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            `SELECT al.* FROM attendance_logs al JOIN students s ON s.id = al.student_id
             WHERE s.class_name IN (${assigned.map(() => '?').join(',')}) ORDER BY al.id DESC LIMIT 150`,
            ...assigned
          )
        );
        return;
      }
      res.json(await dbAll('SELECT * FROM attendance_logs ORDER BY id DESC LIMIT 150'));
    })
  );

  // ==========================================
  // 8. PAT & REGULAR EXAMS / MARKS / REPORT CARDS
  // ==========================================
  app.get(
    '/api/exams',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const className = String(req.query.class_name || '').trim();
      const examType = String(req.query.exam_type || '').trim();
      let sql = 'SELECT * FROM exams WHERE 1=1';
      const params: unknown[] = [];

      if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        sql += ' AND class_name = ?';
        params.push(stu.class_name);
      } else if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        sql += ` AND class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      }

      if (className && className !== 'सर्व') {
        sql += ' AND class_name = ?';
        params.push(className);
      }
      if (examType && examType !== 'सर्व') {
        sql += ' AND exam_type = ?';
        params.push(examType);
      }
      sql += ' ORDER BY exam_date DESC, id DESC';
      res.json(await dbAll(sql, ...params));
    })
  );

  app.post(
    '/api/exams',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const e = req.body || {};
      if (!e.title || !e.class_name || !e.subject) {
        res.status(400).json({ error: 'परीक्षेचे नाव, इयत्ता आणि विषय आवश्यक आहे.' });
        return;
      }
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(String(e.class_name).trim())) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गासाठी परीक्षा तयार करू शकता.' });
          return;
        }
      }
      const newId = await dbInsert(
        `INSERT INTO exams (title, exam_type, class_name, subject, max_marks, oral_max_marks, internal_max_marks, exam_date, academic_year, schedule_note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        String(e.title).trim(),
        String(e.exam_type || 'PAT-1'),
        String(e.class_name).trim(),
        String(e.subject).trim(),
        Number(e.max_marks ?? 40),
        Number(e.oral_max_marks ?? 10),
        Number(e.internal_max_marks ?? 0),
        String(e.exam_date || todayDateStr()),
        String(e.academic_year || '2026-27'),
        String(e.schedule_note || ''),
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'exam', String(newId), `${e.title} (${e.class_name})`);
      res.status(201).json(await dbGet('SELECT * FROM exams WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/exams/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      await dbRun('DELETE FROM exams WHERE id = ?', id);
      await logAudit(req.user, 'DELETE', 'exam', id, 'परीक्षा हटवली');
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/exams/:id/marks',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const examId = Number(req.params.id);
      const exam = await dbGet<{
        id: number;
        title: string;
        exam_type: string;
        class_name: string;
        subject: string;
        max_marks: number;
        oral_max_marks: number;
        internal_max_marks: number;
      }>('SELECT * FROM exams WHERE id = ?', examId);
      if (!exam) {
        res.status(404).json({ error: 'परीक्षा सापडली नाही.' });
        return;
      }

      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (!assigned.includes(exam.class_name)) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गाचे गुण पाहू शकता.' });
          return;
        }
      }

      if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu || exam.class_name !== stu.class_name) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या स्वतःच्या वर्गाचे गुण पाहू शकता.' });
          return;
        }
        const rows = await dbAll(
          `SELECT s.id as student_id, s.gr_no, s.roll_no, s.full_name, s.class_name, s.division,
                  COALESCE(m.written_marks, 0) as written_marks,
                  COALESCE(m.oral_marks, 0) as oral_marks,
                  COALESCE(m.internal_marks, 0) as internal_marks,
                  COALESCE(m.total_marks, 0) as total_marks,
                  COALESCE(m.is_absent, 0) as is_absent,
                  COALESCE(m.remarks, '') as remarks
           FROM students s LEFT JOIN exam_marks m ON m.student_id = s.id AND m.exam_id = ?
           WHERE s.id = ?`,
          examId,
          user.ref_id
        );
        res.json({ exam, rows });
        return;
      }

      const rows = await dbAll(
        `SELECT s.id as student_id, s.gr_no, s.roll_no, s.full_name, s.class_name, s.division,
                COALESCE(m.written_marks, 0) as written_marks,
                COALESCE(m.oral_marks, 0) as oral_marks,
                COALESCE(m.internal_marks, 0) as internal_marks,
                COALESCE(m.total_marks, 0) as total_marks,
                COALESCE(m.is_absent, 0) as is_absent,
                COALESCE(m.remarks, '') as remarks
         FROM students s
         LEFT JOIN exam_marks m ON m.student_id = s.id AND m.exam_id = ?
         WHERE s.class_name = ? AND COALESCE(s.status, 'active') = 'active'
         ORDER BY s.division ASC, ${orderByRollNoExpr('s')} ASC, s.id ASC`,
        examId,
        exam.class_name
      );

      res.json({ exam, rows });
    })
  );

  app.post(
    '/api/exams/:id/marks',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const examId = Number(req.params.id);
      const exam = await dbGet<{
        id: number;
        class_name: string;
        max_marks: number;
        oral_max_marks: number;
        internal_max_marks: number;
      }>('SELECT * FROM exams WHERE id = ?', examId);
      if (!exam) {
        res.status(404).json({ error: 'परीक्षा सापडली नाही.' });
        return;
      }

      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(exam.class_name)) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गाचे गुण नोंदवू शकता.' });
          return;
        }
      }

      const marks = Array.isArray(req.body?.marks) ? req.body.marks : [];
      const nowStr = nowTimestampStr();

      await dbTransaction(async (tx) => {
        for (const m of marks) {
          let studentRow: { id: number; class_name: string } | undefined;
          if (m.student_id) {
            studentRow = await tx.get<{ id: number; class_name: string }>(
              "SELECT id, class_name FROM students WHERE id = ? AND COALESCE(status, 'active') = 'active'",
              Number(m.student_id)
            );
          } else if (m.gr_no) {
            studentRow = await tx.get<{ id: number; class_name: string }>(
              "SELECT id, class_name FROM students WHERE gr_no = ? AND COALESCE(status, 'active') = 'active'",
              String(m.gr_no).trim()
            );
          }
          if (!studentRow || studentRow.class_name !== exam.class_name) continue;

          const isAbsent = m.is_absent ? 1 : 0;
          const written = isAbsent ? 0 : Math.min(exam.max_marks, Math.max(0, Number(m.written_marks || 0)));
          const oral = isAbsent ? 0 : Math.min(exam.oral_max_marks, Math.max(0, Number(m.oral_marks || 0)));
          const internal = isAbsent ? 0 : Math.min(exam.internal_max_marks, Math.max(0, Number(m.internal_marks || 0)));
          const total = written + oral + internal;

          await tx.run(
            `INSERT INTO exam_marks (exam_id, student_id, written_marks, oral_marks, internal_marks, total_marks, is_absent, remarks, updated_by, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(exam_id, student_id) DO UPDATE SET
               written_marks = excluded.written_marks,
               oral_marks = excluded.oral_marks,
               internal_marks = excluded.internal_marks,
               total_marks = excluded.total_marks,
               is_absent = excluded.is_absent,
               remarks = excluded.remarks,
               updated_by = excluded.updated_by,
               updated_at = excluded.updated_at`,
            examId,
            studentRow.id,
            written,
            oral,
            internal,
            total,
            isAbsent,
            String(m.remarks || ''),
            req.user!.full_name,
            nowStr
          );
        }
      });

      await logAudit(req.user, 'UPDATE', 'exam_marks', examId, `${marks.length} विद्यार्थ्यांचे गुण जतन केले`);
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/reports/student/:studentId',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const studentId = Number(req.params.studentId);
      if ((user.role === 'parent' || user.role === 'student') && user.ref_id !== studentId) {
        res.status(403).json({ error: 'तुम्ही फक्त तुमच्या स्वतःच्या पाल्याचा अहवाल पाहू शकता.' });
        return;
      }

      const student = await dbGet<{ id: number; class_name: string; [key: string]: unknown }>(
        'SELECT * FROM students WHERE id = ?',
        studentId
      );
      if (!student) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (!assigned.includes(student.class_name)) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गातील विद्यार्थ्यांचा अहवाल पाहू शकता.' });
          return;
        }
      }

      const marks = await dbAll<{
        grand_max: number;
        total_marks: number;
        is_absent: number;
        [key: string]: unknown;
      }>(
        `SELECT e.id as exam_id, e.title, e.exam_type, e.subject, e.exam_date,
                e.max_marks, e.oral_max_marks, e.internal_max_marks,
                (e.max_marks + e.oral_max_marks + e.internal_max_marks) as grand_max,
                m.written_marks, m.oral_marks, m.internal_marks, m.total_marks, m.is_absent, m.remarks
         FROM exam_marks m
         JOIN exams e ON e.id = m.exam_id
         WHERE m.student_id = ?
         ORDER BY e.exam_date ASC, e.id ASC`,
        studentId
      );

      const enriched = marks.map((m) => {
        const grandMax = Number(m.grand_max || 0);
        const totalMarks = Number(m.total_marks || 0);
        const isAbsent = Number(m.is_absent || 0) === 1;
        const pct = grandMax > 0 && !isAbsent ? Math.round((totalMarks / grandMax) * 1000) / 10 : 0;
        return {
          ...m,
          percentage: pct,
          grade: isAbsent ? 'अनुपस्थित' : calculateGrade(pct),
          passed: !isAbsent && pct >= 35,
        };
      });

      const att = await dbGet(
        `SELECT COUNT(*) as total_days,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_days
         FROM attendance WHERE student_id = ?`,
        studentId
      );

      res.json({ student, marks: enriched, attendance: att });
    })
  );

  app.get(
    '/api/reports/bonafide/:studentId',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const studentId = Number(req.params.studentId);
      const student = await dbGet<{ id: number; full_name: string; gr_no: string; class_name: string; status?: string }>(
        'SELECT * FROM students WHERE id = ?',
        studentId
      );
      if (!student) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      if ((student.status || 'active') !== 'active') {
        res.status(400).json({ error: 'या विद्यार्थ्याला शाळा सोडण्याचा दाखला जारी केलेला आहे.' });
        return;
      }
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0 || !assigned.includes(student.class_name)) {
          res.status(403).json({
            error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गातील विद्यार्थ्याचे बोनाफाईड प्रमाणपत्र तयार करू शकता.',
          });
          return;
        }
      }
      const settings = await getSettingsObject();
      await logAudit(user, 'BONAFIDE', 'student', student.id, `${student.full_name} (${student.gr_no}) बोनाफाईड प्रमाणपत्र`);
      res.json({ student, settings });
    })
  );

  // ==========================================
  // 8B. SCHOOL LEAVING CERTIFICATES (ADMIN & HM ONLY)
  // ==========================================
  app.get(
    '/api/leaving-certificates',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const search = String(req.query.search || '').trim();
      let sql = 'SELECT * FROM leaving_certificates WHERE 1=1';
      const params: unknown[] = [];
      if (search) {
        sql += ' AND (student_full_name LIKE ? OR gr_no LIKE ? OR lc_no LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      sql += ' ORDER BY id DESC';
      res.json(await dbAll(sql, ...params));
    })
  );

  app.get(
    '/api/leaving-certificates/student/:studentId',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const studentId = Number(req.params.studentId);
      const student = await dbGet<{ id: number; gr_no: string; status?: string }>(
        'SELECT * FROM students WHERE id = ?',
        studentId
      );
      if (!student) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      const settings = await getSettingsObject();
      const existingLc = await dbGet('SELECT * FROM leaving_certificates WHERE student_id = ? ORDER BY id DESC LIMIT 1', studentId);
      const totalIssued = Number((await dbGet<{ c: number }>('SELECT COUNT(*) as c FROM leaving_certificates'))?.c || 0);
      const year = getTodayISTInfo().year;
      const suggestedLcNo = `LC/${year}/${String(totalIssued + 1).padStart(3, '0')}`;
      res.json({ student, settings, existingLc: existingLc || null, suggestedLcNo });
    })
  );

  app.post(
    '/api/leaving-certificates',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const studentId = Number(body.student_id);
      const lcNo = String(body.lc_no || '').trim();
      const leavingDate = normalizeDateForStorage(body.leaving_date) || todayDateStr();
      const issueDate = normalizeDateForStorage(body.issue_date) || todayDateStr();
      const reasonForLeaving = String(body.reason_for_leaving || '').trim();

      if (!studentId || !lcNo || !reasonForLeaving) {
        res.status(400).json({ error: 'विद्यार्थी, दाखला क्रमांक आणि शाळा सोडण्याचे कारण आवश्यक आहे.' });
        return;
      }

      const student = await dbGet<{
        id: number;
        gr_no: string;
        full_name: string;
        parent_name: string;
        dob: string;
        class_name: string;
        admission_date: string;
        photo_url: string;
        religion?: string;
        caste?: string;
        category?: string;
        status?: string;
      }>('SELECT * FROM students WHERE id = ?', studentId);

      if (!student) {
        res.status(404).json({ error: 'विद्यार्थी सापडला नाही.' });
        return;
      }
      if ((student.status || 'active') !== 'active') {
        res.status(409).json({ error: 'या विद्यार्थ्याचा शाळा सोडण्याचा दाखला आधीच जारी केलेला आहे.' });
        return;
      }

      const dupLc = await dbGet<{ id: number }>('SELECT id FROM leaving_certificates WHERE lc_no = ?', lcNo);
      if (dupLc) {
        res.status(409).json({ error: `दाखला क्रमांक "${lcNo}" आधीच वापरलेला आहे. कृपया दुसरा क्रमांक द्या.` });
        return;
      }

      const studentFullName = String(body.student_full_name || student.full_name).trim();
      const nowStr = nowTimestampStr();
      let newLcId = 0;

      await dbTransaction(async (tx) => {
        newLcId = await tx.insert(
          `INSERT INTO leaving_certificates (
            lc_no, student_id, gr_no, student_full_name, mother_name, father_or_parent_name,
            student_uid, aadhar_no, nationality, mother_tongue, religion, caste, sub_caste, category,
            birth_place, dob, dob_words, previous_school, admission_date, admission_class,
            progress, conduct, leaving_date, studying_class, studying_since, reason_for_leaving,
            remarks, issue_date, photo_url, issued_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          lcNo,
          studentId,
          String(body.gr_no || student.gr_no).trim(),
          studentFullName,
          String(body.mother_name || '').trim(),
          String(body.father_or_parent_name || student.parent_name || '').trim(),
          String(body.student_uid || '').trim(),
          String(body.aadhar_no || '').trim(),
          String(body.nationality || 'भारतीय').trim(),
          String(body.mother_tongue || 'मराठी').trim(),
          String(body.religion ?? student.religion ?? '').trim(),
          String(body.caste ?? student.caste ?? '').trim(),
          String(body.sub_caste || '').trim(),
          String(body.category ?? student.category ?? '').trim(),
          String(body.birth_place || '').trim(),
          normalizeDateForStorage(body.dob || student.dob),
          String(body.dob_words || '').trim(),
          String(body.previous_school || '').trim(),
          normalizeDateForStorage(body.admission_date || student.admission_date),
          String(body.admission_class || '').trim(),
          String(body.progress || 'समाधानकारक').trim(),
          String(body.conduct || 'उत्तम').trim(),
          leavingDate,
          String(body.studying_class || student.class_name).trim(),
          String(body.studying_since || '').trim(),
          reasonForLeaving,
          String(body.remarks || '').trim(),
          issueDate,
          String(body.photo_url || student.photo_url || '').trim(),
          req.user!.full_name,
          nowStr
        );

        await tx.run(
          "UPDATE students SET status = 'left', left_date = ?, updated_at = ? WHERE id = ?",
          leavingDate,
          nowStr,
          studentId
        );

        await tx.run(
          "UPDATE users SET active = 0 WHERE ref_id = ? AND role IN ('parent', 'student')",
          studentId
        );
      });

      const certificate = await dbGet('SELECT * FROM leaving_certificates WHERE id = ?', newLcId);
      const settings = await getSettingsObject();
      await logAudit(
        req.user,
        'ISSUE_LC',
        'leaving_certificate',
        lcNo,
        `${studentFullName} (GR: ${student.gr_no}) — शाळा सोडण्याचा दाखला जारी (दिनांक: ${leavingDate}) व हजेरीपटातून नाव कमी`
      );
      res.status(201).json({ certificate, settings });
    })
  );

  app.get(
    '/api/leaving-certificates/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const certificate = await dbGet('SELECT * FROM leaving_certificates WHERE id = ?', id);
      if (!certificate) {
        res.status(404).json({ error: 'शाळा सोडण्याचा दाखला सापडला नाही.' });
        return;
      }
      const settings = await getSettingsObject();
      res.json({ certificate, settings });
    })
  );

  // ==========================================
  // 9. HOMEWORK, STUDY MATERIALS, LIBRARY, MCQ ADMIN
  // ==========================================
  app.get(
    '/api/homework',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const className = String(req.query.class_name || '').trim();
      if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            "SELECT * FROM homework WHERE class_name = ? AND (division = 'सर्व' OR division = ?) ORDER BY id DESC",
            stu.class_name,
            stu.division
          )
        );
        return;
      }
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        if (className && className !== 'सर्व') {
          if (!assigned.includes(className)) {
            res.json([]);
            return;
          }
          res.json(await dbAll('SELECT * FROM homework WHERE class_name = ? ORDER BY id DESC', className));
          return;
        }
        res.json(
          await dbAll(
            `SELECT * FROM homework WHERE class_name IN (${assigned.map(() => '?').join(',')}) ORDER BY id DESC`,
            ...assigned
          )
        );
        return;
      }
      if (className && className !== 'सर्व') {
        res.json(await dbAll('SELECT * FROM homework WHERE class_name = ? ORDER BY id DESC', className));
      } else {
        res.json(await dbAll('SELECT * FROM homework ORDER BY id DESC'));
      }
    })
  );

  app.post(
    '/api/homework',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const h = req.body || {};
      if (!h.class_name || !h.subject || !h.title) {
        res.status(400).json({ error: 'इयत्ता, विषय आणि गृहपाठाचे शीर्षक आवश्यक आहे.' });
        return;
      }
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(String(h.class_name).trim())) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गासाठी गृहपाठ देऊ शकता.' });
          return;
        }
      }
      const newId = await dbInsert(
        'INSERT INTO homework (class_name, division, subject, title, description, due_date, teacher_id, teacher_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        String(h.class_name),
        String(h.division || 'सर्व'),
        String(h.subject),
        String(h.title).trim(),
        String(h.description || '').trim(),
        String(h.due_date || ''),
        req.user!.ref_id || req.user!.id,
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'homework', String(newId), h.title);
      res.status(201).json(await dbGet('SELECT * FROM homework WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/homework/:id',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      if (req.user!.role === 'teacher') {
        const row = await dbGet<{ class_name: string }>('SELECT class_name FROM homework WHERE id = ?', id);
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!row || !assigned.includes(row.class_name)) {
          res.status(403).json({ error: 'परवानगी नाही.' });
          return;
        }
      }
      await dbRun('DELETE FROM homework WHERE id = ?', id);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/materials',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const m = req.body || {};
      if (!m.title || !m.class_name || !m.subject) {
        res.status(400).json({ error: 'शीर्षक, इयत्ता आणि विषय आवश्यक आहे.' });
        return;
      }
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(String(m.class_name).trim())) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गासाठी अभ्यास साहित्य जोडू शकता.' });
          return;
        }
      }
      const newId = await dbInsert(
        `INSERT INTO study_materials (title, class_name, subject, chapter, material_type, url_or_file, description, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        String(m.title).trim(),
        String(m.class_name),
        String(m.subject),
        String(m.chapter || ''),
        String(m.material_type || 'notes'),
        String(m.url_or_file || ''),
        String(m.description || ''),
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'study_material', String(newId), m.title);
      res.status(201).json(await dbGet('SELECT * FROM study_materials WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/materials/:id',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      if (req.user!.role === 'teacher') {
        const row = await dbGet<{ class_name: string }>('SELECT class_name FROM study_materials WHERE id = ?', id);
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!row || !assigned.includes(row.class_name)) {
          res.status(403).json({ error: 'परवानगी नाही.' });
          return;
        }
      }
      await dbRun('DELETE FROM study_materials WHERE id = ?', id);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/library',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const b = req.body || {};
      if (!b.title) {
        res.status(400).json({ error: 'पुस्तकाचे नाव आवश्यक आहे.' });
        return;
      }
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(String(b.class_name || '').trim())) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गासाठी पुस्तक जोडू शकता.' });
          return;
        }
      }
      const newId = await dbInsert(
        'INSERT INTO library_books (title, author, subject, class_name, category, file_url, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        String(b.title).trim(),
        String(b.author || ''),
        String(b.subject || ''),
        String(b.class_name || 'सर्व'),
        String(b.category || 'पाठ्यपुस्तक'),
        String(b.file_url || ''),
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'library_book', String(newId), b.title);
      res.status(201).json(await dbGet('SELECT * FROM library_books WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/library/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      await dbRun('DELETE FROM library_books WHERE id = ?', Number(req.params.id));
      res.json({ ok: true });
    })
  );

  // MCQ Admin Routes
  app.get(
    '/api/mcq/quizzes',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      let where = 'WHERE 1=1';
      const params: unknown[] = [];
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        where += ` AND q.class_name IN (${assigned.map(() => '?').join(',')})`;
        params.push(...assigned);
      } else if (user.role === 'parent' || user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        where += ' AND q.class_name = ? AND q.is_published = 1';
        params.push(stu.class_name);
      }
      const quizzes = await dbAll(
        `SELECT q.*, (SELECT COUNT(*) FROM mcq_questions mq WHERE mq.quiz_id = q.id) as question_count,
                (SELECT COUNT(*) FROM mcq_attempts ma WHERE ma.quiz_id = q.id) as attempt_count
         FROM mcq_quizzes q ${where} ORDER BY q.id DESC`,
        ...params
      );
      res.json(quizzes);
    })
  );

  app.post(
    '/api/mcq/quizzes',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const q = req.body || {};
      if (!q.title || !q.class_name || !q.subject) {
        res.status(400).json({ error: 'चाचणीचे नाव, इयत्ता आणि विषय आवश्यक आहे.' });
        return;
      }
      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!assigned.includes(String(q.class_name).trim())) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गासाठी MCQ चाचणी तयार करू शकता.' });
          return;
        }
      }
      const newId = await dbInsert(
        `INSERT INTO mcq_quizzes (title, class_name, subject, duration_minutes, shuffle_questions, shuffle_options, is_published, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        String(q.title).trim(),
        String(q.class_name),
        String(q.subject),
        Number(q.duration_minutes || 15),
        q.shuffle_questions === false ? 0 : 1,
        q.shuffle_options === false ? 0 : 1,
        q.is_published === false ? 0 : 1,
        req.user!.full_name
      );
      res.status(201).json(await dbGet('SELECT * FROM mcq_quizzes WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/mcq/quizzes/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      await dbRun('DELETE FROM mcq_quizzes WHERE id = ?', Number(req.params.id));
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/mcq/quizzes/:id/questions',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const quizId = Number(req.params.id);
      if (req.user!.role === 'teacher') {
        const q = await dbGet<{ class_name: string }>('SELECT class_name FROM mcq_quizzes WHERE id = ?', quizId);
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!q || !assigned.includes(q.class_name)) {
          res.status(403).json({ error: 'परवानगी नाही.' });
          return;
        }
      }
      res.json(await dbAll('SELECT * FROM mcq_questions WHERE quiz_id = ? ORDER BY id ASC', quizId));
    })
  );

  app.post(
    '/api/mcq/quizzes/:id/questions',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const quizId = Number(req.params.id);
      if (req.user!.role === 'teacher') {
        const q = await dbGet<{ class_name: string }>('SELECT class_name FROM mcq_quizzes WHERE id = ?', quizId);
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (!q || !assigned.includes(q.class_name)) {
          res.status(403).json({ error: 'तुम्ही फक्त तुमच्या नियुक्त वर्गातील चाचणीत प्रश्न जोडू शकता.' });
          return;
        }
      }
      const items = Array.isArray(req.body?.questions) ? req.body.questions : [req.body];
      let added = 0;
      await dbTransaction(async (tx) => {
        for (const item of items) {
          if (!item?.question_text || !item?.option_a || !item?.option_b || !item?.option_c || !item?.option_d) continue;
          const correct = ['A', 'B', 'C', 'D'].includes(String(item.correct_option).toUpperCase())
            ? String(item.correct_option).toUpperCase()
            : 'A';
          await tx.run(
            `INSERT INTO mcq_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            quizId,
            String(item.question_text).trim(),
            String(item.option_a).trim(),
            String(item.option_b).trim(),
            String(item.option_c).trim(),
            String(item.option_d).trim(),
            correct,
            String(item.explanation || '').trim()
          );
          added++;
        }
      });
      res.status(201).json({ added });
    })
  );

  app.get(
    '/api/mcq/attempts',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.user!;
      if ((user.role === 'parent' || user.role === 'student') && user.ref_id) {
        res.json(
          await dbAll(
            `SELECT a.*, q.title as quiz_title, q.subject FROM mcq_attempts a
             JOIN mcq_quizzes q ON q.id = a.quiz_id WHERE a.student_id = ? ORDER BY a.id DESC`,
            user.ref_id
          )
        );
        return;
      }
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            `SELECT a.*, q.title as quiz_title, q.subject FROM mcq_attempts a
             JOIN mcq_quizzes q ON q.id = a.quiz_id
             WHERE q.class_name IN (${assigned.map(() => '?').join(',')}) ORDER BY a.id DESC LIMIT 200`,
            ...assigned
          )
        );
        return;
      }
      res.json(
        await dbAll(
          `SELECT a.*, q.title as quiz_title, q.subject FROM mcq_attempts a
           JOIN mcq_quizzes q ON q.id = a.quiz_id ORDER BY a.id DESC LIMIT 200`
        )
      );
    })
  );

  // ==========================================
  // 10. NOTICES, GALLERY, ADMISSIONS ADMIN
  // ==========================================
  app.get(
    '/api/notices',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const user = req.user;
      if (!user) {
        res.json(
          await dbAll(
            "SELECT * FROM notices WHERE target_audience IN ('all', 'parents', 'students') ORDER BY is_important DESC, notice_date DESC, id DESC"
          )
        );
        return;
      }
      if (user.role === 'parent') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            "SELECT * FROM notices WHERE (target_class = 'सर्व' OR target_class = ?) AND target_audience IN ('all', 'parents') ORDER BY is_important DESC, notice_date DESC, id DESC",
            stu.class_name
          )
        );
        return;
      }
      if (user.role === 'student') {
        const stu = await getStudentInfo(user);
        if (!stu) {
          res.json([]);
          return;
        }
        res.json(
          await dbAll(
            "SELECT * FROM notices WHERE (target_class = 'सर्व' OR target_class = ?) AND target_audience IN ('all', 'students') ORDER BY is_important DESC, notice_date DESC, id DESC",
            stu.class_name
          )
        );
        return;
      }
      if (user.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(user);
        if (assigned.length === 0) {
          res.json(
            await dbAll("SELECT * FROM notices WHERE target_class = 'सर्व' ORDER BY is_important DESC, notice_date DESC, id DESC")
          );
          return;
        }
        res.json(
          await dbAll(
            `SELECT * FROM notices WHERE (target_class = 'सर्व' OR target_class IN (${assigned.map(() => '?').join(',')})) ORDER BY is_important DESC, notice_date DESC, id DESC`,
            ...assigned
          )
        );
        return;
      }
      res.json(await dbAll('SELECT * FROM notices ORDER BY is_important DESC, notice_date DESC, id DESC'));
    })
  );

  app.post(
    '/api/notices',
    requireAuth,
    requireRole('super_admin', 'principal', 'teacher'),
    asyncHandler(async (req, res) => {
      const n = req.body || {};
      if (!n.title || !n.content) {
        res.status(400).json({ error: 'सूचनेचे शीर्षक आणि मजकूर आवश्यक आहे.' });
        return;
      }
      const targetClass = String(n.target_class || 'सर्व').trim();
      const targetAudience = String(n.target_audience || 'all').trim();

      if (req.user!.role === 'teacher') {
        const assigned = await getTeacherAssignedClasses(req.user!);
        if (assigned.length === 0 || !assigned.includes(targetClass)) {
          res.status(403).json({ error: 'वर्गशिक्षक फक्त त्यांना नेमलेल्या वर्गासाठीच सूचना प्रसिद्ध करू शकतात.' });
          return;
        }
        if (!['parents', 'students'].includes(targetAudience)) {
          res.status(403).json({ error: 'वर्गशिक्षक फक्त आपल्या वर्गातील पालक किंवा विद्यार्थ्यांना सूचना पाठवू शकतात.' });
          return;
        }
      }

      const newId = await dbInsert(
        `INSERT INTO notices (title, notice_date, expiry_date, content, target_class, target_audience, is_important, attachment_url, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        String(n.title).trim(),
        String(n.notice_date || todayDateStr()),
        String(n.expiry_date || ''),
        String(n.content).trim(),
        targetClass,
        targetAudience,
        n.is_important ? 1 : 0,
        String(n.attachment_url || ''),
        req.user!.full_name
      );
      await logAudit(req.user, 'CREATE', 'notice', String(newId), n.title);
      res.status(201).json(await dbGet('SELECT * FROM notices WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/notices/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      await dbRun('DELETE FROM notices WHERE id = ?', Number(req.params.id));
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/gallery',
    asyncHandler(async (_req, res) => {
      res.json(await dbAll('SELECT * FROM gallery ORDER BY id DESC'));
    })
  );

  app.post(
    '/api/gallery',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const g = req.body || {};
      if (!g.title || !g.media_url) {
        res.status(400).json({ error: 'शीर्षक आणि फोटो/व्हिडिओ लिंक आवश्यक आहे.' });
        return;
      }
      const newId = await dbInsert(
        'INSERT INTO gallery (title, category, media_type, media_url, event_date, description) VALUES (?, ?, ?, ?, ?, ?)',
        String(g.title).trim(),
        String(g.category || 'शाळेतील विविध कार्यक्रम'),
        g.media_type === 'video' ? 'video' : 'photo',
        String(g.media_url).trim(),
        String(g.event_date || todayDateStr()),
        String(g.description || '').trim()
      );
      await logAudit(req.user, 'CREATE', 'gallery', String(newId), g.title);
      res.status(201).json(await dbGet('SELECT * FROM gallery WHERE id = ?', newId));
    })
  );

  app.delete(
    '/api/gallery/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      await dbRun('DELETE FROM gallery WHERE id = ?', Number(req.params.id));
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/admissions',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (_req, res) => {
      res.json(await dbAll('SELECT * FROM admissions ORDER BY id DESC'));
    })
  );

  app.patch(
    '/api/admissions/:id',
    requireAuth,
    requireRole('super_admin', 'principal'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const { status, remarks } = req.body || {};
      if (!['pending', 'approved', 'enrolled', 'rejected'].includes(String(status))) {
        res.status(400).json({ error: 'अवैध स्थिती.' });
        return;
      }
      const adm = await dbGet<{
        id: number;
        application_no: string;
        student_name: string;
        dob: string;
        gender: string;
        applying_class: string;
        parent_name: string;
        parent_mobile: string;
        address: string;
        status: string;
      }>('SELECT * FROM admissions WHERE id = ?', id);
      if (!adm) {
        res.status(404).json({ error: 'प्रवेश अर्ज सापडला नाही.' });
        return;
      }

      await dbRun('UPDATE admissions SET status = ?, remarks = ?, updated_at = ? WHERE id = ?', status, String(remarks || ''), nowTimestampStr(), id);

      if (status === 'enrolled' && adm.status !== 'enrolled') {
        const grNo = `GR-${new Date().getFullYear()}-${String(100 + Math.floor(Math.random() * 899))}-${id}`;
        const existingGr = await dbGet('SELECT id FROM students WHERE gr_no = ?', grNo);
        if (!existingGr) {
          await dbRun(
            `INSERT INTO students (gr_no, roll_no, full_name, dob, gender, class_name, division, admission_date, parent_name, parent_mobile, address, academic_info)
             VALUES (?, '', ?, ?, ?, ?, 'अ', ?, ?, ?, ?, ?)`,
            grNo,
            adm.student_name,
            adm.dob,
            adm.gender,
            adm.applying_class,
            todayDateStr(),
            adm.parent_name,
            adm.parent_mobile,
            adm.address,
            `ऑनलाइन प्रवेश अर्ज क्र. ${adm.application_no}`
          );
        }
      }

      await logAudit(req.user, 'UPDATE', 'admission', id, `${adm.application_no} -> ${status}`);
      res.json(await dbGet('SELECT * FROM admissions WHERE id = ?', id));
    })
  );

  // ==========================================
  // 11. DATABASE BACKUP, RESTORE & AUDIT LOGS
  // ==========================================
  app.get(
    '/api/audit-logs',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (_req, res) => {
      res.json(await dbAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200'));
    })
  );

  app.get(
    '/api/backup/export',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (req, res) => {
      const tables = [
        'school_settings',
        'teachers',
        'timetables',
        'students',
        'leaving_certificates',
        'attendance',
        'attendance_logs',
        'exams',
        'exam_marks',
        'homework',
        'study_materials',
        'library_books',
        'mcq_quizzes',
        'mcq_questions',
        'mcq_attempts',
        'notices',
        'gallery',
        'admissions',
      ];
      const backup: Record<string, unknown> = {
        exported_at: new Date().toISOString(),
        school: 'नॅशनल मराठी विद्यालय, सिल्लोड',
        version: 1,
        tables: {},
      };
      const tblMap: Record<string, unknown[]> = {};
      for (const t of tables) {
        tblMap[t] = await dbAll(`SELECT * FROM ${t}`);
      }
      backup.tables = tblMap;
      await logAudit(req.user, 'BACKUP_EXPORT', 'database', 'all', 'संपूर्ण डेटाबेस बॅकअप डाउनलोड');
      res.json(backup);
    })
  );

  app.post(
    '/api/backup/restore',
    requireAuth,
    requireRole('super_admin'),
    asyncHandler(async (req, res) => {
      const payload = req.body;
      if (!payload || typeof payload !== 'object' || !payload.tables) {
        res.status(400).json({ error: 'अवैध बॅकअप फाईल स्वरूप.' });
        return;
      }

      const t = payload.tables as Record<string, Array<Record<string, unknown>>>;
      try {
        await dbTransaction(async (tx) => {
          if (Array.isArray(t.school_settings)) {
            await tx.run('DELETE FROM school_settings');
            for (const row of t.school_settings) {
              await tx.run('INSERT INTO school_settings (key, value) VALUES (?, ?)', row.key, row.value);
            }
          }
          if (Array.isArray(t.teachers)) {
            await tx.run('DELETE FROM teachers');
            for (const r of t.teachers) {
              await tx.run(
                `INSERT INTO teachers (id, emp_code, full_name, photo_url, qualification, designation, assigned_classes, assigned_subjects, mobile, email, joining_date, bio, show_on_home, principal_id, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                r.id,
                r.emp_code,
                r.full_name,
                r.photo_url || '',
                r.qualification || '',
                r.designation || 'सहशिक्षक',
                r.assigned_classes || '[]',
                r.assigned_subjects || '[]',
                r.mobile || '',
                r.email || '',
                r.joining_date || '',
                r.bio || '',
                r.show_on_home ?? 1,
                r.principal_id ?? null,
                r.created_at || nowTimestampStr()
              );
            }
          }
          if (Array.isArray(t.timetables)) {
            await tx.run('DELETE FROM timetables');
            for (const r of t.timetables) {
              await tx.run(
                `INSERT INTO timetables (id, teacher_id, class_name, division, day_of_week, period_no, time_slot, subject, updated_by, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                r.id,
                r.teacher_id,
                r.class_name,
                r.division || 'अ',
                r.day_of_week,
                r.period_no || 1,
                r.time_slot,
                r.subject,
                r.updated_by || '',
                r.updated_at || nowTimestampStr()
              );
            }
          }
          if (Array.isArray(t.students)) {
            await tx.run('DELETE FROM students');
            for (const r of t.students) {
              await tx.run(
                `INSERT INTO students (id, gr_no, roll_no, full_name, photo_url, dob, gender, blood_group, class_name, division, admission_date, parent_name, parent_mobile, address, academic_info, religion, caste, category, status, left_date, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                r.id,
                r.gr_no,
                r.roll_no || '',
                r.full_name,
                r.photo_url || '',
                r.dob || '',
                r.gender || 'मुलगा',
                r.blood_group || '',
                r.class_name,
                r.division || 'अ',
                r.admission_date || '',
                r.parent_name || '',
                r.parent_mobile || '',
                r.address || '',
                r.academic_info || '',
                r.religion || '',
                r.caste || '',
                r.category || '',
                r.status || 'active',
                r.left_date || '',
                r.created_at || nowTimestampStr(),
                r.updated_at || nowTimestampStr()
              );
            }
          }
          if (Array.isArray(t.leaving_certificates)) {
            await tx.run('DELETE FROM leaving_certificates');
            for (const r of t.leaving_certificates) {
              await tx.run(
                `INSERT INTO leaving_certificates (
                  id, lc_no, student_id, gr_no, student_full_name, mother_name, father_or_parent_name,
                  student_uid, aadhar_no, nationality, mother_tongue, religion, caste, sub_caste, category,
                  birth_place, dob, dob_words, previous_school, admission_date, admission_class,
                  progress, conduct, leaving_date, studying_class, studying_since, reason_for_leaving,
                  remarks, issue_date, photo_url, issued_by, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                r.id,
                r.lc_no,
                r.student_id,
                r.gr_no,
                r.student_full_name,
                r.mother_name || '',
                r.father_or_parent_name || '',
                r.student_uid || '',
                r.aadhar_no || '',
                r.nationality || 'भारतीय',
                r.mother_tongue || 'मराठी',
                r.religion || '',
                r.caste || '',
                r.sub_caste || '',
                r.category || '',
                r.birth_place || '',
                r.dob || '',
                r.dob_words || '',
                r.previous_school || '',
                r.admission_date || '',
                r.admission_class || '',
                r.progress || 'समाधानकारक',
                r.conduct || 'उत्तम',
                r.leaving_date || '',
                r.studying_class || '',
                r.studying_since || '',
                r.reason_for_leaving || '',
                r.remarks || '',
                r.issue_date || '',
                r.photo_url || '',
                r.issued_by || '',
                r.created_at || nowTimestampStr()
              );
            }
          }
          if (Array.isArray(t.notices)) {
            await tx.run('DELETE FROM notices');
            for (const r of t.notices) {
              await tx.run(
                `INSERT INTO notices (id, title, notice_date, expiry_date, content, target_class, target_audience, is_important, attachment_url, created_by, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                r.id,
                r.title,
                r.notice_date,
                r.expiry_date || '',
                r.content,
                r.target_class || 'सर्व',
                r.target_audience || 'all',
                r.is_important || 0,
                r.attachment_url || '',
                r.created_by || '',
                r.created_at || nowTimestampStr()
              );
            }
          }
          await syncPgSequences(tx, ['teachers', 'timetables', 'students', 'leaving_certificates', 'notices']);
        });
        await logAudit(req.user, 'BACKUP_RESTORE', 'database', 'all', 'बॅकअपमधून डेटा पुनर्संचयित केला');
        res.json({ ok: true, message: 'डेटा यशस्वीरित्या पुनर्संचयित केला गेला.' });
      } catch (err) {
        console.error('Restore failed:', err);
        res.status(400).json({ error: 'डेटा पुनर्संचयित करताना त्रुटी आली. कृपया वैध बॅकअप फाईल निवडा.' });
      }
    })
  );
}
