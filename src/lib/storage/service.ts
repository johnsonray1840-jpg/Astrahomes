import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isSupabaseServiceConfigured } from '@/lib/supabase/config';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { signTokenPayload, verifySignedToken } from '@/lib/security/crypto';

export type StorageBucketName = 'property-media' | 'private-documents';

export interface StoredObjectResult {
  bucket: StorageBucketName;
  storagePath: string;
  publicUrl: string;
}

function getLocalStorageRoot(): string {
  return path.join(process.cwd(), process.env.ASTRA_DATA_DIR?.trim() || '.data', 'storage');
}

function sanitizeFileSegment(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const base = path
    .basename(fileName, path.extname(fileName))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
  return `${base || 'asset'}${ext || ''}`;
}

export async function uploadToStorage(params: {
  bucket: StorageBucketName;
  folder: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<StoredObjectResult> {
  const safeFolder = params.folder.replace(/[^a-zA-Z0-9/_-]/g, '');
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${sanitizeFileSegment(params.fileName)}`;
  const storagePath = `${safeFolder}/${uniqueName}`;

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { error } = await supabase.storage.from(params.bucket).upload(storagePath, params.buffer, {
      contentType: params.mimeType,
      upsert: false,
    });
    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }

    if (params.bucket === 'property-media') {
      const { data } = supabase.storage.from(params.bucket).getPublicUrl(storagePath);
      return {
        bucket: params.bucket,
        storagePath,
        publicUrl: data.publicUrl,
      };
    }

    return {
      bucket: params.bucket,
      storagePath,
      publicUrl: '', // Private documents NEVER receive a permanent public URL
    };
  }

  // Local server storage mode
  const bucketDir = path.join(getLocalStorageRoot(), params.bucket);
  const fullPath = path.join(bucketDir, storagePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, params.buffer);

  const publicUrl =
    params.bucket === 'property-media'
      ? `/api/media/public/${encodeURIComponent(storagePath)}`
      : '';

  return {
    bucket: params.bucket,
    storagePath,
    publicUrl,
  };
}

export async function deleteFromStorage(params: {
  bucket: StorageBucketName;
  storagePath: string;
}): Promise<void> {
  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    await supabase.storage.from(params.bucket).remove([params.storagePath]);
    return;
  }

  const root = path.resolve(getLocalStorageRoot(), params.bucket);
  const resolved = path.resolve(root, params.storagePath);
  if (!resolved.startsWith(root)) {
    throw new Error('Invalid storage path.');
  }
  await fs.unlink(resolved).catch(() => undefined);
}

/**
 * Generates a short-lived signed URL (default 5 minutes) for confidential seller or transaction documents.
 */
export async function createPrivateDocumentSignedUrl(params: {
  storagePath: string;
  actorId: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const ttl = params.expiresInSeconds ?? 300;

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase.storage
      .from('private-documents')
      .createSignedUrl(params.storagePath, ttl);
    if (error || !data?.signedUrl) {
      throw new Error(`Unable to sign private document URL: ${error?.message ?? 'Unknown error'}`);
    }
    return data.signedUrl;
  }

  const token = signTokenPayload({
    bucket: 'private-documents',
    storagePath: params.storagePath,
    actorId: params.actorId,
    exp: Date.now() + ttl * 1000,
  });

  return `/api/admin/documents/download?token=${encodeURIComponent(token)}`;
}

export function verifyLocalPrivateDocumentToken(token: string): {
  storagePath: string;
  actorId: string;
} | null {
  const verified = verifySignedToken<{
    bucket?: string;
    storagePath?: string;
    actorId?: string;
  }>(token);
  if (!verified || verified.bucket !== 'private-documents' || !verified.storagePath || !verified.actorId) {
    return null;
  }
  return {
    storagePath: verified.storagePath,
    actorId: verified.actorId,
  };
}

export async function readLocalStoredFile(params: {
  bucket: StorageBucketName;
  storagePath: string;
}): Promise<Buffer | null> {
  const root = path.resolve(getLocalStorageRoot(), params.bucket);
  const resolved = path.resolve(root, params.storagePath);
  if (!resolved.startsWith(root)) {
    return null;
  }
  try {
    return await fs.readFile(resolved);
  } catch {
    return null;
  }
}
