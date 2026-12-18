// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, describe, expect, it } from 'vitest';
import Field from '../../components/Field';
import Input from '../../components/Input';
import { focusFirstInvalid } from '../focusFirstInvalid';

afterEach(cleanup);

function PriceForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    if (!data.get('price')) next.price = 'Enter a price.';
    if (!data.get('size')) next.size = 'Enter a size.';
    flushSync(() => setErrors(next));
    focusFirstInvalid(event.currentTarget);
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Name">
        {(control) => <Input {...control} name="name" />}
      </Field>
      <Field label="Price" error={errors.price}>
        {(control) => <Input {...control} name="price" numeric />}
      </Field>
      <Field label="Size" error={errors.size}>
        {(control) => <Input {...control} name="size" numeric />}
      </Field>
      <button type="submit">Save</button>
    </form>
  );
}

describe('focusFirstInvalid', () => {
  it('focuses the first invalid field after a failed submit', async () => {
    const user = userEvent.setup();
    render(<PriceForm />);

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Price'));

    await user.type(screen.getByLabelText('Price'), '3.50');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Size'));
  });

  it('searches the topmost open dialog by default', () => {
    render(
      <>
        <input aria-label="Page field" aria-invalid="true" />
        <div role="dialog" aria-label="Edit price">
          <input aria-label="Drawer field" aria-invalid="true" />
        </div>
      </>,
    );

    const focused = focusFirstInvalid();
    expect(focused).toBe(screen.getByLabelText('Drawer field'));
    expect(document.activeElement).toBe(focused);
  });

  it('falls back to the document and returns null when nothing is invalid', () => {
    render(<input aria-label="Page field" aria-invalid="true" />);
    expect(focusFirstInvalid()).toBe(screen.getByLabelText('Page field'));

    cleanup();
    render(<input aria-label="Valid field" />);
    expect(focusFirstInvalid()).toBeNull();
  });
});
