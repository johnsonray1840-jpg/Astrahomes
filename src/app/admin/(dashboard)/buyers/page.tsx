import { requireAuthenticatedStaff } from '@/lib/auth/session';
import {
  listBuyerEnquiries,
  listStaffProfiles,
} from '@/lib/db/admin-repository';
import { BuyersCrmWorkspace } from '@/components/admin/BuyersCrmWorkspace';

export default async function AdminBuyersPage() {
  const staff = await requireAuthenticatedStaff();
  const [enquiries, staffList] = await Promise.all([
    listBuyerEnquiries(staff),
    listStaffProfiles(staff),
  ]);

  return (
    <BuyersCrmWorkspace
      enquiries={enquiries}
      staffList={staffList}
      canEraseData={['founder', 'admin'].includes(staff.role)}
    />
  );
}
