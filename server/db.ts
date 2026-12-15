import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import pg from 'pg';

const dataDir = path.resolve(process.cwd(), 'data');
export const uploadsDir = path.resolve(dataDir, 'uploads');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const databaseUrl = (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '').trim();
export const isPostgres = databaseUrl.length > 0;

if (isPostgres) {
  // Parse PostgreSQL INT8 (COUNT/SUM) and NUMERIC (ROUND/AVG) as JS numbers to match SQLite behavior
  pg.types.setTypeParser(20, (val: string) => parseInt(val, 10));
  pg.types.setTypeParser(1700, (val: string) => parseFloat(val));
}

let sqliteDb: Database.Database | null = null;
let pgPool: pg.Pool | null = null;

if (isPostgres) {
  const isLocalHost = databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
  const requiresSsl = databaseUrl.includes('sslmode=require') || !isLocalHost;
  pgPool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: requiresSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });
  pgPool.on('error', (err) => {
    console.error('PostgreSQL pool error:', err.message);
  });
} else {
  const dbPath = path.resolve(dataDir, 'school.db');
  sqliteDb = new Database(dbPath);
  sqliteDb.pragma('journal_mode = WAL');
  sqliteDb.pragma('foreign_keys = ON');
}

export function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowTimestampStr(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export function orderByRollNoExpr(alias = ''): string {
  const col = alias ? `${alias}.roll_no` : 'roll_no';
  if (isPostgres) {
    return `CASE WHEN ${col} ~ '^[0-9]+$' THEN ${col}::INTEGER ELSE 2147483647 END`;
  }
  return `CAST(${col} AS INTEGER)`;
}

/**
 * Converts SQLite-style unquoted `?` positional placeholders to PostgreSQL `$1, $2, ...`
 * while preserving `?` characters inside `'...'` string literals or `"..."` identifiers.
 */
export function toPostgresSql(sql: string): string {
  let out = '';
  let idx = 1;
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && !inDoubleQuote) {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "'";
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '"' && !inSingleQuote) {
      out += ch;
      inDoubleQuote = !inDoubleQuote;
      continue;
    }
    if (ch === '?' && !inSingleQuote && !inDoubleQuote) {
      out += `$${idx++}`;
      continue;
    }
    out += ch;
  }
  return out;
}

export interface DbExecutor {
  get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]>;
  run(sql: string, ...params: unknown[]): Promise<{ changes: number }>;
  insert(sql: string, ...params: unknown[]): Promise<number>;
}

function createPgExecutor(runner: pg.Pool | pg.PoolClient): DbExecutor {
  return {
    async get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
      const res = await runner.query(toPostgresSql(sql), params);
      return (res.rows[0] as T | undefined) ?? undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
      const res = await runner.query(toPostgresSql(sql), params);
      return res.rows as T[];
    },
    async run(sql: string, ...params: unknown[]): Promise<{ changes: number }> {
      const res = await runner.query(toPostgresSql(sql), params);
      return { changes: res.rowCount ?? 0 };
    },
    async insert(sql: string, ...params: unknown[]): Promise<number> {
      const trimmed = sql.trim().replace(/;+\s*$/, '');
      const hasReturning = /\bRETURNING\b/i.test(trimmed);
      const finalSql = hasReturning ? trimmed : `${trimmed} RETURNING id`;
      const res = await runner.query(toPostgresSql(finalSql), params);
      return Number(res.rows[0]?.id ?? 0);
    },
  };
}

function createSqliteExecutor(conn: Database.Database): DbExecutor {
  return {
    async get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
      return conn.prepare(sql).get(...params) as T | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
      return conn.prepare(sql).all(...params) as T[];
    },
    async run(sql: string, ...params: unknown[]): Promise<{ changes: number }> {
      const info = conn.prepare(sql).run(...params);
      return { changes: info.changes };
    },
    async insert(sql: string, ...params: unknown[]): Promise<number> {
      const info = conn.prepare(sql).run(...params);
      return Number(info.lastInsertRowid);
    },
  };
}

function getRootExecutor(): DbExecutor {
  if (isPostgres && pgPool) {
    return createPgExecutor(pgPool);
  }
  if (sqliteDb) {
    return createSqliteExecutor(sqliteDb);
  }
  throw new Error('डेटाबेस कनेक्शन उपलब्ध नाही.');
}

export function dbGet<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
  return getRootExecutor().get<T>(sql, ...params);
}

export function dbAll<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
  return getRootExecutor().all<T>(sql, ...params);
}

export function dbRun(sql: string, ...params: unknown[]): Promise<{ changes: number }> {
  return getRootExecutor().run(sql, ...params);
}

export function dbInsert(sql: string, ...params: unknown[]): Promise<number> {
  return getRootExecutor().insert(sql, ...params);
}

// Serialize async SQLite transactions to avoid nested BEGIN errors across concurrent requests
let sqliteTxQueue: Promise<unknown> = Promise.resolve();

