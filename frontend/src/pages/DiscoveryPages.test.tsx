import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { AsyncState } from '../hooks/useApiResource';
import { SAMPLE_CATEGORIES } from '../mocks/sampleCategories';
import { SAMPLE_COMMUNITIES } from '../mocks/sampleCommunities';
import { SAMPLE_OFFERS } from '../mocks/sampleOffers';
import { SAMPLE_REQUESTS } from '../mocks/sampleRequests';
import { AppRoutes } from '../routes/AppRoutes';
import type { ListResponse, OfferListing, RequestListing } from '../types/api';
import { DEFAULT_FILTERS } from './filters';
import { OfferDetailView } from './OfferDetailView';
import { OffersView } from './OffersView';
import { RequestDetailView } from './RequestDetailView';
import { RequestsView } from './RequestsView';

const render = (element: ReactElement, path = '/') =>
  renderToString(<StaticRouter location={path}>{element}</StaticRouter>);

// Renders the real route table at a URL, the way a visitor would reach the page.
// No request has finished at that point, so pages show their loading state.
const renderAt = (path: string) => render(<AppRoutes />, path);

const ready = <T,>(data: T): AsyncState<T> => ({ phase: 'ready', data });
const categories = ready([...SAMPLE_CATEGORIES]);
const communities = ready([...SAMPLE_COMMUNITIES]);
const noop = () => undefined;

function requestsView(result: AsyncState<ListResponse<RequestListing>>) {
  return (
    <RequestsView
      filters={DEFAULT_FILTERS}
      categories={categories}
      communities={communities}
      result={result}
      onFilterChange={noop}
      onPageChange={noop}
      onClear={noop}
      onRetry={noop}
    />
  );
}

function offersView(result: AsyncState<ListResponse<OfferListing>>) {
  return (
    <OffersView
      filters={DEFAULT_FILTERS}
      categories={categories}
      communities={communities}
      result={result}
      onFilterChange={noop}
      onPageChange={noop}
      onClear={noop}
      onRetry={noop}
    />
  );
}

const requestPage = ready<ListResponse<RequestListing>>({
  data: [...SAMPLE_REQUESTS],
  page: { page: 1, pageSize: 12, total: SAMPLE_REQUESTS.length }
});
const offerPage = ready<ListResponse<OfferListing>>({
  data: [...SAMPLE_OFFERS],
  page: { page: 1, pageSize: 12, total: SAMPLE_OFFERS.length }
});

describe('landing page', () => {
  it('introduces the platform and links to browsing, not to sign-up', () => {
    const html = renderAt('/');
    expect(html).toContain('Neighbors helping neighbors');
    expect(html).toContain('href="/requests"');
    expect(html).toContain('href="/offers"');
    expect(html).not.toMatch(/sign up|log in|register/i);
  });

  it('lists the documented offer types', () => {
    const html = renderAt('/');
    for (const label of ['Goods', 'Skills', 'Services', 'Volunteer time']) {
      expect(html).toContain(label);
    }
  });

  it('shows a loading message for the categories until the API answers', () => {
    expect(renderAt('/')).toContain('Loading kinds of help');
  });
});

