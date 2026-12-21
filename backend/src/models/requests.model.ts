import type { Db } from '../db/types';
import { findListing, listListings } from './listingQueries';
import type { ListingFilters, ListingRowBase, ListingSpec } from './listingQueries';
import type { RequestStatus } from './listingValues';

export interface RequestRow extends ListingRowBase {
  quantity: string | null;
  status: RequestStatus;
}

const spec: ListingSpec = {
  table: 'assistance_requests',
  kindColumn: 'status',
  ownColumns: 'r.quantity, r.status'
};

export const listRequests = (db: Db, filters: ListingFilters, page: number, pageSize: number) =>
  listListings<RequestRow>(db, spec, filters, page, pageSize);

export const findRequest = (db: Db, id: number) => findListing<RequestRow>(db, spec, id);
