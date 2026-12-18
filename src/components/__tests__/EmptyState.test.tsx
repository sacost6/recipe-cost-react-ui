// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import EmptyState from '../EmptyState';

describe('EmptyState', () => {
  afterEach(cleanup);

  it('shows the title, description and action in a dashed box', () => {
    const { container } = render(
      <EmptyState
        title="No ingredients yet"
        description="Add your first ingredient to start tracking recipe costs."
        action={<button type="button">Add your first ingredient</button>}
      />,
    );

    expect(screen.getByText('No ingredients yet')).toBeTruthy();
    expect(
      screen.getByText(
        'Add your first ingredient to start tracking recipe costs.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Add your first ingredient' }),
    ).toBeTruthy();

    const box = container.firstElementChild as HTMLElement;
    expect(box.className).toContain('border-dashed');
    expect(box.className).toContain('rounded-xl');
    expect(box.className).toContain('text-center');
  });

  it('shrinks inside a card', () => {
    const { container } = render(
      <EmptyState size="compact" title="No prices yet" />,
    );
    const box = container.firstElementChild as HTMLElement;

    expect(box.className).toContain('rounded-lg');
    expect(box.className).toContain('p-3');
    expect(screen.getByText('No prices yet').className).toContain('text-xs');
  });
});
