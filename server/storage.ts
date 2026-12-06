import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import type { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { uploadsDir } from './db.ts';

export const ALLOWED_UPLOAD_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);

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

  const safeUniqueName = path.basename(`${Date.now()}-${crypto.randomUUID()}${ext}`);
  const supa = getClient();

  if (supa) {
    await ensurePublicBucket(supa.client, supa.bucket);
    const objectPath = `uploads/${safeUniqueName}`;
    const { error: uploadErr } = await supa.client.storage.from(supa.bucket).upload(objectPath, file.buffer, {
      contentType: file.mimetype || 'application/octet-stream',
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

  // Local disk fallback when Supabase Storage env vars are not configured
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const resolved = path.resolve(uploadsDir, safeUniqueName);
  if (!resolved.startsWith(uploadsDir + path.sep)) {
    throw new Error('अवैध फाईल मार्ग.');
  }
  await fs.promises.writeFile(resolved, file.buffer);

  return {
    url: `/uploads/${safeUniqueName}`,
    filename: file.originalname,
    storageKey: safeUniqueName,
  };
}
