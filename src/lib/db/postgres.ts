import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { hashPassword } from '@/lib/security/crypto';

export interface SqlClient {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<{ rows: T[]; affectedRows?: number }>;
  exec(sql: string): Promise<unknown>;
}

declare global {
  var __astraPgInstancePromise: Promise<PGlite> | undefined;
  var __astraPgMutex: Promise<void> | undefined;
}

function getMigrationsSql(): string[] {
  const migrationsDir = path.join(process.cwd(), 'supabase', 'migrations');
  const files = ['0001_astra_homes_schema.sql', '0002_rls_and_storage.sql', '0003_seed_reference_data.sql'];
  return files.map((file) => fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
}

export async function createIsolatedTestPg(): Promise<PGlite> {
  const db = new PGlite();
  await db.waitReady;
  for (const sql of getMigrationsSql()) {
    await db.exec(sql);
  }
  return db;
}

async function seedBootstrapFoundersIfConfigured(db: PGlite): Promise<void> {
  const countRes = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM public.profiles WHERE is_active = TRUE`
  );
  const existingCount = Number(countRes.rows[0]?.count ?? '0');
  if (existingCount > 0) return;

  const isAutomatedTestBootstrap =
    process.env.ASTRA_TEST_BOOTSTRAP === '1' && process.env.VERCEL !== '1';

  const f1Email =
    process.env.ASTRA_FOUNDER_1_EMAIL?.trim().toLowerCase() ||
    (isAutomatedTestBootstrap ? 'divine.founder@local.test' : '');
  const f1Pass =
    process.env.ASTRA_FOUNDER_1_INITIAL_PASSWORD ||
    (isAutomatedTestBootstrap ? 'AstraDivine!Test2026#' : '');

  const f2Email =
    process.env.ASTRA_FOUNDER_2_EMAIL?.trim().toLowerCase() ||
    (isAutomatedTestBootstrap ? 'praise.founder@local.test' : '');
  const f2Pass =
    process.env.ASTRA_FOUNDER_2_INITIAL_PASSWORD ||
    (isAutomatedTestBootstrap ? 'AstraPraise!Test2026#' : '');

  if (f1Email && f1Pass && f1Pass.length >= 10) {
    const res1 = await db.query<{ id: string }>(
      `INSERT INTO public.profiles (email, full_name, title, role, is_active)
       VALUES ($1, $2, $3, 'founder', TRUE)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [f1Email, 'Divine Ahaiwe Chinwendu', 'Co-Founder | Property Advisory & Client Relations']
    );
    const id1 = res1.rows[0]?.id;
    if (id1) {
      await db.query(
        `INSERT INTO public.local_auth_accounts (profile_id, email, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (profile_id) DO NOTHING`,
        [id1, f1Email, hashPassword(f1Pass)]
      );
    }
  }

  if (f2Email && f2Pass && f2Pass.length >= 10 && f2Email !== f1Email) {
    const res2 = await db.query<{ id: string }>(
      `INSERT INTO public.profiles (email, full_name, title, role, is_active)
       VALUES ($1, $2, $3, 'founder', TRUE)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [f2Email, 'Praise Godswill Sunday', 'Co-Founder | Strategy, Technology & Brand Experience']
    );
    const id2 = res2.rows[0]?.id;
    if (id2) {
      await db.query(
        `INSERT INTO public.local_auth_accounts (profile_id, email, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (profile_id) DO NOTHING`,
        [id2, f2Email, hashPassword(f2Pass)]
      );
    }
  }
}

export async function getLocalPg(): Promise<PGlite> {
  if (!globalThis.__astraPgInstancePromise) {
    globalThis.__astraPgInstancePromise = (async () => {
      const baseDataDir = path.join(
        process.cwd(),
        process.env.ASTRA_DATA_DIR?.trim() || '.data',
        'postgres'
      );
      fs.mkdirSync(baseDataDir, { recursive: true });
      const db = new PGlite(baseDataDir);
      await db.waitReady;
      for (const sql of getMigrationsSql()) {
        await db.exec(sql);
      }
      await seedBootstrapFoundersIfConfigured(db);
      return db;
    })();
  }
  return globalThis.__astraPgInstancePromise;
}

/**
 * Serializes transaction blocks on the single-connection embedded PostgreSQL instance
 * so concurrent SSR requests never interleave `BEGIN` / `SET LOCAL ROLE` / `COMMIT`.
 */
async function withSerializedPg<T>(work: (db: PGlite) => Promise<T>, customDb?: PGlite): Promise<T> {
  if (customDb) {
    return work(customDb);
  }
  const previous = globalThis.__astraPgMutex ?? Promise.resolve();
  let release!: () => void;
  globalThis.__astraPgMutex = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    const db = await getLocalPg();
    return await work(db);
  } finally {
    release();
  }
}

/**
 * Executes a callback inside a PostgreSQL transaction scoped to `ROLE anon`,
 * enforcing database-level Row Level Security policies for public visitors.
 */
export async function withAnonRls<T>(
  fn: (client: SqlClient) => Promise<T>,
  customDb?: PGlite
): Promise<T> {
  return withSerializedPg(async (db) => {
    await db.exec('BEGIN;');
    try {
      await db.exec("SELECT set_config('request.jwt.claim.sub', '', true);");
      await db.exec('SET LOCAL ROLE anon;');
      const result = await fn(db);
      await db.exec('COMMIT;');
      return result;
    } catch (error) {
      await db.exec('ROLLBACK;');
      throw error;
    }
  }, customDb);
}

/**
 * Executes a callback inside a PostgreSQL transaction scoped to `ROLE authenticated`
 * with `auth.uid()` bound to `userId`, enforcing Row Level Security for staff/founders.
 */
export async function withAuthenticatedRls<T>(
  userId: string,
  fn: (client: SqlClient) => Promise<T>,
  customDb?: PGlite
): Promise<T> {
  return withSerializedPg(async (db) => {
    await db.exec('BEGIN;');
    try {
      await db.query("SELECT set_config('request.jwt.claim.sub', $1, true);", [userId]);
      await db.exec('SET LOCAL ROLE authenticated;');
      const result = await fn(db);
      await db.exec('COMMIT;');
      return result;
    } catch (error) {
      await db.exec('ROLLBACK;');
      throw error;
    }
  }, customDb);
}

/**
 * Server-only privileged execution context (analogous to SUPABASE_SERVICE_ROLE_KEY on server)
 * used strictly for validated public form ingestion, authentication checks, and system audit writes.
 */
export async function withSystemDb<T>(
  fn: (client: SqlClient) => Promise<T>,
  customDb?: PGlite
): Promise<T> {
  if (typeof window !== 'undefined') {
    throw new Error('SECURITY VIOLATION: Database engine cannot execute in browser.');
  }
  return withSerializedPg(async (db) => {
    await db.exec('BEGIN;');
    try {
      const result = await fn(db);
      await db.exec('COMMIT;');
      return result;
    } catch (error) {
      await db.exec('ROLLBACK;');
      throw error;
    }
  }, customDb);
}
