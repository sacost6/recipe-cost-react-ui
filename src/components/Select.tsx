import type { ComponentPropsWithRef } from 'react';
import { control } from '../features/products/utils/classNames';

type SelectProps = ComponentPropsWithRef<'select'>;

export default function Select({ className, ...props }: SelectProps) {
  return (
    <select
      {...props}
      className={className ? `${control} ${className}` : control}
    />
  );
}
