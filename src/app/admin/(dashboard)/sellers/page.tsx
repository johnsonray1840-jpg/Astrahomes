import { requireAuthenticatedStaff } from '@/lib/auth/session';
import {
  listAdminLocationsAndAmenities,
  listAdminProperties,
  listSellerEnquiries,
  listSellerMandates,
  listStaffProfiles,
} from '@/lib/db/admin-repository';
import { SellersAndMandatesWorkspace } from '@/components/admin/SellersAndMandatesWorkspace';

export default async function AdminSellersPage() {
  const staff = await requireAuthenticatedStaff();
  const [sellerEnquiries, { sellers }, mandates, properties, staffList] = await Promise.all([
    listSellerEnquiries(staff),
    listAdminLocationsAndAmenities(staff),
    listSellerMandates(staff),
    listAdminProperties(staff),
    listStaffProfiles(staff),
  ]);

  return (
    <SellersAndMandatesWorkspace
      sellerEnquiries={sellerEnquiries}
      sellers={sellers}
      mandates={mandates}
      properties={properties}
      staffList={staffList}
      canEraseData={['founder', 'admin'].includes(staff.role)}
    />
  );
}
