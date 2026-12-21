import { describe, expect, it } from 'vitest';
import {
  parseDetailId,
  parseOfferListParams,
  parsePagination,
  parseRequestListParams
} from '../src/utils/validation';

const bad = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    return error as { statusCode: number; code: string };
  }
  throw new Error('Expected a validation error.');
};

describe('parsePagination', () => {
  it('defaults to page 1 and 12 per page', () => {
    expect(parsePagination({})).toEqual({ page: 1, pageSize: 12 });
  });

  it('accepts the allowed range', () => {
    expect(parsePagination({ page: '3', pageSize: '50' })).toEqual({ page: 3, pageSize: 50 });
    expect(parsePagination({ pageSize: '1' }).pageSize).toBe(1);
  });

  it.each([
    { page: '0' },
    { page: '-1' },
    { page: '1.5' },
    { page: 'abc' },
    { page: '100001' },
    { pageSize: '0' },
    { pageSize: '51' },
    { pageSize: 'x' },
    { page: ['1', '2'] }
  ])('rejects %j with a 400', (query) => {
    const error = bad(() => parsePagination(query));
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('validation_error');
  });
});

describe('parseRequestListParams', () => {
  it('reads every filter', () => {
    expect(
      parseRequestListParams({ q: '  rice ', category: '4', community: '2', status: 'matched' })
    ).toMatchObject({ search: 'rice', categoryId: 4, communityId: 2, status: 'matched' });
  });

  it('treats empty values as not given', () => {
    expect(parseRequestListParams({ q: '   ', category: '', status: '' })).toMatchObject({
      search: undefined,
      categoryId: undefined,
      status: undefined
    });
  });

  it('ignores unknown parameters', () => {
    expect(() => parseRequestListParams({ sort: 'desc', foo: 'bar' })).not.toThrow();
  });

  it('accepts a search of exactly 100 characters and rejects 101', () => {
    expect(parseRequestListParams({ q: 'a'.repeat(100) }).search).toHaveLength(100);
    expect(bad(() => parseRequestListParams({ q: 'a'.repeat(101) })).statusCode).toBe(400);
  });

  it.each([
    { category: 'abc' },
    { category: '0' },
    { category: '-2' },
    { category: '1.5' },
    { category: '01' },
    { community: 'x' },
    { status: 'deleted' },
    { q: ['a', 'b'] },
    { q: { x: '1' } }
  ])('rejects %j with a 400', (query) => {
    expect(bad(() => parseRequestListParams(query)).statusCode).toBe(400);
  });
});

describe('parseOfferListParams', () => {
  it('accepts the four offer types', () => {
    for (const type of ['goods', 'skills', 'services', 'volunteer-time']) {
      expect(parseOfferListParams({ type }).type).toBe(type);
    }
  });

  it('rejects an unknown type and the request-only status filter is ignored', () => {
    expect(bad(() => parseOfferListParams({ type: 'money' })).statusCode).toBe(400);
    expect(parseOfferListParams({ status: 'nonsense' })).not.toHaveProperty('status', 'nonsense');
  });
});

describe('parseDetailId', () => {
  it('accepts a positive whole number as text', () => {
    expect(parseDetailId('12')).toBe(12);
  });

  it.each(['0', '-1', 'abc', '1.5', '01', '', ' 5', '1e3'])('treats %j as unknown', (value) => {
    expect(parseDetailId(value)).toBeUndefined();
  });

  it('treats a non-string as unknown', () => {
    expect(parseDetailId(undefined)).toBeUndefined();
    expect(parseDetailId(['1'])).toBeUndefined();
  });
});
