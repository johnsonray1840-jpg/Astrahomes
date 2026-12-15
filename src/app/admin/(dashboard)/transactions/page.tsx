import { requireAuthenticatedStaff } from '@/lib/auth/session';
import {
  getAdminSettingsBundle,
  listAdminLocationsAndAmenities,
  listAdminProperties,
  listBuyerEnquiries,
  listTransactions,
} from '@/lib/db/admin-repository';
import { TransactionsWorkspace } from '@/components/admin/TransactionsWorkspace';

export default async function AdminTransactionsPage() {
  const staff = await requireAuthenticatedStaff(['founder', 'admin', 'advisor']);
  const [transactions, properties, { sellers }, buyers, { internalSettings }] = await Promise.all([
    listTransactions(staff),
    listAdminProperties(staff),
    listAdminLocationsAndAmenities(staff),
    listBuyerEnquiries(staff),
    getAdminSettingsBundle(staff),
  ]);

  return (
    <TransactionsWorkspace
      transactions={transactions}
      properties={properties}
      sellers={sellers}
      buyers={buyers}
      internalSettings={internalSettings}
    />
  );
}
