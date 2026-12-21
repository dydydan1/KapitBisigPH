import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ListingResults } from './ListingResults';

const baseProps = {
  loadingLabel: 'Loading things',
  emptyTitle: 'Nothing here',
  emptyMessage: 'Try again.',
  renderItem: (item: { id: string }) => <span>{`item ${item.id}`}</span>
};

describe('ListingResults', () => {
  it('shows the loading state while loading', () => {
    const html = renderToString(
      <ListingResults {...baseProps} items={[{ id: '1' }]} isLoading />
    );
    expect(html).toContain('Loading things');
    expect(html).not.toContain('item 1');
  });

  it('shows the empty state when there are no items', () => {
    const html = renderToString(<ListingResults {...baseProps} items={[]} isLoading={false} />);
    expect(html).toContain('Nothing here');
    expect(html).toContain('Try again.');
  });

  it('renders every item otherwise', () => {
    const html = renderToString(
      <ListingResults {...baseProps} items={[{ id: '1' }, { id: '2' }]} isLoading={false} />
    );
    expect(html).toContain('item 1');
    expect(html).toContain('item 2');
  });
});
