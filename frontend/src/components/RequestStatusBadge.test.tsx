import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REQUEST_STATUSES } from '../types/listings';
import { RequestStatusBadge } from './RequestStatusBadge';

describe('RequestStatusBadge', () => {
  it('shows a text label for every status, so color is never the only signal', () => {
    for (const status of REQUEST_STATUSES) {
      expect(renderToString(<RequestStatusBadge status={status.id} />)).toContain(status.label);
    }
  });
});
