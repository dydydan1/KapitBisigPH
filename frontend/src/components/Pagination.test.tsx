import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Pagination } from './Pagination';

const render = (page: number, pageSize: number, total: number) =>
  renderToString(<Pagination pageInfo={{ page, pageSize, total }} onPageChange={() => undefined} />);

describe('Pagination', () => {
  it('renders nothing when everything fits on one page', () => {
    expect(render(1, 12, 12)).toBe('');
    expect(render(1, 12, 0)).toBe('');
  });

  it('disables Previous on the first page and Next on the last', () => {
    const first = render(1, 12, 30);
    expect(first).toContain('Page 1 of 3');
    expect(first).toMatch(/<button[^>]*disabled=""[^>]*>Previous/);
    expect(first).not.toMatch(/<button[^>]*disabled=""[^>]*>Next/);

    const last = render(3, 12, 30);
    expect(last).toContain('Page 3 of 3');
    expect(last).toMatch(/<button[^>]*disabled=""[^>]*>Next/);
    expect(last).not.toMatch(/<button[^>]*disabled=""[^>]*>Previous/);
  });
});