export async function dbTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  if (isPostgres && pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(createPgExecutor(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  if (!sqliteDb) {
    throw new Error('SQLite डेटाबेस उपलब्ध नाही.');
  }
  const conn = sqliteDb;
  const runNext = sqliteTxQueue.then(async () => {
    conn.exec('BEGIN');
    try {
      const result = await fn(createSqliteExecutor(conn));
      conn.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        conn.exec('ROLLBACK');
      } catch {
        // ignore rollback failure if already rolled back
      }
      throw err;
    }
  });
  sqliteTxQueue = runNext.catch(() => undefined);
  return runNext;
}

const SEQUENCE_ALLOWLIST = new Set([
  'users',
  'teachers',
  'timetables',
  'students',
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
  'audit_logs',
]);

export async function syncPgSequences(tx: DbExecutor, tables: string[]): Promise<void> {
  if (!isPostgres) return;
  for (const tbl of tables) {
    if (!SEQUENCE_ALLOWLIST.has(tbl)) continue;
    await tx.run(
      `SELECT CASE
         WHEN EXISTS (SELECT 1 FROM ${tbl})
           THEN setval(pg_get_serial_sequence('${tbl}', 'id'), (SELECT MAX(id) FROM ${tbl}), true)
         ELSE setval(pg_get_serial_sequence('${tbl}', 'id'), 1, false)
       END`
    );
  }
}

export async function initDatabase(): Promise<void> {
  const pk = isPostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const tsDefault = isPostgres
    ? "(to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))"
    : "(datetime('now'))";

  const schemaSql = `
    CREATE TABLE IF NOT EXISTS users (
      id ${pk},
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'principal', 'teacher', 'parent', 'student')),
      full_name TEXT NOT NULL,
      ref_id INTEGER,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id ${pk},
      emp_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      photo_url TEXT DEFAULT '',
      qualification TEXT DEFAULT '',
      designation TEXT NOT NULL DEFAULT 'सहशिक्षक',
      assigned_classes TEXT NOT NULL DEFAULT '[]',
      assigned_subjects TEXT NOT NULL DEFAULT '[]',
      mobile TEXT DEFAULT '',
      email TEXT DEFAULT '',
      joining_date TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      show_on_home INTEGER NOT NULL DEFAULT 1,
      principal_id INTEGER,
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS timetables (
      id ${pk},
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      class_name TEXT NOT NULL,
      division TEXT NOT NULL DEFAULT 'अ',
      day_of_week TEXT NOT NULL,
      period_no INTEGER NOT NULL,
      time_slot TEXT NOT NULL,
      subject TEXT NOT NULL,
      updated_by TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE INDEX IF NOT EXISTS idx_timetables_teacher ON timetables(teacher_id, day_of_week);
    CREATE INDEX IF NOT EXISTS idx_timetables_class ON timetables(class_name, division);

    CREATE TABLE IF NOT EXISTS students (
      id ${pk},
      gr_no TEXT NOT NULL UNIQUE,
      roll_no TEXT DEFAULT '',
      full_name TEXT NOT NULL,
      photo_url TEXT DEFAULT '',
      dob TEXT DEFAULT '',
      gender TEXT DEFAULT 'मुलगा',
      blood_group TEXT DEFAULT '',
      class_name TEXT NOT NULL,
      division TEXT NOT NULL DEFAULT 'अ',
      admission_date TEXT DEFAULT '',
      parent_name TEXT NOT NULL DEFAULT '',
      parent_mobile TEXT NOT NULL DEFAULT '',
      address TEXT DEFAULT '',
      academic_info TEXT DEFAULT '',
      religion TEXT DEFAULT '',
      caste TEXT DEFAULT '',
      category TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      left_date TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault},
      updated_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE INDEX IF NOT EXISTS idx_students_class_div ON students(class_name, division);
    CREATE INDEX IF NOT EXISTS idx_students_parent_mobile ON students(parent_mobile);
    CREATE INDEX IF NOT EXISTS idx_students_name ON students(full_name);

    CREATE TABLE IF NOT EXISTS attendance (
      id ${pk},
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      class_name TEXT NOT NULL,
      division TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'leave')),
      marked_by TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ${tsDefault},
      UNIQUE(student_id, date)
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_date_class ON attendance(date, class_name, division);

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id ${pk},
      attendance_id INTEGER,
      student_id INTEGER NOT NULL,
      student_name TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      old_status TEXT DEFAULT '',
      new_status TEXT NOT NULL,
      changed_by TEXT NOT NULL,
      reason TEXT DEFAULT '',
      changed_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS exams (
      id ${pk},
      title TEXT NOT NULL,
      exam_type TEXT NOT NULL CHECK(exam_type IN ('PAT-1', 'PAT-2', 'Unit', 'Term-1', 'Term-2', 'Annual')),
      class_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      max_marks INTEGER NOT NULL DEFAULT 50,
      oral_max_marks INTEGER NOT NULL DEFAULT 0,
      internal_max_marks INTEGER NOT NULL DEFAULT 0,
      exam_date TEXT DEFAULT '',
      academic_year TEXT NOT NULL DEFAULT '2026-27',
      schedule_note TEXT DEFAULT '',
      created_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS exam_marks (
      id ${pk},
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      written_marks REAL NOT NULL DEFAULT 0,
      oral_marks REAL NOT NULL DEFAULT 0,
      internal_marks REAL NOT NULL DEFAULT 0,
      total_marks REAL NOT NULL DEFAULT 0,
      is_absent INTEGER NOT NULL DEFAULT 0,
      remarks TEXT DEFAULT '',
      updated_by TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ${tsDefault},
      UNIQUE(exam_id, student_id)
    );

    CREATE INDEX IF NOT EXISTS idx_exam_marks_exam ON exam_marks(exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_marks_student ON exam_marks(student_id);

    CREATE TABLE IF NOT EXISTS homework (
      id ${pk},
      class_name TEXT NOT NULL,
      division TEXT NOT NULL DEFAULT 'सर्व',
      subject TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      due_date TEXT DEFAULT '',
      teacher_id INTEGER,
      teacher_name TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS study_materials (
      id ${pk},
      title TEXT NOT NULL,
      class_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      chapter TEXT DEFAULT '',
      material_type TEXT NOT NULL CHECK(material_type IN ('book', 'notes', 'pdf', 'video', 'practice_paper', 'prev_paper', 'important_q', 'homework_sheet', 'link')),
      url_or_file TEXT NOT NULL DEFAULT '',
      description TEXT DEFAULT '',
      uploaded_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS library_books (
      id ${pk},
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      class_name TEXT NOT NULL DEFAULT 'सर्व',
      category TEXT NOT NULL DEFAULT 'पाठ्यपुस्तक',
      file_url TEXT NOT NULL DEFAULT '',
      downloads INTEGER NOT NULL DEFAULT 0,
      uploaded_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS mcq_quizzes (
      id ${pk},
      title TEXT NOT NULL,
      class_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 15,
      shuffle_questions INTEGER NOT NULL DEFAULT 1,
      shuffle_options INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS mcq_questions (
      id ${pk},
      quiz_id INTEGER NOT NULL REFERENCES mcq_quizzes(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      option_d TEXT NOT NULL,
      correct_option TEXT NOT NULL CHECK(correct_option IN ('A', 'B', 'C', 'D')),
      explanation TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS mcq_attempts (
      id ${pk},
      quiz_id INTEGER NOT NULL REFERENCES mcq_quizzes(id) ON DELETE CASCADE,
      student_id INTEGER,
      student_name TEXT NOT NULL,
      class_name TEXT NOT NULL,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '[]',
      submitted_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS notices (
      id ${pk},
      title TEXT NOT NULL,
      notice_date TEXT NOT NULL,
      expiry_date TEXT DEFAULT '',
      content TEXT NOT NULL,
      target_class TEXT NOT NULL DEFAULT 'सर्व',
      target_audience TEXT NOT NULL DEFAULT 'all' CHECK(target_audience IN ('all', 'parents', 'students', 'teachers')),
      is_important INTEGER NOT NULL DEFAULT 0,
      attachment_url TEXT DEFAULT '',
      created_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id ${pk},
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      media_type TEXT NOT NULL CHECK(media_type IN ('photo', 'video')),
      media_url TEXT NOT NULL,
      event_date TEXT DEFAULT '',
      description TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS admissions (
      id ${pk},
      application_no TEXT NOT NULL UNIQUE,
      student_name TEXT NOT NULL,
      dob TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'मुलगा',
      applying_class TEXT NOT NULL,
      parent_name TEXT NOT NULL,
      parent_mobile TEXT NOT NULL,
      address TEXT NOT NULL,
      previous_school TEXT DEFAULT '',
      previous_class TEXT DEFAULT '',
      documents_info TEXT DEFAULT '',
      document_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'enrolled', 'rejected')),
      remarks TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault},
      updated_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id ${pk},
      user_id INTEGER,
      username TEXT NOT NULL,
      role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS school_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );

    CREATE TABLE IF NOT EXISTS leaving_certificates (
      id ${pk},
      lc_no TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL,
      gr_no TEXT NOT NULL,
      student_full_name TEXT NOT NULL,
      mother_name TEXT DEFAULT '',
      father_or_parent_name TEXT DEFAULT '',
      student_uid TEXT DEFAULT '',
      aadhar_no TEXT DEFAULT '',
      nationality TEXT NOT NULL DEFAULT 'भारतीय',
      mother_tongue TEXT NOT NULL DEFAULT 'मराठी',
      religion TEXT DEFAULT '',
      caste TEXT DEFAULT '',
      sub_caste TEXT DEFAULT '',
      category TEXT DEFAULT '',
      birth_place TEXT DEFAULT '',
      dob TEXT DEFAULT '',
      dob_words TEXT DEFAULT '',
      previous_school TEXT DEFAULT '',
      admission_date TEXT DEFAULT '',
      admission_class TEXT DEFAULT '',
      progress TEXT NOT NULL DEFAULT 'समाधानकारक',
      conduct TEXT NOT NULL DEFAULT 'उत्तम',
      leaving_date TEXT NOT NULL,
      studying_class TEXT NOT NULL DEFAULT '',
      studying_since TEXT DEFAULT '',
      reason_for_leaving TEXT NOT NULL DEFAULT 'पुढील शिक्षणासाठी',
      remarks TEXT DEFAULT '',
      issue_date TEXT NOT NULL,
      photo_url TEXT DEFAULT '',
      issued_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${tsDefault}
    );
  `;

  if (isPostgres && pgPool) {
    await pgPool.query(schemaSql);
    await pgPool.query('ALTER TABLE teachers ADD COLUMN IF NOT EXISTS principal_id INTEGER;');
    await pgPool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS religion TEXT DEFAULT '';");
    await pgPool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS caste TEXT DEFAULT '';");
    await pgPool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS category TEXT DEFAULT '';");
    await pgPool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';");
    await pgPool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS left_date TEXT DEFAULT '';");
  } else if (sqliteDb) {
    sqliteDb.exec(schemaSql);
    const teacherCols = sqliteDb.prepare('PRAGMA table_info(teachers)').all() as Array<{ name: string }>;
    if (!teacherCols.some((c) => c.name === 'principal_id')) {
      sqliteDb.exec('ALTER TABLE teachers ADD COLUMN principal_id INTEGER');
    }
    const studentCols = sqliteDb.prepare('PRAGMA table_info(students)').all() as Array<{ name: string }>;
    if (!studentCols.some((c) => c.name === 'religion')) {
      sqliteDb.exec("ALTER TABLE students ADD COLUMN religion TEXT DEFAULT ''");
    }
    if (!studentCols.some((c) => c.name === 'caste')) {
      sqliteDb.exec("ALTER TABLE students ADD COLUMN caste TEXT DEFAULT ''");
    }
    if (!studentCols.some((c) => c.name === 'category')) {
      sqliteDb.exec("ALTER TABLE students ADD COLUMN category TEXT DEFAULT ''");
    }
    if (!studentCols.some((c) => c.name === 'status')) {
      sqliteDb.exec("ALTER TABLE students ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
    }
    if (!studentCols.some((c) => c.name === 'left_date')) {
      sqliteDb.exec("ALTER TABLE students ADD COLUMN left_date TEXT DEFAULT ''");
    }
  }

  await seedInitialData();
}

async function seedInitialData(): Promise<void> {
  const defaultSettings: Record<string, string> = {
    mandal_name: 'नॅशनल एज्युकेशन सोसायटी सिल्लोड संचालित',
    school_name: 'नॅशनल मराठी विद्यालय, सिल्लोड',
    school_name_en: 'National Marathi Vidyalaya, Sillod',
    school_logo: '/assets/aistudio/Picsart_26-11-15_06-55-19-339_74b267af.jpg',
    tagline: 'ज्ञान, संस्कार आणि प्रगतीचे केंद्र',
    location: 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२',
    udise_code: '27190800105',
    established_year: '१९८६',
    academic_year: '२०२६-२७',
    creator_name: 'Firoj Mirza',
    welcome_title: 'नॅशनल मराठी विद्यालय, सिल्लोड मध्ये आपले सहर्ष स्वागत आहे',
    welcome_message:
      'सिल्लोड तालुक्यातील अग्रगण्य मराठी माध्यमाची शाळा म्हणून आम्ही विद्यार्थ्यांच्या सर्वांगीण विकासासाठी कटिबद्ध आहोत. गुणवत्तापूर्ण शिक्षण, नैतिक मूल्ये, विज्ञाननिष्ठ दृष्टिकोन आणि आधुनिक डिजिटल तंत्रज्ञानाची सांगड घालून आम्ही उद्याचे सक्षम नागरिक घडवत आहोत.',
    principal_name: 'श्रीमती डॉ. सरिता देशमुख',
    principal_qualification: 'एम.ए., एम.एड., पीएच.디. (मराठी व शिक्षणशास्त्र)',
    principal_message:
      'प्रिय पालक व विद्यार्थी मित्रांनो, शिक्षण हे केवळ पाठ्यपुस्तकापुरते मर्यादित नसून ते जीवन घडविणारे सामर्थ्य आहे. नॅशनल मराठी विद्यालय, सिल्लोड येथे प्रत्येक विद्यार्थ्याची वैयक्तिक क्षमता ओळखून त्यांना आधुनिक डिजिटल शिक्षण, PAT मूल्यांकन, क्रीडा व सांस्कृतिक उपक्रमांतून घडवले जाते.',
    history_text:
      '१९८६ साली सिल्लोड परिसरातील ग्रामीण व शहरी विद्यार्थ्यांना दर्जेदार मराठी माध्यमाचे शिक्षण मिळावे या उदात्त हेतूने नॅशनल मराठी विद्यालयाची स्थापना झाली. गेल्या चार दशकांत शाळेने इयत्ता १ ली ते १० वी पर्यंत हजारो विद्यार्थी घडवले असून, आज शाळेचे माजी विद्यार्थी विविध प्रशासकीय, वैद्यकीय, अभियांत्रिकी व सामाजिक क्षेत्रात कार्यरत आहेत.',
    vision_text: 'प्रत्येक विद्यार्थ्याला आधुनिक, मूल्याधारित व आनंददायी शिक्षण देऊन आत्मनिर्भर व सुजाण नागरिक घडविणे.',
    mission_text: 'नियमित उपस्थिती, PAT आधारित शैक्षणिक प्रगती तपासणी, डिजिटल ग्रंथालय, विज्ञान प्रयोगशाळा आणि पालक-शिक्षक सुसंवाद यांच्या माध्यमातून १००% गुणवत्तापूर्ण निकाल साधणे.',
    features_text:
      'डिजिटल हजेरी आणि पालकांसाठी तत्काळ सूचना प्रणाली\nPAT प्रथम व द्वितीय सत्र अचूक प्रगती विश्लेषण\nसुसज्ज विज्ञान प्रयोगशाळा, संगणक कक्ष व ई-ग्रंथालय\nविद्यार्थ्यांसाठी ऑनलाइन MCQ सराव परीक्षा सुविधा\nसुरक्षित परिसर आणि अनुभवी शिक्षक मार्गदर्शन',
    activities_text:
      'पूर्व उच्च प्राथमिक व माध्यमिक शिष्यवृत्ती (Scholarship) वर्ग\nजिल्हास्तरीय विज्ञान प्रदर्शन व गणित ऑलिम्पियाड\nमराठी वाचन प्रेरणा दिन, वक्तृत्व व निबंध स्पर्धा\nवार्षिक क्रीडा महोत्सव, कबड्डी, खो-खो व योगासने\nवृक्षारोपण, स्वच्छता अभियान व शैक्षणिक सहली',
    achievements_text:
      'SSC बोर्ड परीक्षा १००% निकाल | इयत्ता १० वीच्या बोर्ड परीक्षेत १५ विद्यार्थ्यांनी ९०% पेक्षा अधिक गुण मिळवून सिल्लोड तालुक्यात प्रथम क्रमांक पटकावला.\nशिष्यवृत्ती व NMMS गुणवत्ता यादी | इयत्ता ५ वी व ८ वीच्या शासकीय शिष्यवृत्ती परीक्षेत १२ विद्यार्थी जिल्हा गुणवत्ता यादीत पात्र ठरले.\nविभागीय विज्ञान व क्रीडा स्पर्धा | छत्रपती संभाजीनगर जिल्हास्तरीय विज्ञान प्रदर्शनात सौरऊर्जा प्रकल्पास प्रथम पारितोषिक व कबड्डी संघास सुवर्णपदक.',
    parent_guidelines:
      'शाळेची वेळ व शिस्त | विद्यार्थ्यांनी शाळेत वेळेवर (सकाळी १०:०० पूर्वी) उपस्थित राहावे. गणवेश स्वच्छ व नीटनेटका असावा.\nपालक-शिक्षक सभा (PTA) | प्रत्येक महिन्याच्या शेवटी पालक-शिक्षक सहविचार सभा आयोजित केली जाते. पालकांनी अवश्य उपस्थित राहावे.\nडिजिटल हजेरी व प्रगती | पालक आपल्या पाल्याच्या हजेरी व गुणांची माहिती पाहण्यासाठी पालक लॉगिन करू शकतात.',
    phone: '+91 2438 222450 / +91 98230 11223',
    email: 'info@rmvsillod.edu.in',
    office_hours: 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ५:००',
    map_query: 'Sillod, Chhatrapati Sambhajinagar, Maharashtra',
    whatsapp_channel_url: 'https://whatsapp.com/channel/0029VbCutlTJkK76FE06603G',
    instagram_url: 'https://www.instagram.com/national_marathi_vidyalaya?lqvp=MXFsbnQ0MGdvaDJtNA==',
    ga_measurement_id: '',
    hero_image: '/src/assets/images/school_building_hero_1796319757934.webp',
    principal_image: '/src/assets/images/principal_portrait_1796319759327.webp',
    president_name: 'मा. अध्यक्ष महोदय',
    president_designation: 'अध्यक्ष, नॅशनल एज्युकेशन सोसायटी सिल्लोड',
    president_image: '',
    secretary_name: 'मा. सचिव महोदय',
    secretary_designation: 'सचिव, नॅशनल एज्युकेशन सोसायटी सिल्लोड',
    secretary_image: '',
    sanstha_committee: '[]',
    useful_websites: JSON.stringify([
      {
        id: 'web_1',
        title: 'बालभारती ई-पुस्तके (eBalbharati)',
        url: 'https://cart.ebalbharati.in',
        category: 'अभ्यास व पुस्तके',
        description: 'इयत्ता १ ली ते १२ वी ची सर्व पाठ्यपुस्तके मोफत PDF स्वरूपात डाउनलोड करा.',
      },
      {
        id: 'web_2',
        title: 'दीक्षा (DIKSHA) डिजिटल शिक्षण',
        url: 'https://diksha.gov.in',
        category: 'अभ्यास व पुस्तके',
        description: 'क्यूआर कोड आधारित डिजिटल धडे, व्हिडिओ व शैक्षणिक साहित्य.',
      },
      {
        id: 'web_3',
        title: 'महाराष्ट्र शासन निर्णय (GR)',
        url: 'https://gr.maharashtra.gov.in',
        category: 'शासन व शिक्षण',
        description: 'शालेय शिक्षण विभागाचे अधिकृत शासन निर्णय व परिपत्रके.',
      },
      {
        id: 'web_4',
        title: 'महाराष्ट्र राज्य परीक्षा परिषद (MSCE)',
        url: 'https://www.mscepune.in',
        category: 'परीक्षा व शिष्यवृत्ती',
        description: 'इयत्ता ५ वी व ८ वी शिष्यवृत्ती परीक्षा माहिती, अर्ज व निकाल.',
      },
      {
        id: 'web_5',
        title: 'महाडीबीटी (MahaDBT) शिष्यवृत्ती पोर्टल',
        url: 'https://mahadbt.maharashtra.gov.in',
        category: 'परीक्षा व शिष्यवृत्ती',
        description: 'शासकीय विद्यार्थी शिष्यवृत्ती व आर्थिक सहाय्य ऑनलाइन अर्ज.',
      },
    ]),
    government_orders: JSON.stringify([
      {
        id: 'gr_1',
        title: 'मोफत व सक्तीच्या बालकांचा शिक्षणाचा हक्क अधिनियम (RTE 25%) प्रवेश प्रक्रिया नियम',
        department: 'शालेय शिक्षण व क्रीडा विभाग',
        order_date: '२०२६-०१-१५',
        url: 'https://gr.maharashtra.gov.in',
        description: 'आर्थिकदृष्ट्या दुर्बल घटकातील बालकांसाठी २५% प्रवेश प्रक्रियेबाबत सुधारित नियमावली.',
      },
      {
        id: 'gr_2',
        title: 'राज्य शासनाचे शाळांमध्ये डिजिटल हजेरी व गणवेश धोरण',
        department: 'शालेय शिक्षण व क्रीडा विभाग',
        order_date: '२०२६-०२-10',
        url: 'https://gr.maharashtra.gov.in',
        description: 'विद्यार्थ्यांची उपस्थिती डिजिटल पद्धतीने नोंदविणे व दर्जेदार गणवेश पुरवठा.',
      },
      {
        id: 'gr_3',
        title: 'पूर्व उच्च प्राथमिक (इ. ५ वी) व माध्यमिक (इ. ८ वी) शिष्यवृत्ती परीक्षा वेळापत्रक',
        department: 'महाराष्ट्र राज्य परीक्षा परिषद',
        order_date: '२०२६-०३-०१',
        url: 'https://www.mscepune.in',
        description: 'शिष्यवृत्ती परीक्षा अर्ज भरण्याची मुदत वाढ व मार्गदर्शक सूचना.',
      },
    ]),
    greeting_banners: '[]',
  };

  await dbTransaction(async (tx) => {
    for (const [k, v] of Object.entries(defaultSettings)) {
      await tx.run('INSERT INTO school_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING', k, v);
    }

    const teacherCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM teachers'))?.c || 0);
    if (teacherCount === 0) {
      const teachers = [
        ['T-101', 'श्री. राजेश कुलकर्णी', 'एम.एस्सी., बी.एड.', 'मुख्याध्यापक / वरिष्ठ शिक्षक', JSON.stringify(['इयत्ता ९ वी', 'इयत्ता १० वी']), JSON.stringify(['गणित', 'विज्ञान']), '9823010101', 'rajesh.k@rmvsillod.edu.in', '2008-06-15', 'गणित व विज्ञान विषयाचे तज्ज्ञ मार्गदर्शक व विज्ञान प्रदर्शन समन्वयक.', 1],
        ['T-102', 'सौ. सुनीता पाटील', 'एम.ए. (मराठी), बी.एड.', 'सहशिक्षिका', JSON.stringify(['इयत्ता ७ वी', 'इयत्ता ८ वी']), JSON.stringify(['मराठी', 'इतिहास']), '9823010202', 'sunita.p@rmvsillod.edu.in', '2012-07-01', 'मराठी साहित्य, निबंध व वक्तृत्व स्पर्धा मार्गदर्शक.', 1],
        ['T-103', 'श्री. अमोल जाधव', 'बी.ए., डी.एड., बी.एड.', 'सहशिक्षक', JSON.stringify(['इयत्ता ५ वी', 'इयत्ता ६ वी']), JSON.stringify(['इंग्रजी', 'परिसर अभ्यास']), '9823010303', 'amol.j@rmvsillod.edu.in', '2015-06-20', 'इंग्रजी संभाषण व स्कॉलरशिप परीक्षा तज्ज्ञ.', 1],
        ['T-104', 'सौ. प्रियांका शिंदे', 'बी.एस्सी., बी.एड.', 'सहशिक्षिका', JSON.stringify(['इयत्ता १ ली', 'इयत्ता २ री', 'इयत्ता ३ री', 'इयत्ता ४ थी']), JSON.stringify(['मराठी', 'गणित', 'खेळू करू शिकू']), '9823010404', 'priyanka.s@rmvsillod.edu.in', '2018-06-12', 'प्राथमिक विभागाच्या उपक्रमशील शिक्षिका व PAT मूल्यांकन समन्वयक.', 1],
      ];
      for (const t of teachers) {
        await tx.run(
          `INSERT INTO teachers (emp_code, full_name, qualification, designation, assigned_classes, assigned_subjects, mobile, email, joining_date, bio, show_on_home) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ...t
        );
      }
    }

    const studentCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM students'))?.c || 0);
    if (studentCount === 0) {
      const students = [
        ['GR-2026-001', '1', 'आरव संतोष मोरे', '2016-05-14', 'मुलगा', 'B+', 'इयत्ता ५ वी', 'अ', '2021-06-15', 'संतोष मोरे', '9823110001', 'शिवाजी नगर, सिल्लोड', 'शिष्यवृत्ती पात्र विद्यार्थी'],
        ['GR-2026-002', '2', 'सई अमोल देशपांडे', '2016-08-22', 'मुलगी', 'O+', 'इयत्ता ५ वी', 'अ', '2021-06-15', 'अमोल देशपांडे', '9823110002', 'गणेश कॉलनी, सिल्लोड', 'वक्तृत्व स्पर्धा प्रथम'],
        ['GR-2026-003', '3', 'प्रणव विकास गायकवाड', '2016-03-10', 'मुलगा', 'A+', 'इयत्ता ५ वी', 'अ', '2021-06-18', 'विकास गायकवाड', '9823110003', 'जुना बाजार, सिल्लोड', 'क्रीडा प्राविण्य'],
        ['GR-2026-004', '1', 'तन्वी महेश सूर्यवंशी', '2014-11-04', 'मुलगी', 'AB+', 'इयत्ता ७ वी', 'अ', '2019-06-15', 'महेश सूर्यवंशी', '9823110004', 'आंबेडकर चौक, सिल्लोड', 'विज्ञान प्रकल्प विजेती'],
        ['GR-2026-005', '2', 'यश विलास चव्हाण', '2014-07-19', 'मुलगा', 'O-', 'इयत्ता ७ वी', 'अ', '2019-06-15', 'विलास चव्हाण', '9823110005', 'अजिंठा रोड, सिल्लोड', 'नियमित विद्यार्थी'],
        ['GR-2026-006', '1', 'ईश्वरी प्रकाश कदम', '2011-09-28', 'मुलगी', 'B+', 'इयत्ता १० वी', 'अ', '2016-06-14', 'प्रकाश कदम', '9823110006', 'सावरकर नगर, सिल्लोड', 'SSC गुणवत्ता यादी संभाव्य'],
        ['GR-2026-007', '2', 'ओंकार राजेंद्र ताकसाळे', '2011-12-03', 'मुलगा', 'A+', 'इयत्ता १० वी', 'अ', '2016-06-14', 'राजेंद्र ताकसाळे', '9823110007', 'टिळक रोड, सिल्लोड', 'गणित ऑलिम्पियाड सुवर्णपदक'],
        ['GR-2026-008', '3', 'अनुष्का संजय राठोड', '2012-02-17', 'मुलगी', 'O+', 'इयत्ता १० वी', 'अ', '2016-06-15', 'संजय राठोड', '9823110008', 'क्रांती चौक, सिल्लोड', 'सांस्कृतिक विभाग प्रमुख'],
      ];
      for (const s of students) {
        await tx.run(
          `INSERT INTO students (gr_no, roll_no, full_name, dob, gender, blood_group, class_name, division, admission_date, parent_name, parent_mobile, address, academic_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ...s
        );
      }

      const today = todayDateStr();
      const allStudents = await tx.all<{ id: number; class_name: string; division: string }>(
        'SELECT id, class_name, division FROM students ORDER BY id ASC'
      );
      for (let idx = 0; idx < allStudents.length; idx++) {
        const st = allStudents[idx];
        const status = idx === 4 ? 'absent' : 'present';
        await tx.run(
          `INSERT INTO attendance (student_id, date, class_name, division, status, marked_by) VALUES (?, ?, ?, ?, ?, ?)`,
          st.id,
          today,
          st.class_name,
          st.division,
          status,
          'प्रणाली नोंद'
        );
      }
    }

    const noticeCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM notices'))?.c || 0);
    if (noticeCount === 0) {
      const today = todayDateStr();
      const notices = [
        ['PAT प्रथम सत्र परीक्षा वेळापत्रक जाहीर', today, '2027-03-31', 'इयत्ता १ ली ते ८ वी साठी PAT प्रथम सत्र चाचणी पुढील सोमवारी सकाळी १०:३० वाजता सुरू होईल. सर्व विद्यार्थ्यांनी वेळेवर उपस्थित राहावे.', 'सर्व', 'all', 1, 'मुख्याध्यापक'],
        ['पालक-शिक्षक सहविचार सभा', today, '2027-02-28', 'येत्या शनिवारी सकाळी ११:०० वाजता सर्व इयत्तांची पालक-शिक्षक सभा आयोजित केली आहे. पालकांनी आपल्या पाल्याची शैक्षणिक प्रगती पाहण्यासाठी अवश्य उपस्थित राहावे.', 'सर्व', 'parents', 1, 'प्रशासन'],
        ['शैक्षणिक वर्ष प्रवेश प्रक्रिया सुरू', today, '2027-06-30', 'इयत्ता १ ली ते ९ वी साठी नवीन प्रवेश अर्ज ऑनलाइन व शाळा कार्यालयात स्वीकारले जात आहेत.', 'सर्व', 'all', 0, 'प्रवेश विभाग'],
      ];
      for (const n of notices) {
        await tx.run(
          `INSERT INTO notices (title, notice_date, expiry_date, content, target_class, target_audience, is_important, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ...n
        );
      }
    }

    const examCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM exams'))?.c || 0);
    if (examCount === 0) {
      const exams = [
        ['PAT प्रथम सत्र - मराठी', 'PAT-1', 'इयत्ता ५ वी', 'मराठी', 40, 10, 0, '2026-10-15', '2026-27', 'सकाळी १०:३० ते १२:००'],
        ['PAT प्रथम सत्र - गणित', 'PAT-1', 'इयत्ता ५ वी', 'गणित', 40, 10, 0, '2026-10-16', '2026-27', 'सकाळी १०:३० ते १२:००'],
        ['प्रथम सत्र परीक्षा - गणित', 'Term-1', 'इयत्ता १० वी', 'गणित', 80, 0, 20, '2026-11-10', '2026-27', 'सकाळी १०:०० ते १:००'],
        ['प्रथम सत्र परीक्षा - विज्ञान', 'Term-1', 'इयत्ता १० वी', 'विज्ञान', 80, 0, 20, '2026-11-12', '2026-27', 'सकाळी १०:०० ते १:००'],
      ];
      const examIds: number[] = [];
      for (const e of exams) {
        const eid = await tx.insert(
          `INSERT INTO exams (title, exam_type, class_name, subject, max_marks, oral_max_marks, internal_max_marks, exam_date, academic_year, schedule_note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'प्रशासन')`,
          ...e
        );
        examIds.push(eid);
      }

      const s5 = await tx.all<{ id: number }>(`SELECT id FROM students WHERE class_name = 'इयत्ता ५ वी' ORDER BY id ASC`);
      const s10 = await tx.all<{ id: number }>(`SELECT id FROM students WHERE class_name = 'इयत्ता १० वी' ORDER BY id ASC`);

      for (let i = 0; i < s5.length; i++) {
        const st = s5[i];
        const w1 = 34 + (i % 5);
        const o1 = 8 + (i % 2);
        await tx.run(
          `INSERT INTO exam_marks (exam_id, student_id, written_marks, oral_marks, internal_marks, total_marks, is_absent, updated_by) VALUES (?, ?, ?, ?, ?, ?, 0, 'प्रशासन')`,
          examIds[0],
          st.id,
          w1,
          o1,
          0,
          w1 + o1
        );
        const w2 = 31 + (i % 7);
        const o2 = 9;
        await tx.run(
          `INSERT INTO exam_marks (exam_id, student_id, written_marks, oral_marks, internal_marks, total_marks, is_absent, updated_by) VALUES (?, ?, ?, ?, ?, ?, 0, 'प्रशासन')`,
          examIds[1],
          st.id,
          w2,
          o2,
          0,
          w2 + o2
        );
      }

      for (let i = 0; i < s10.length; i++) {
        const st = s10[i];
        const w3 = 68 + i * 3;
        const int3 = 18 + (i % 2);
        await tx.run(
          `INSERT INTO exam_marks (exam_id, student_id, written_marks, oral_marks, internal_marks, total_marks, is_absent, updated_by) VALUES (?, ?, ?, ?, ?, ?, 0, 'प्रशासन')`,
          examIds[2],
          st.id,
          w3,
          0,
          int3,
          w3 + int3
        );
        const w4 = 65 + i * 4;
        const int4 = 19;
        await tx.run(
          `INSERT INTO exam_marks (exam_id, student_id, written_marks, oral_marks, internal_marks, total_marks, is_absent, updated_by) VALUES (?, ?, ?, ?, ?, ?, 0, 'प्रशासन')`,
          examIds[3],
          st.id,
          w4,
          0,
          int4,
          w4 + int4
        );
      }
    }

    const matCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM study_materials'))?.c || 0);
    if (matCount === 0) {
      const mats = [
        ['इयत्ता ५ वी मराठी बालभारती घटक १ ते ५ नोट्स', 'इयत्ता ५ वी', 'मराठी', 'धडा १ ते ५', 'notes', 'https://ebalbharati.in/', 'महत्त्वाचे शब्दार्थ, प्रश्नोत्तरे आणि व्याकरण सराव.', 'सौ. प्रियांका शिंदे'],
        ['इयत्ता १० वी गणित भाग १ - सराव प्रश्नपत्रिका', 'इयत्ता १० वी', 'गणित', 'प्रकरण १ ते ४', 'practice_paper', 'https://maa.ac.in/', 'बोर्ड परीक्षा नमुना सराव संच व उत्तरपत्रिका मार्गदर्शक.', 'श्री. राजेश कुलकर्णी'],
        ['PAT नमुना सराव चाचणी संच (मराठी व गणित)', 'इयत्ता ५ वी', 'गणित', 'संपूर्ण अभ्यासक्रम', 'prev_paper', 'https://maa.ac.in/', 'राज्य शैक्षणिक संशोधन व प्रशिक्षण परिषद PAT सराव संच.', 'श्री. अमोल जाधव'],
        ['विज्ञान प्रयोग व संकल्पना व्हिडिओ मार्गदर्शन', 'इयत्ता ७ वी', 'विज्ञान', 'विद्युत धारा व चुंबकत्व', 'video', 'https://diksha.gov.in/', 'DIKSHA पोर्टलवरील इयत्ता ७ वी विज्ञान संवादात्मक व्हिडिओ.', 'श्री. राजेश कुलकर्णी'],
      ];
      for (const m of mats) {
        await tx.run(
          `INSERT INTO study_materials (title, class_name, subject, chapter, material_type, url_or_file, description, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ...m
        );
      }
    }

    const libCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM library_books'))?.c || 0);
    if (libCount === 0) {
      const books = [
        ['श्यामची आई', 'साने गुरुजी', 'मराठी साहित्य', 'सर्व', 'संस्कार व चरित्र', 'https://ebalbharati.in/', 142],
        ['गणित सराव कोश - इयत्ता १० वी', 'महाराष्ट्र राज्य पाठ्यपुस्तक मंडळ', 'गणित', 'इयत्ता १० वी', 'पाठ्यपुस्तक', 'https://ebalbharati.in/', 98],
        ['विज्ञान कुतूहल व प्रयोगसंग्रह', 'डॉ. जयंत नारळीकर', 'विज्ञान', 'इयत्ता ८ वी', 'संदर्भ ग्रंथ', 'https://ebalbharati.in/', 76],
        ['मराठी व्याकरण व लेखन कला', 'प्रा. मो. रा. वाळंबे', 'मराठी', 'सर्व', 'व्याकरण', 'https://ebalbharati.in/', 115],
      ];
      for (const b of books) {
        await tx.run(
          `INSERT INTO library_books (title, author, subject, class_name, category, file_url, downloads, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, 'ग्रंथपाल')`,
          ...b
        );
      }
    }

    const quizCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM mcq_quizzes'))?.c || 0);
    if (quizCount === 0) {
      const quizId = await tx.insert(
        `INSERT INTO mcq_quizzes (title, class_name, subject, duration_minutes, shuffle_questions, shuffle_options, is_published, created_by) VALUES (?, ?, ?, ?, 1, 1, 1, 'प्रशासन')`,
        'PAT सराव ऑनलाइन चाचणी - मराठी व सामान्य ज्ञान',
        'इयत्ता ५ वी',
        'मराठी',
        10
      );
      const qs = [
        ['महाराष्ट्राची राजभाषा कोणती आहे?', 'हिंदी', 'मराठी', 'इंग्रजी', 'संस्कृत', 'B', 'मराठी ही महाराष्ट्र राज्याची अधिकृत राजभाषा आहे.'],
        ['सिल्लोड हे शहर कोणत्या जिल्ह्यात आहे?', 'पुणे', 'नाशिक', 'छत्रपती संभाजीनगर', 'नागपूर', 'C', 'सिल्लोड तालुका छत्रपती संभाजीनगर जिल्ह्यात स्थित आहे.'],
        ['"सूर्य" या शब्दाचा समानार्थी शब्द कोणता?', 'रवी', 'शशी', 'जल', 'पवन', 'A', 'रवी, भास्कर, दिनकर हे सूर्याचे समानार्थी शब्द आहेत.'],
        ['१ तासात किती मिनिटे असतात?', '३० मिनिटे', '४५ मिनिटे', '६० मिनिटे', '१०० मिनिटे', 'C', '१ तास म्हणजे ६० मिनिटे.'],
        ['भारताचा राष्ट्रीय पक्षी कोणता?', 'गरुड', 'मोर', 'पोपट', 'कबूतर', 'B', 'मोर हा भारताचा राष्ट्रीय पक्षी आहे.'],
      ];
      for (const q of qs) {
        await tx.run(
          `INSERT INTO mcq_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          quizId,
          ...q
        );
      }
    }

    const galCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM gallery'))?.c || 0);
    if (galCount === 0) {
      const items = [
        ['शाळेची मुख्य इमारत व हिरवागार परिसर', 'शाळेतील विविध कार्यक्रम', 'photo', '/src/assets/images/school_building_hero_1796319757934.webp', '2026-06-15', 'नॅशनल मराठी विद्यालय, सिल्लोड मुख्य प्रांगण'],
        ['स्मार्ट वर्गातील आनंददायी अध्ययन', 'वर्गातील उपक्रम', 'photo', '/src/assets/images/school_classroom_learning_1796319757700.webp', '2026-08-10', 'विद्यार्थ्यांचे नियमित अध्यापन व गटचर्चा'],
        ['तांत्रिक व विज्ञान प्रदर्शन २०२६', 'विज्ञान प्रदर्शन', 'photo', '/src/assets/images/school_science_lab_1796319757843.webp', '2026-09-14', 'सौरऊर्जा व सूक्ष्मदर्शक प्रकल्प सादरीकरण'],
        ['वार्षिक क्रीडा महोत्सव व सांस्कृतिक कार्यक्रम', 'क्रीडा स्पर्धा', 'photo', '/src/assets/images/school_sports_cultural_1796319758467.webp', '2026-01-26', 'कबड्डी, धावण्याच्या शर्यती व लेझीम नृत्य'],
      ];
      for (const g of items) {
        await tx.run(
          `INSERT INTO gallery (title, category, media_type, media_url, event_date, description) VALUES (?, ?, ?, ?, ?, ?)`,
          ...g
        );
      }
    }

    const ttCount = Number((await tx.get<{ c: number }>('SELECT COUNT(*) as c FROM timetables'))?.c || 0);
    if (ttCount === 0) {
      const tRows = await tx.all<{ id: number; emp_code: string }>('SELECT id, emp_code FROM teachers');
      const byCode = new Map(tRows.map((t) => [t.emp_code, t.id]));
      const t101 = byCode.get('T-101');
      const t102 = byCode.get('T-102');
      const t103 = byCode.get('T-103');
      const t104 = byCode.get('T-104');
      const slots: Array<[number | undefined, string, string, string, number, string, string]> = [
        [t103, 'इयत्ता ५ वी', 'अ', 'सोमवार', 1, '१०:३० - ११:१५', 'इंग्रजी'],
        [t104, 'इयत्ता ५ वी', 'अ', 'सोमवार', 2, '११:१५ - १२:००', 'गणित'],
        [t102, 'इयत्ता ५ वी', 'अ', 'मंगळवार', 1, '१०:३० - ११:१५', 'मराठी'],
        [t103, 'इयत्ता ५ वी', 'अ', 'बुधवार', 3, '१२:०० - १२:४५', 'परिसर अभ्यास'],
        [t102, 'इयत्ता ७ वी', 'अ', 'सोमवार', 2, '११:१५ - १२:००', 'मराठी'],
        [t101, 'इयत्ता ७ वी', 'अ', 'मंगळवार', 1, '१०:३० - ११:१५', 'विज्ञान'],
        [t101, 'इयत्ता १० वी', 'अ', 'सोमवार', 1, '१०:३० - ११:१५', 'गणित'],
        [t101, 'इयत्ता १० वी', 'अ', 'मंगळवार', 2, '११:१५ - १२:००', 'विज्ञान'],
        [t102, 'इयत्ता १० वी', 'अ', 'बुधवार', 1, '१०:३० - ११:१५', 'मराठी'],
      ];
      for (const [tid, cls, div, day, pno, slot, sub] of slots) {
        if (tid) {
          await tx.run(
            `INSERT INTO timetables (teacher_id, class_name, division, day_of_week, period_no, time_slot, subject, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, 'प्रशासन')`,
            tid,
            cls,
            div,
            day,
            pno,
            slot,
            sub
          );
        }
      }
    }
  });
}
