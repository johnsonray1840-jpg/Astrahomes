import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { getPlatformIntegrationDiagnostics } from '@/lib/supabase/config';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireAuthenticatedStaff();
  const [diagnostics, { siteSettings }] = await Promise.all([
    Promise.resolve(getPlatformIntegrationDiagnostics()),
    getPublicSiteContext(),
  ]);

  const hasOfficialContactConfigured = Boolean(
    siteSettings.official_phone || siteSettings.official_email || siteSettings.whatsapp_number
  );

  return (
    <AdminShell
      profile={profile}
      diagnostics={diagnostics}
      hasOfficialContactConfigured={hasOfficialContactConfigured}
    >
      {children}
    </AdminShell>
  );
}
