import { requireAuthenticatedStaff } from '@/lib/auth/session';
import {
  listAdminProperties,
  listBuyerEnquiries,
  listInspections,
  listStaffProfiles,
} from '@/lib/db/admin-repository';
import { InspectionsWorkspace } from '@/components/admin/InspectionsWorkspace';

export default async function AdminInspectionsPage() {
  const staff = await requireAuthenticatedStaff();
  const [inspections, properties, buyers, staffList] = await Promise.all([
    listInspections(staff),
    listAdminProperties(staff),
    listBuyerEnquiries(staff),
    listStaffProfiles(staff),
  ]);

  return (
    <InspectionsWorkspace
      inspections={inspections}
      properties={properties}
      buyers={buyers}
      staffList={staffList}
    />
  );
}
