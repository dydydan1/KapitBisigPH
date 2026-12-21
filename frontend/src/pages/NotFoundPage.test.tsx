import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { NotFoundPage } from './NotFoundPage';

describe('NotFoundPage', () => {
  it('explains the page is missing and links home', () => {
    const html = renderToString(
      <StaticRouter location="/missing">
        <NotFoundPage />
      </StaticRouter>
    );

    expect(html).toContain('Page not found');
    expect(html).toContain('href="/"');
  });
});
