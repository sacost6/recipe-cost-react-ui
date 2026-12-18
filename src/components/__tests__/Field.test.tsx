// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Field from '../Field';
import Input from '../Input';
import Select from '../Select';

afterEach(cleanup);

function SizeField({ error }: { error?: string }) {
  return (
    <Field label="Package size" hint="As printed on the label." error={error}>
      {(control) => <Input {...control} numeric />}
    </Field>
  );
}

describe('Field', () => {
  it('labels its control and links the hint', () => {
    render(<SizeField />);

    const input = screen.getByRole('textbox', {
      name: 'Package size',
      description: 'As printed on the label.',
    });
    expect(screen.getByLabelText('Package size')).toBe(input);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks the control invalid and announces the error next to it', () => {
    const { rerender } = render(<SizeField />);
    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion?.textContent).toBe('');

    rerender(<SizeField error="Enter a size above 0." />);

    const input = screen.getByRole('textbox', {
      name: 'Package size',
      description: 'Enter a size above 0. As printed on the label.',
    });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    // The live region was already mounted, so screen readers hear the change.
    const message = screen.getByText('Enter a size above 0.');
    expect(message.closest('[aria-live="polite"]')).toBe(liveRegion);
    expect(input.getAttribute('aria-describedby')).toContain(message.id);
  });

  it('drops the error link once the error clears', () => {
    const { rerender } = render(<SizeField error="Enter a size above 0." />);
    rerender(<SizeField />);

    const input = screen.getByLabelText('Package size');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(screen.queryByText('Enter a size above 0.')).toBeNull();
    expect(input.getAttribute('aria-describedby')).not.toContain('error');
  });

  it('uses a given id and wires a Select', () => {
    render(
      <Field id="unit" label="Unit" error="Pick a unit.">
        {(control) => (
          <Select {...control} defaultValue="">
            <option value="">Choose…</option>
            <option value="g">g</option>
          </Select>
        )}
      </Field>,
    );

    const select = screen.getByRole('combobox', {
      name: 'Unit',
      description: 'Pick a unit.',
    });
    expect(select.id).toBe('unit');
    expect(select.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Input', () => {
  it('uses the shared control style at 16px on phones', () => {
    render(<Input aria-label="Name" className="pl-8" />);

    const classes = screen.getByLabelText('Name').className.split(' ');
    expect(classes).toContain('text-base');
    expect(classes).toContain('sm:text-sm');
    expect(classes).toContain('border-input-border');
    expect(classes).toContain('pl-8');
  });

  it('opens a decimal keypad without autofill in numeric mode', () => {
    render(
      <>
        <Input aria-label="Price" numeric />
        <Input aria-label="Name" />
      </>,
    );

    const price = screen.getByLabelText('Price');
    expect(price.getAttribute('inputmode')).toBe('decimal');
    expect(price.getAttribute('autocomplete')).toBe('off');
    expect(screen.getByLabelText('Name').hasAttribute('inputmode')).toBe(false);
  });
});
