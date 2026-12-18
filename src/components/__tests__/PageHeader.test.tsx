// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PageHeader from '../PageHeader';

describe('PageHeader', () => {
  afterEach(cleanup);

  it('shows the title, a monospaced info line, a description and actions', () => {
    render(
      <PageHeader
        title="Ingredients"
        info="24 ingredients · 18 priced"
        description="Everything you buy, with its best price."
        actions={<button type="button">Add ingredient</button>}
      />,
    );

    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Ingredients',
    });
    expect(title.className).toContain('font-serif');
    expect(title.className).toContain('text-4xl');

    const info = screen.getByText('24 ingredients · 18 priced');
    expect(info.className).toContain('font-mono');
    expect(info.className).toContain('tabular-nums');
    expect(info.className).toContain('text-xs');

    expect(
      screen.getByText('Everything you buy, with its best price.'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add ingredient' })).toBeTruthy();
    expect(screen.getByRole('banner').className).not.toContain('border-b');
  });

  it('adds the bottom rule on detail pages', () => {
    render(<PageHeader variant="detail" title="Olive oil" />);

    expect(screen.getByRole('heading', { name: 'Olive oil' })).toBeTruthy();
    expect(screen.getByRole('banner').className).toContain('border-b');
  });
});
