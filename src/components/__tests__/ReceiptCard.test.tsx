// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ReceiptCard from '../ReceiptCard';

describe('ReceiptCard', () => {
  afterEach(cleanup);

  it('draws the receipt variant with a scalloped edge and no bottom border', () => {
    render(
      <ReceiptCard variant="receipt" title="Cost summary">
        <p>Total</p>
      </ReceiptCard>,
    );
    const card = screen.getByRole('region', { name: 'Cost summary' });

    for (const className of [
      'receipt-paper',
      'receipt-offset-shadow',
      'relative',
      'border-x',
      'border-t',
      'p-5',
    ]) {
      expect(card.className).toContain(className);
    }
    expect(card.className).not.toContain('rounded');
    expect(screen.getByText('Total')).toBeTruthy();
  });

  it('defaults to the plain variant', () => {
    render(<ReceiptCard title="Costing status">Content</ReceiptCard>);
    const card = screen.getByRole('region', { name: 'Costing status' });

    expect(card.className).toContain('rounded-xl');
    expect(card.className).toContain('receipt-offset-shadow');
    expect(card.className).not.toContain('receipt-paper');
  });

  it('drops the padding for list containers and keeps an explicit label', () => {
    render(
      <ReceiptCard padding="none" aria-label="Latest prices">
        <ul />
      </ReceiptCard>,
    );
    const card = screen.getByRole('region', { name: 'Latest prices' });

    expect(card.className).not.toContain('p-5');
  });
});
