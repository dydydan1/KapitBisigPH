import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SAMPLE_CATEGORIES } from '../mocks/sampleCategories';
import { KindsOfHelp } from './KindsOfHelp';

describe('KindsOfHelp (landing page categories)', () => {
  it('lists the categories the API returned', () => {
    const html = renderToString(
      <KindsOfHelp categories={{ phase: 'ready', data: [...SAMPLE_CATEGORIES] }} />
    );
    for (const category of SAMPLE_CATEGORIES) {
      expect(html).toContain(category.label);
    }
  });

  it('shows a loading message', () => {
    expect(renderToString(<KindsOfHelp categories={{ phase: 'loading' }} />)).toContain('Loading kinds of help');
  });

  it('shows a short message when the API cannot be reached, and keeps the offer types', () => {
    const html = renderToString(
      <KindsOfHelp categories={{ phase: 'error', status: null, message: 'x' }} onRetry={() => undefined} />
    );
    expect(html).toContain('could not be loaded');
    expect(html).toContain('Try again');
    expect(html).toContain('Volunteer time');
  });

  it('shows a short message when there are no categories', () => {
    const html = renderToString(<KindsOfHelp categories={{ phase: 'ready', data: [] }} />);
    expect(html).toContain('No kinds of help are listed yet');
  });
});
