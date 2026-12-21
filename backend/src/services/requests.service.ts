import type { Db } from '../db/types';
import { findRequest, listRequests } from '../models/requests.model';
import type { RequestRow } from '../models/requests.model';
import { HttpError } from '../utils/httpError';
import type { RequestListParams } from '../utils/validation';
import { mapListingBase } from './listingMapper';

export interface RequestDto extends ReturnType<typeof mapListingBase> {
  quantity: string | null;
  status: RequestRow['status'];
}

function toDto(row: RequestRow): RequestDto {
  return { ...mapListingBase(row), quantity: row.quantity, status: row.status };
}

export async function getRequests(db: Db, params: RequestListParams) {
  const { rows, total } = await listRequests(
    db,
    {
      search: params.search,
      categoryId: params.categoryId,
      communityId: params.communityId,
      kind: params.status
    },
    params.page,
    params.pageSize
  );
  return {
    data: rows.map(toDto),
    page: { page: params.page, pageSize: params.pageSize, total }
  };
}

export async function getRequest(db: Db, id: number | undefined): Promise<RequestDto> {
  const row = id === undefined ? undefined : await findRequest(db, id);
  if (!row) {
    throw new HttpError(404, 'not_found', 'Request not found.');
  }
  return toDto(row);
}
