import type { Db } from '../db/types';
import { findOffer, listOffers } from '../models/offers.model';
import type { OfferRow } from '../models/offers.model';
import { HttpError } from '../utils/httpError';
import type { OfferListParams } from '../utils/validation';
import { mapListingBase } from './listingMapper';

export interface OfferDto extends ReturnType<typeof mapListingBase> {
  type: OfferRow['offer_type'];
  availability: string;
  quantityLimit: string | null;
}

function toDto(row: OfferRow): OfferDto {
  return {
    ...mapListingBase(row),
    type: row.offer_type,
    availability: row.availability,
    quantityLimit: row.quantity_limit
  };
}

export async function getOffers(db: Db, params: OfferListParams) {
  const { rows, total } = await listOffers(
    db,
    {
      search: params.search,
      categoryId: params.categoryId,
      communityId: params.communityId,
      kind: params.type
    },
    params.page,
    params.pageSize
  );
  return {
    data: rows.map(toDto),
    page: { page: params.page, pageSize: params.pageSize, total }
  };
}

export async function getOffer(db: Db, id: number | undefined): Promise<OfferDto> {
  const row = id === undefined ? undefined : await findOffer(db, id);
  if (!row) {
    throw new HttpError(404, 'not_found', 'Offer not found.');
  }
  return toDto(row);
}