describe('request discovery', () => {
  it('shows the sample notice, the search field and every request from the API', () => {
    const html = render(requestsView(requestPage));
    expect(html).toContain('sample listings');
    expect(html).toContain('Search requests');
    for (const request of SAMPLE_REQUESTS) {
      expect(html).toContain(`href="/requests/${request.id}"`);
    }
    expect(html).toContain(`Showing ${SAMPLE_REQUESTS.length} of ${SAMPLE_REQUESTS.length} requests`);
  });

  it('fills the category and community filters from the API, with the API ids', () => {
    const html = render(requestsView(requestPage));
    for (const category of SAMPLE_CATEGORIES) {
      expect(html).toContain(`<option value="${category.id}">${category.label}</option>`);
    }
    expect(html).toContain('Sample Barangay A');
  });

  it('shows a loading message while the first page is on its way', () => {
    expect(render(requestsView({ phase: 'loading' }))).toContain('Loading requests');
  });

  it('shows a plain error message with a retry button', () => {
    const html = render(requestsView({ phase: 'error', status: null, message: 'The service could not be reached.' }));
    expect(html).toContain('role="alert"');
    expect(html).toContain('The service could not be reached.');
    expect(html).toContain('Try again');
  });

  it('shows the rate-limit message', () => {
    const html = render(
      requestsView({ phase: 'error', status: 429, message: 'Too many requests right now. Please wait a moment and try again.' })
    );
    expect(html).toContain('Too many requests right now');
  });

  it('explains an empty result and offers to clear the filters', () => {
    const html = render(requestsView(ready({ data: [], page: { page: 1, pageSize: 12, total: 0 } })));
    expect(html).toContain('No requests match your search');
    expect(html).toContain('Clear filters');
    expect(html).toContain('Showing 0 of 0 requests');
  });

  it('shows Previous and Next when there is more than one page', () => {
    const html = render(
      requestsView(ready({ data: [...SAMPLE_REQUESTS], page: { page: 1, pageSize: 6, total: 13 } }))
    );
    expect(html).toContain('Previous');
    expect(html).toContain('Next');
    expect(html).toContain('Page 1 of 3');
    expect(html).toContain('Showing 6 of 13 requests');
  });

  it('shows request details without contact or messaging features', () => {
    const html = render(<RequestDetailView state={ready(SAMPLE_REQUESTS[0]!)} />);
    expect(html).toContain('Rice and canned goods');
    expect(html).toContain('Quantity');
    expect(html).toContain('More details');
    expect(html).toContain('No contact details are shown');
    expect(html).not.toMatch(/message|call|phone|email/i);
  });

  it('leaves out the quantity and details rows when a request has none', () => {
    const html = render(
      <RequestDetailView state={ready({ ...SAMPLE_REQUESTS[0]!, quantity: null, details: null })} />
    );
    expect(html).not.toContain('Quantity');
    expect(html).not.toContain('More details');
  });

  it('explains when a request does not exist', () => {
    const html = render(<RequestDetailView state={{ phase: 'error', status: 404, message: 'not found' }} />);
    expect(html).toContain('This request was not found');
  });

  it('shows a plain error, not a not-found page, when the request fails to load', () => {
    const html = render(<RequestDetailView state={{ phase: 'error', status: 500, message: 'Something went wrong.' }} />);
    expect(html).toContain('Something went wrong.');
    expect(html).not.toContain('was not found');
  });

  it('shows a loading message on the detail route', () => {
    expect(renderAt('/requests/1')).toContain('Loading request');
  });
});

describe('offer discovery', () => {
  it('shows every offer with its type filter', () => {
    const html = render(offersView(offerPage));
    expect(html).toContain('Type of offer');
    for (const offer of SAMPLE_OFFERS) {
      expect(html).toContain(`href="/offers/${offer.id}"`);
    }
  });

  it('shows offer details and availability', () => {
    const html = render(<OfferDetailView state={ready(SAMPLE_OFFERS[1]!)} />);
    expect(html).toContain('Free tutoring');
    expect(html).toContain('Availability');
  });

  it('explains when an offer does not exist', () => {
    const html = render(<OfferDetailView state={{ phase: 'error', status: 404, message: 'not found' }} />);
    expect(html).toContain('This offer was not found');
  });

  it('shows a loading message on the detail route', () => {
    expect(renderAt('/offers/1')).toContain('Loading offer');
  });
});

describe('navigation', () => {
  it('offers links to home, requests and offers on every page', () => {
    const html = renderAt('/requests');
    expect(html).toContain('aria-label="Main"');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/requests"');
    expect(html).toContain('href="/offers"');
  });
});
