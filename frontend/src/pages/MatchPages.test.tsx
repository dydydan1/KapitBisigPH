import { describe, expect, it } from 'vitest';
import type { Match, MatchStatus } from '../types/api';
import { ApiError, needsSessionCheck } from '../services/apiClient';
import { refusalReason } from './HelpPage';
import { matchActions } from './MatchPage';

const match = (side: Match['side'], status: MatchStatus, over: Partial<Match> = {}): Match => ({
  id: '1',
  side,
  status,
  available: true,
  communityName: 'Sample Barangay',
  requesterId: '1', helperId: '2', requesterName: 'Ana',
  helperName: 'Ben',
  request: { id: '1', title: 'Rice', description: 'Rice', quantity: null },
  offer: { id: '1', title: 'Rice', description: 'Rice', availability: 'Weekends', quantityLimit: null },
  createdAt: '2026-01-01T00:00:00.000Z',
  decidedAt: null,
  startedAt: null,
  requesterConfirmedAt: null,
  helperConfirmedAt: null,
  completedAt: null,
  cancelledAt: null,
  cancelledBy: null,
  ...over
});

const names = (value: Match) => matchActions(value).map((action) => action.name);

describe('actions on an arrangement', () => {
  it('let only the requester answer a pending offer', () => {
    expect(names(match('requester', 'pending'))).toEqual(['accept', 'decline']);
    expect(names(match('requester', 'pending', { available: false }))).toEqual(['decline']);
    expect(names(match('helper', 'pending'))).toEqual(['withdraw']);
  });

  it('require starting before confirming, and confirm only once', () => {
    expect(names(match('helper', 'matched'))).toEqual(['start', 'cancel']);
    expect(names(match('helper', 'in_progress'))).toEqual(['confirm', 'cancel']);
    const half = { helperConfirmedAt: '2026-01-02T00:00:00.000Z' };
    expect(names(match('helper', 'awaiting_confirmation', half))).toEqual(['cancel']);
    expect(names(match('requester', 'awaiting_confirmation', half))).toEqual(['confirm', 'cancel']);
  });

  it('offer nothing once it is over', () => {
    for (const status of ['completed', 'cancelled', 'declined', 'withdrawn'] as const) {
      expect(names(match('requester', status))).toEqual([]);
    }
  });
});

describe('a refused offer of help', () => {
  it('says why', () => {
    expect(refusalReason(new ApiError(409, 'unavailable', ''))).toContain('sample');
    expect(refusalReason(new ApiError(403, 'own_request', ''))).toContain('your own request');
    expect(refusalReason(new ApiError(404, 'not_found', ''))).toContain('your own community');
  });
});

describe('a refused read or change', () => {
  it('checks the session again only when it may have ended or changed', () => {
    expect([401, 403, 404, 500].map((status) => needsSessionCheck(new ApiError(status, 'x', '')))).toEqual([
      true,
      true,
      false,
      false
    ]);
  });
});
