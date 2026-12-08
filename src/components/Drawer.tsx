import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Button from './Button';

interface DrawerProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

/** Right-side slide-over dialog used for create/edit forms. */
export default function Drawer({
  title,
  closeLabel,
  onClose,
  children,
}: DrawerProps) {
  const headingId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const firstField =
      panel?.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ??
      panel?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      );
    (firstField ?? panel)?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-end">
      <button
        type="button"
        aria-label={closeLabel}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-ink/35"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-[40rem] flex-col overflow-y-auto bg-background shadow-2xl focus:outline-none"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-7">
          <h2
            id={headingId}
            className="mb-0 mt-0 font-serif text-2xl text-text"
          >
            {title}
          </h2>
          <Button
            type="button"
            variant="plain"
            aria-label={closeLabel}
            onClick={onClose}
            className="rounded-full px-3 py-2 text-muted hover:bg-background hover:text-text"
          >
            ×
          </Button>
        </header>
        <div className="p-5 sm:p-7">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
