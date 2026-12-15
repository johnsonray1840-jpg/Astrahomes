import { requireAuthenticatedStaff } from '@/lib/auth/session';
import {
  listAdminLocationsAndAmenities,
  listAdminProperties,
} from '@/lib/db/admin-repository';
import { PropertiesWorkspace } from '@/components/admin/PropertiesWorkspace';

export default async function AdminPropertiesPage() {
  const staff = await requireAuthenticatedStaff();
  const [properties, { locations, amenities, sellers }] = await Promise.all([
    listAdminProperties(staff),
    listAdminLocationsAndAmenities(staff),
  ]);

  return (
    <PropertiesWorkspace
      initialProperties={properties}
      locations={locations}
      amenities={amenities}
      sellers={sellers}
    />
  );
}
