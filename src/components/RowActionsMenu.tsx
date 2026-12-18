import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface RowActionsMenuProps {
  /** Accessible name for the trigger, e.g. "More actions for Sugar". */
  label: string;
  disabled?: boolean;
  /** Menu items. Receives `close` so an item can dismiss the menu. */
  children: (close: () => void) => ReactNode;
}

export const rowActionsMenuItemClassName =
  'flex w-full items-center rounded-md px-3 py-2 text-left text-sm font-medium text-text transition-colors hover:bg-background focus-visible:bg-background focus-visible:outline-none';

/**
 * A "⋯" disclosure button for per-row actions. Always visible at 75% opacity,
 * full opacity when the row is hovered or focused, the menu is open, or on
 * touch screens. 44px on small screens.
 */
export default function RowActionsMenu({
  label,
  disabled = false,
  children,
}: RowActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      // A confirmation <dialog> inside the menu handles its own Escape.
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) {
        return;
      }
      setIsOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} data-row-actions className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        className={`inline-flex size-11 items-center justify-center rounded-full text-lg leading-none text-muted transition hover:bg-background hover:text-text hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 sm:size-9 [@media(hover:none)]:opacity-100 ${
          isOpen
            ? 'bg-background text-text opacity-100'
            : 'opacity-75 group-hover:opacity-100 group-focus-within:opacity-100'
        }`}
      >
        <span aria-hidden="true">⋯</span>
      </button>

      <div
        id={panelId}
        hidden={!isOpen}
        className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border border-border bg-surface p-1 shadow-lg"
      >
        {isOpen && children(() => setIsOpen(false))}
      </div>
    </div>
  );
}
