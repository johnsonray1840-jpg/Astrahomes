import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { initializeSeparateFounderAccountsLocal } from '@/lib/auth/session';

const setupSchema = z.object({
  founder1Email: z.string().trim().email('Enter a valid email for Divine.'),
  founder1Password: z.string().min(10, 'Password must be at least 10 characters.'),
  founder2Email: z.string().trim().email('Enter a valid email for Praise Godswill Sunday.'),
  founder2Password: z.string().min(10, 'Password must be at least 10 characters.'),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid founder setup details.' },
      { status: 400 }
    );
  }

  const outcome = await initializeSeparateFounderAccountsLocal(parsed.data);
  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
