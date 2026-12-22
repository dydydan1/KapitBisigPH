// Basic input-validation convention: small pure functions that return a value
// or throw an HttpError with status 400.

import { OFFER_TYPE_VALUES, REQUEST_STATUS_VALUES } from '../models/listingValues';
import { HttpError } from './httpError';

export const MAX_SEARCH_LENGTH = 100;
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
// shortcut: an upper bound on page so OFFSET stays sane, raise it if lists ever get that long.
export const MAX_PAGE = 100000;

export function requireString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, 'validation_error', `${fieldName} must be a non-empty string.`);
  }
  return value.trim();
}

function invalid(message: string): HttpError {
  return new HttpError(400, 'validation_error', message);
}

// A query parameter given once. Missing or empty means "not provided".
// A repeated parameter (?q=a&q=b) or an object (?q[x]=1) is rejected.
function singleValue(value: unknown, name: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw invalid(`${name} must be given once.`);
  }
  return value;
}

const WHOLE_NUMBER = /^[1-9]\d{0,14}$/;

export function optionalSearch(value: unknown): string | undefined {
  const text = singleValue(value, 'q')?.trim();
  if (text === undefined || text === '') {
    return undefined;
  }
  if (text.length > MAX_SEARCH_LENGTH) {
    throw invalid(`q must be at most ${MAX_SEARCH_LENGTH} characters.`);
  }
  return text;
}

export function optionalId(value: unknown, name: string): number | undefined {
  const text = singleValue(value, name);
  if (text === undefined || text === '') {
    return undefined;
  }
  if (!WHOLE_NUMBER.test(text)) {
    throw invalid(`${name} must be a positive whole number.`);
  }
  return Number(text);
}

export function optionalChoice<T extends string>(
  value: unknown,
  name: string,
  allowed: readonly T[]
): T | undefined {
  const text = singleValue(value, name);
  if (text === undefined || text === '') {
    return undefined;
  }
  if (!(allowed as readonly string[]).includes(text)) {
    throw invalid(`${name} must be one of: ${allowed.join(', ')}.`);
  }
  return text as T;
}

export interface Pagination {
  page: number;
  pageSize: number;
}

export function parsePagination(query: Record<string, unknown>): Pagination {
  const rawPage = singleValue(query.page, 'page');
  const rawSize = singleValue(query.pageSize, 'pageSize');
  const page = rawPage === undefined || rawPage === '' ? 1 : Number(rawPage);
  const pageSize = rawSize === undefined || rawSize === '' ? DEFAULT_PAGE_SIZE : Number(rawSize);

  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    throw invalid(`page must be a whole number from 1 to ${MAX_PAGE}.`);
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw invalid(`pageSize must be a whole number from 1 to ${MAX_PAGE_SIZE}.`);
  }
  return { page, pageSize };
}

export interface RequestListParams extends Pagination {
  search?: string;
  categoryId?: number;
  communityId?: number;
  status?: (typeof REQUEST_STATUS_VALUES)[number];
}

export interface OfferListParams extends Pagination {
  search?: string;
  categoryId?: number;
  communityId?: number;
  type?: (typeof OFFER_TYPE_VALUES)[number];
}

export function parseRequestListParams(query: Record<string, unknown>): RequestListParams {
  return {
    ...parsePagination(query),
    search: optionalSearch(query.q),
    categoryId: optionalId(query.category, 'category'),
    communityId: optionalId(query.community, 'community'),
    status: optionalChoice(query.status, 'status', REQUEST_STATUS_VALUES)
  };
}

export function parseOfferListParams(query: Record<string, unknown>): OfferListParams {
  return {
    ...parsePagination(query),
    search: optionalSearch(query.q),
    categoryId: optionalId(query.category, 'category'),
    communityId: optionalId(query.community, 'community'),
    type: optionalChoice(query.type, 'type', OFFER_TYPE_VALUES)
  };
}

// A malformed detail id is treated like a missing one: the caller returns 404.
export function parseDetailId(value: unknown): number | undefined {
  return typeof value === 'string' && WHOLE_NUMBER.test(value) ? Number(value) : undefined;
}

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_DISPLAY_NAME_LENGTH = 80;

export function parseEmail(value: unknown): string {
  const email = requireString(value, 'email').toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw invalid('email must be a valid email address.');
  }
  return email;
}

// Passwords are never trimmed or otherwise changed.
export function parsePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    throw invalid(`password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters.`);
  }
  return value;
}

export function parseDisplayName(value: unknown): string {
  const name = requireString(value, 'displayName');
  if (name.length > MAX_DISPLAY_NAME_LENGTH) {
    throw invalid(`displayName must be at most ${MAX_DISPLAY_NAME_LENGTH} characters.`);
  }
  return name;
}

export type ListingKind = 'requests' | 'offers';

export interface ListingInput {
  categoryId: number;
  title: string;
  description: string;
  details: string | null;
  // requests
  quantity: string | null;
  // offers
  offerType: (typeof OFFER_TYPE_VALUES)[number] | null;
  availability: string | null;
  quantityLimit: string | null;
}

function requiredText(value: unknown, name: string, max: number): string {
  const text = requireString(value, name);
  if (text.length > max) {
    throw invalid(`${name} must be at most ${max} characters.`);
  }
  return text;
}

function optionalText(value: unknown, name: string, max: number): string | null {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    return null;
  }
  return requiredText(value, name, max);
}

// Builds the input field by field, so nothing else in the body (owner, community, review
// state, status) can reach the database.
export function parseListingInput(kind: ListingKind, body: Record<string, unknown>): ListingInput {
  const categoryId = parseDetailId(body.categoryId);
  if (categoryId === undefined) {
    throw invalid('categoryId must be a category.');
  }
  const shared = {
    categoryId,
    title: requiredText(body.title, 'title', 120),
    description: requiredText(body.description, 'description', 1000),
    details: optionalText(body.details, 'details', 500),
    quantity: null,
    offerType: null,
    availability: null,
    quantityLimit: null
  };
  if (kind === 'requests') {
    return { ...shared, quantity: optionalText(body.quantity, 'quantity', 80) };
  }
  const offerType = OFFER_TYPE_VALUES.find((value) => value === body.offerType);
  if (!offerType) {
    throw invalid(`offerType must be one of: ${OFFER_TYPE_VALUES.join(', ')}.`);
  }
  return {
    ...shared,
    offerType,
    availability: requiredText(body.availability, 'availability', 120),
    quantityLimit: optionalText(body.quantityLimit, 'quantityLimit', 80)
  };
}
