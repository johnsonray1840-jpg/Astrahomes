import { NextResponse, type NextRequest } from 'next/server';
import {
  beginTotpEnrollment,
  confirmTotpEnrollment,
  verifyApiStaffRequest,
} from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const step = String(body.step ?? 'enrol');

  if (step === 'verify') {
    const code = String(body.code ?? '');
    const res = await confirmTotpEnrollment(staff, code);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  try {
    const enrolled = await beginTotpEnrollment(staff);
    return NextResponse.json({ ok: true, ...enrolled });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to start MFA enrolment.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
