import type { Db } from '../db/types';
import { findListing, listListings } from './listingQueries';
import type { ListingFilters, ListingRowBase, ListingSpec } from './listingQueries';
import type { OfferType } from './listingValues';

export interface OfferRow extends ListingRowBase {
  offer_type: OfferType;
  availability: string;
  quantity_limit: string | null;
}

const spec: ListingSpec = {
  table: 'assistance_offers',
  kindColumn: 'offer_type',
  ownColumns: 'r.offer_type, r.availability, r.quantity_limit'
};

export const listOffers = (db: Db, filters: ListingFilters, page: number, pageSize: number) =>
  listListings<OfferRow>(db, spec, filters, page, pageSize);

export const findOffer = (db: Db, id: number) => findListing<OfferRow>(db, spec, id);
