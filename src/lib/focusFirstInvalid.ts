const OPEN_DIALOG = 'dialog[open], [role="dialog"], [role="alertdialog"]';

/**
 * Focuses the first `aria-invalid="true"` field after a failed submit.
 * Searches `container`, else the topmost open dialog (such as a `Drawer`),
 * else the whole document. Call it once the errors have rendered, for example
 * after `flushSync(() => setErrors(next))`. Returns the focused field, if any.
 */
export function focusFirstInvalid(container?: ParentNode): HTMLElement | null {
  const dialogs = document.querySelectorAll(OPEN_DIALOG);
  const root = container ?? dialogs[dialogs.length - 1] ?? document;
  const field = root.querySelector<HTMLElement>(
    '[aria-invalid="true"]:not(:disabled)',
  );
  field?.focus();
  return field;
}
