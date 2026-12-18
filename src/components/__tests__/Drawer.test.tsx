// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Drawer from '../Drawer';

function Harness() {
  const [isOpen, setIsOpen] = useState(false);
  const [isChildOpen, setIsChildOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open price form
      </button>
      {isOpen && (
        <Drawer
          title="Log a price"
          closeLabel="Close price form"
          onClose={() => setIsOpen(false)}
        >
          <input aria-label="Price" />
          <button type="button" onClick={() => setIsChildOpen(true)}>
            Add store
          </button>
          {isChildOpen && (
            <Drawer
              title="New store"
              closeLabel="Close store form"
              onClose={() => setIsChildOpen(false)}
            >
              <input aria-label="Store name" />
            </Drawer>
          )}
        </Drawer>
      )}
    </>
  );
}

/** jsdom does not enforce `inert`, so check for an inert ancestor instead. */
function isInert(element: Element) {
  return element.closest('[inert]') !== null;
}

function mockPointer(pointer: 'fine' | 'coarse') {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === `(pointer: ${pointer})`,
      media: query,
    })),
  );
}

describe('Drawer', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    document.body.style.overflow = 'auto';
  });

  afterEach(() => {
    cleanup();
    root.remove();
    document.body.removeAttribute('style');
    vi.unstubAllGlobals();
  });

  function renderHarness() {
    const user = userEvent.setup();
    render(<Harness />, { container: root });
    return user;
  }

  it('keeps focus inside the open drawer and returns it to the opener on close', async () => {
    mockPointer('fine');
    const user = renderHarness();
    const opener = screen.getByRole('button', { name: 'Open price form' });

    await user.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Log a price' });
    expect(root.contains(dialog)).toBe(false);
    expect(root.hasAttribute('inert')).toBe(true);
    expect(isInert(opener)).toBe(true);
    expect(isInert(dialog)).toBe(false);
    expect(document.activeElement).toBe(
      within(dialog).getByRole('textbox', { name: 'Price' }),
    );
    expect(document.body.style.overflow).toBe('hidden');

    await user.click(
      within(dialog).getByRole('button', { name: 'Close price form' }),
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(root.hasAttribute('inert')).toBe(false);
    expect(document.body.style.overflow).toBe('auto');
    expect(document.activeElement).toBe(opener);
  });

  it('focuses the panel instead of a field on touch screens', async () => {
    mockPointer('coarse');
    const user = renderHarness();

    await user.click(screen.getByRole('button', { name: 'Open price form' }));

    expect(document.activeElement).toBe(
      screen.getByRole('dialog', { name: 'Log a price' }),
    );
  });

  it('restores the page when it unmounts while open', async () => {
    const user = renderHarness();

    await user.click(screen.getByRole('button', { name: 'Open price form' }));
    expect(root.hasAttribute('inert')).toBe(true);

    cleanup();

    expect(root.hasAttribute('inert')).toBe(false);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('makes a parent drawer inert while a nested drawer is open', async () => {
    mockPointer('fine');
    const user = renderHarness();
    const opener = screen.getByRole('button', { name: 'Open price form' });

    await user.click(opener);
    const parent = screen.getByRole('dialog', { name: 'Log a price' });
    const childOpener = within(parent).getByRole('button', {
      name: 'Add store',
    });
    await user.click(childOpener);

    const child = screen.getByRole('dialog', { name: 'New store' });
    expect(isInert(parent)).toBe(true);
    expect(isInert(child)).toBe(false);
    expect(document.activeElement).toBe(
      within(child).getByRole('textbox', { name: 'Store name' }),
    );

    // Escape closes only the newest drawer.
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'New store' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Log a price' })).toBe(parent);
    expect(isInert(parent)).toBe(false);
    expect(document.activeElement).toBe(childOpener);
    expect(root.hasAttribute('inert')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(root.hasAttribute('inert')).toBe(false);
    expect(document.body.style.overflow).toBe('auto');
    expect(document.activeElement).toBe(opener);
  });
});
