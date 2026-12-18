import type { ComponentPropsWithRef } from 'react';
import { control } from '../features/products/utils/classNames';

type InputProps = ComponentPropsWithRef<'input'> & {
  /** Decimal keypad on phones and no autofill, for prices and quantities. */
  numeric?: boolean;
};

const numericProps = { inputMode: 'decimal', autoComplete: 'off' } as const;

export default function Input({
  numeric = false,
  className,
  ...props
}: InputProps) {
  return (
    <input
      {...(numeric ? numericProps : undefined)}
      {...props}
      className={className ? `${control} ${className}` : control}
    />
  );
}
