import { NextResponse } from 'next/server';
import { signOutStaffAccount } from '@/lib/auth/session';

export async function POST() {
  await signOutStaffAccount();
  return NextResponse.json({ ok: true });
}
