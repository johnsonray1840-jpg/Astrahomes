import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimiterForTests } from '@/lib/security/rate-limit';
import { verifyPublicFormSpamProtection } from '@/lib/security/spam';
import { sanitizePlainText } from '@/lib/validation/schemas';

function walkTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Astra Homes — Security, Rate Limiting, Spam Protection & Secret Isolation', () => {
  it('enforces sliding-window rate limiting on public endpoints', () => {
    resetRateLimiterForTests();
    const key = 'test-ip:buyer-form';
    const r1 = checkRateLimit({ key, maxRequests: 2, windowMs: 60_000, now: 1000 });
    const r2 = checkRateLimit({ key, maxRequests: 2, windowMs: 60_000, now: 2000 });
    const r3 = checkRateLimit({ key, maxRequests: 2, windowMs: 60_000, now: 3000 });

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('blocks bot honeypot submissions and strips HTML/XSS tags from text inputs', async () => {
    const botAttempt = await verifyPublicFormSpamProtection({
      honeypot: 'http://spam-bot.invalid',
    });
    expect(botAttempt.passed).toBe(false);

    const humanAttempt = await verifyPublicFormSpamProtection({
      honeypot: '',
    });
    expect(humanAttempt.passed).toBe(true);

    const sanitized = sanitizePlainText('<script>alert(1)</script>Old Ikoyi Mansion');
    expect(sanitized).toBe('alert(1)Old Ikoyi Mansion');
    expect(sanitized).not.toContain('<script>');
  });

  it('guarantees zero server secrets or service-role imports appear in any Client Component', () => {
    const srcFiles = walkTsFiles(path.join(process.cwd(), 'src'));
    const forbiddenClientTokens = [
      'SUPABASE_SERVICE_ROLE_KEY',
      'TURNSTILE_SECRET_KEY',
      'ASTRA_SESSION_SECRET',
      'createSupabaseServiceClient',
      '@/lib/supabase/admin',
      '@/lib/db/postgres',
    ];

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const isClientComponent =
        content.startsWith("'use client'") || content.startsWith('"use client"');
      if (!isClientComponent) continue;

      for (const token of forbiddenClientTokens) {
        expect(
          content.includes(token),
          `Client component ${file} must never reference ${token}`
        ).toBe(false);
      }
    }
  });
});
