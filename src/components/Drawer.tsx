import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Button from './Button';

interface DrawerProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Open drawer layers, oldest first. Only the newest one is interactive: the
 * app root (`#root`) and every older drawer are made `inert`, which keeps Tab
 * focus and pointer input inside the newest drawer without a focus trap.
 */
const openLayers: HTMLElement[] = [];
let rootWasInert = false;
let savedBodyStyle = { overflow: '', paddingRight: '' };

function syncLayers() {
  const top = openLayers.at(-1);
  for (const layer of openLayers) layer.toggleAttribute('inert', layer !== top);
}

function lockPage() {
  const root = document.getElementById('root');
  rootWasInert = root?.hasAttribute('inert') ?? false;
  root?.setAttribute('inert', '');

  const { style } = document.body;
  savedBodyStyle = {
    overflow: style.overflow,
    paddingRight: style.paddingRight,
  };
  // Keep the page from shifting sideways when its scrollbar disappears.
  const scrollbarWidth =
    window.innerWidth - document.documentElement.clientWidth;
  if (scrollbarWidth > 0) style.paddingRight = `${scrollbarWidth}px`;
  style.overflow = 'hidden';
}

function unlockPage() {
  if (!rootWasInert) document.getElementById('root')?.removeAttribute('inert');
  Object.assign(document.body.style, savedBodyStyle);
}

function openLayer(layer: HTMLElement) {
  if (openLayers.length === 0) lockPage();
  openLayers.push(layer);
  syncLayers();
}

function closeLayer(layer: HTMLElement) {
  const index = openLayers.indexOf(layer);
  if (index === -1) return;
  openLayers.splice(index, 1);
  layer.removeAttribute('inert');
  syncLayers();
  if (openLayers.length === 0) unlockPage();
}

/**
 * Autofocusing a field on a touch screen opens the keyboard while the drawer
 * is still appearing, so only do it for mouse users. Without matchMedia
 * (old browsers, jsdom) keep the desktop behaviour.
 */
function prefersFieldAutofocus() {
  return window.matchMedia?.('(pointer: fine)').matches ?? true;
}

/** Right-side slide-over dialog used for create/edit forms. */
export default function Drawer({
  title,
  closeLabel,
  onClose,
  children,
}: DrawerProps) {
  const headingId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    const panel = panelRef.current;
    if (!layer || !panel) return;

    // Capture the opener before #root (or a parent drawer) turns inert.
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    openLayer(layer);

    const firstField = prefersFieldAutofocus()
      ? (panel.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ??
        panel.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        ))
      : null;
    (firstField ?? panel).focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      // Only the newest drawer closes; a parent waits for its own Escape.
      if (event.key !== 'Escape' || openLayers.at(-1) !== layer) return;
      onCloseRef.current();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Release inert first: an element inside an inert tree can't take focus.
      closeLayer(layer);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div ref={layerRef} className="fixed inset-0 z-[70] flex justify-end">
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
        className="relative z-10 flex h-full w-full max-w-[40rem] flex-col overflow-y-auto overscroll-contain bg-background shadow-2xl focus:outline-none"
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
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-background hover:text-text pointer-coarse:size-11"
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
