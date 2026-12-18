// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Money from '../Money';

describe('Money', () => {
  afterEach(cleanup);

  it('uses two fraction digits in monospaced tabular figures', () => {
    render(<Money amount={3.8} className="text-ink" />);
    const money = screen.getByText('$3.80');

    expect(money.className).toContain('font-mono');
    expect(money.className).toContain('tabular-nums');
    expect(money.className).toContain('text-ink');
  });

  it('formats API decimal strings and other currencies', () => {
    render(
      <>
        <Money amount="12.5" />
        <Money amount={3} currencyCode="EUR" />
      </>,
    );

    expect(screen.getByText('$12.50')).toBeTruthy();
    expect(screen.getByText('€3.00')).toBeTruthy();
  });

  it('shows a dash for a missing amount', () => {
    render(<Money amount={null} />);

    expect(screen.getByText('—')).toBeTruthy();
  });
});
