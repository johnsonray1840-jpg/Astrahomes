import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { getPlatformIntegrationDiagnostics } from '@/lib/supabase/config';
import { getAdminSettingsBundle } from '@/lib/db/admin-repository';
import { SettingsWorkspace } from '@/components/admin/SettingsWorkspace';

export default async function AdminSettingsPage() {
  const staff = await requireAuthenticatedStaff(['founder', 'admin']);
  const [bundle, diagnostics] = await Promise.all([
    getAdminSettingsBundle(staff),
    Promise.resolve(getPlatformIntegrationDiagnostics()),
  ]);

  return (
    <SettingsWorkspace
      currentUser={staff}
      siteSettings={bundle.siteSettings}
      internalSettings={bundle.internalSettings}
      founders={bundle.founders}
      diagnostics={diagnostics}
    />
  );
}
