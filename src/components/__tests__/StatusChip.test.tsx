// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import StatusChip from '../StatusChip';

describe('StatusChip', () => {
  afterEach(cleanup);

  it.each([
    ['good', 'bg-olive/10', 'text-olive'],
    ['attention', 'bg-amber-100', 'text-amber-950'],
    ['neutral', 'bg-background', 'text-muted'],
  ] as const)('uses the %s tone colors', (tone, fill, text) => {
    render(<StatusChip tone={tone}>Status</StatusChip>);
    const chip = screen.getByText('Status');

    expect(chip.className).toContain(fill);
    expect(chip.className).toContain(text);
    expect(chip.className).toContain('rounded-full');
    expect(chip.className).toContain('text-xs');
  });

  it('defaults to neutral and has a large size for standalone status', () => {
    render(<StatusChip size="lg">Optional</StatusChip>);
    const chip = screen.getByText('Optional');

    expect(chip.className).toContain('bg-background');
    expect(chip.className).toContain('px-3');
    expect(chip.className).toContain('py-1.5');
    expect(chip.className).toContain('text-sm');
  });
});
