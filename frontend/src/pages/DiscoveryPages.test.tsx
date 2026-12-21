import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../routes/AppRoutes';
import { SAMPLE_OFFERS } from '../mocks/sampleOffers';
import { SAMPLE_REQUESTS } from '../mocks/sampleRequests';

// Renders the real route table at a URL, the way a visitor would reach the page.
function renderAt(path: string): string {
  return renderToString(
    <StaticRouter location={path}>
      <AppRoutes />
    </StaticRouter>
  );
}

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
});

describe('request discovery', () => {
  it('shows the sample notice, the search field and every sample request', () => {
    const html = renderAt('/requests');
    expect(html).toContain('sample listings');
    expect(html).toContain('Search requests');
    for (const request of SAMPLE_REQUESTS) {
      expect(html).toContain(`href="/requests/${request.id}"`);
    }
  });

  it('shows request details without contact or messaging features', () => {
    const html = renderAt('/requests/req-001');
    expect(html).toContain('Rice and canned goods');
    expect(html).toContain('Quantity');
    expect(html).toContain('No contact details are shown');
    expect(html).not.toMatch(/message|call|phone|email/i);
  });

  it('explains when a request does not exist', () => {
    expect(renderAt('/requests/does-not-exist')).toContain('This request was not found');
  });
});

describe('offer discovery', () => {
  it('shows every sample offer with its type filter', () => {
    const html = renderAt('/offers');
    expect(html).toContain('Type of offer');
    for (const offer of SAMPLE_OFFERS) {
      expect(html).toContain(`href="/offers/${offer.id}"`);
    }
  });

  it('shows offer details and availability', () => {
    const html = renderAt('/offers/off-002');
    expect(html).toContain('Free tutoring');
    expect(html).toContain('Availability');
  });

  it('explains when an offer does not exist', () => {
    expect(renderAt('/offers/does-not-exist')).toContain('This offer was not found');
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
