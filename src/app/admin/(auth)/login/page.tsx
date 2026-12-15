import { redirect } from 'next/navigation';
import {
  getActiveStaffProfileCount,
  getAuthenticatedProfile,
} from '@/lib/auth/session';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { AstraWordmark } from '@/components/public/AstraWordmark';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { profile, mfaPending } = await getAuthenticatedProfile();
  if (profile && !mfaPending) {
    redirect('/admin');
  }

  const sp = await searchParams;
  const staffCount = await getActiveStaffProfileCount();
  const needsInitialLocalSetup = !isSupabaseConfigured() && staffCount === 0;

  return (
    <main
      id="main-content"
      className="min-h-dvh bg-obsidian text-offwhite flex flex-col justify-between p-6 sm:p-10"
    >
      <div className="max-w-[1520px] w-full mx-auto flex items-center justify-between">
        <AstraWordmark href="/" tone="light" />
        <span className="text-[0.65rem] tracking-[0.2em] uppercase text-champagne">
          AUTHORISED PRINCIPALS ONLY
        </span>
      </div>

      <div className="my-10 flex items-center justify-center">
        <AdminLoginForm
          initialMfaRequired={mfaPending || sp.mfa === 'required'}
          needsInitialLocalSetup={needsInitialLocalSetup}
        />
      </div>

      <div className="max-w-[1520px] w-full mx-auto text-center text-[0.68rem] tracking-[0.16em] uppercase text-offwhite/45">
        ASTRA HOMES · LAGOS PRIVATE BROKERAGE ADMINISTRATION
      </div>
    </main>
  );
}
