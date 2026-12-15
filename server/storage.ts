import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import type { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { dbGet, dbRun, nowTimestampStr, uploadsDir } from './db.ts';
import { verifyFileMagicBytes } from './security.ts';

export const ALLOWED_UPLOAD_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);

const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

let supabaseClient: SupabaseClient | null = null;
let verifiedBucketName: string | null = null;

function getSupabaseConfig(): { url: string; serviceRoleKey: string; bucket: string } | null {
  const url = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceRoleKey) return null;
  const bucket = (process.env.SUPABASE_BUCKET || 'school-media').trim() || 'school-media';
  return { url, serviceRoleKey, bucket };
}

export function isSupabaseStorageEnabled(): boolean {
  return getSupabaseConfig() !== null;
}

function getClient(): { client: SupabaseClient; bucket: string } | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(cfg.url, cfg.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return { client: supabaseClient, bucket: cfg.bucket };
}

async function ensurePublicBucket(client: SupabaseClient, bucket: string): Promise<void> {
  if (verifiedBucketName === bucket) return;
  const { error: getErr } = await client.storage.getBucket(bucket);
  if (getErr) {
    const { error: createErr } = await client.storage.createBucket(bucket, {
      public: true,
      fileSizeLimit: 10 * 1024 * 1024,
    });
    if (createErr && !createErr.message.toLowerCase().includes('already exists')) {
      throw new Error(`Supabase Storage बकेट तयार करताना त्रुटी आली: ${createErr.message}`);
    }
  }
  verifiedBucketName = bucket;
}

export async function saveUploadedFile(
  file: Express.Multer.File
): Promise<{ url: string; filename: string; storageKey: string }> {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    throw new Error('फक्त PDF, JPG, PNG किंवा WEBP फाईल अपलोड करण्याची परवानगी आहे.');
  }
  if (!verifyFileMagicBytes(file.buffer, ext)) {
    throw new Error('फाईलचे स्वरूप अवैध किंवा असुरक्षित आहे. कृपया खरी PDF किंवा इमेज फाईल अपलोड करा.');
  }

  const safeUniqueName = path.basename(`${Date.now()}-${crypto.randomUUID()}${ext}`);
  const mimeType = EXT_TO_MIME[ext] || file.mimetype || 'application/octet-stream';
  const supa = getClient();

  if (supa) {
    await ensurePublicBucket(supa.client, supa.bucket);
    const objectPath = `uploads/${safeUniqueName}`;
    const { error: uploadErr } = await supa.client.storage.from(supa.bucket).upload(objectPath, file.buffer, {
      contentType: mimeType,
      upsert: false,
    });
    if (uploadErr) {
      throw new Error(`फाईल Supabase Storage वर अपलोड होऊ शकली नाही: ${uploadErr.message}`);
    }
    const { data } = supa.client.storage.from(supa.bucket).getPublicUrl(objectPath);
    return {
      url: data.publicUrl,
      filename: file.originalname,
      storageKey: safeUniqueName,
    };
  }

  // Persist file inside database (PostgreSQL / SQLite) so cloud container restarts never lose uploads
  await dbRun(
    `INSERT INTO uploaded_files (filename, mime_type, data_base64, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (filename) DO UPDATE SET mime_type = excluded.mime_type, data_base64 = excluded.data_base64`,
    safeUniqueName,
    mimeType,
    file.buffer.toString('base64'),
    nowTimestampStr()
  );

  // Also cache on local disk when writable
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const resolved = path.resolve(uploadsDir, safeUniqueName);
    if (resolved.startsWith(uploadsDir + path.sep)) {
      await fs.promises.writeFile(resolved, file.buffer);
    }
  } catch {
    // Disk write failure is safe to ignore because the file is stored in uploaded_files table
  }

  return {
    url: `/uploads/${safeUniqueName}`,
    filename: file.originalname,
    storageKey: safeUniqueName,
  };
}

export async function getStoredUploadedFile(
  filename: string
): Promise<{ mimeType: string; buffer: Buffer } | null> {
  const safeName = path.basename(filename || '');
  if (!safeName || safeName !== filename) return null;

  const row = await dbGet<{ mime_type: string; data_base64: string }>(
    'SELECT mime_type, data_base64 FROM uploaded_files WHERE filename = ?',
    safeName
  );
  if (!row) return null;

  const buffer = Buffer.from(row.data_base64, 'base64');
  // Re-warm local disk cache if possible
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const resolved = path.resolve(uploadsDir, safeName);
    if (resolved.startsWith(uploadsDir + path.sep)) {
      await fs.promises.writeFile(resolved, buffer);
    }
  } catch {
    // Ignore disk cache errors
  }

  return {
    mimeType: row.mime_type || 'application/octet-stream',
    buffer,
  };
}
