import { useId } from 'react';
import type { ReactNode } from 'react';

/** Props `Field` hands to its control so the label, hint and error stay linked. */
export interface FieldControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  /** Message shown under the control; any truthy value marks it invalid. */
  error?: ReactNode;
  /** Overrides the generated control id. */
  id?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * A label, the control, an optional hint and the field's error (DESIGN.md §7.4).
 *
 * ```tsx
 * <Field label="Price" error={errors.price}>
 *   {(control) => <Input {...control} numeric value={price} onChange={...} />}
 * </Field>
 * ```
 */
export default function Field({
  label,
  hint,
  error,
  id,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const hasHint = Boolean(hint);
  const invalid = Boolean(error);
  const describedBy =
    [invalid && errorId, hasHint && hintId].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className={className}>
      <label
        htmlFor={controlId}
        className="mb-1.5 block text-sm font-medium text-muted"
      >
        {label}
      </label>
      {children({
        id: controlId,
        'aria-invalid': invalid || undefined,
        'aria-describedby': describedBy,
      })}
      {hasHint && (
        <p id={hintId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {/* Polite, not role="alert": after a failed submit several fields can
          fail at once, and assertive alerts would talk over the focused one. */}
      <div aria-live="polite">
        {invalid && (
          <p id={errorId} className="mt-1 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
