import type { ListingRowBase } from '../models/listingQueries';
import type { CategoryDto, CommunityDto } from './catalog.service';

// The parts of a response that requests and offers share. Review state is never
// copied here, so it cannot leak into a response.
export function mapListingBase(row: ListingRowBase): {
  id: string;
  title: string;
  description: string;
  details: string | null;
  createdAt: string;
  category: CategoryDto;
  community: CommunityDto;
} {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description,
    details: row.details,
    createdAt: new Date(row.created_at).toISOString(),
    category: { id: String(row.category_id), code: row.category_code, label: row.category_name },
    community: {
      id: String(row.community_id),
      name: row.community_name,
      city: row.community_city,
      province: row.community_province
    }
  };
}
