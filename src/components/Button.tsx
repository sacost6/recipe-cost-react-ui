import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'plain';

type SharedProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
};

// Keep native attributes, event targets, and refs specific to each element.
type NativeButtonProps = SharedProps &
  ComponentPropsWithRef<'button'> & {
    to?: never;
    href?: never;
  };

type RouterButtonProps = SharedProps &
  ComponentPropsWithRef<typeof Link> & {
    href?: never;
    disabled?: boolean;
  };

type AnchorButtonProps = SharedProps &
  ComponentPropsWithRef<'a'> & {
    to?: never;
    href: string;
    disabled?: boolean;
  };

type ButtonProps = NativeButtonProps | RouterButtonProps | AnchorButtonProps;

// Focus shows for keyboard users only (DESIGN.md §6). 44px tall on touch.
const focusStyles =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const baseStyles = `inline-flex min-h-11 items-center justify-center font-bold rounded-xl transition duration-150 sm:min-h-9 ${focusStyles}`;

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary hover:bg-primary-hover text-white px-6 py-3 shadow-md shadow-primary/20',
  secondary:
    'bg-surface hover:bg-background border border-border text-text px-6 py-3 shadow-xs',
  destructive:
    'bg-red-700 hover:bg-red-800 text-white px-6 py-3 shadow-md shadow-red-700/20',
  plain: focusStyles,
};

export default function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    className = '',
    disabled = false,
    ...elementProps
  } = props;

  const combinedClasses = [
    variant === 'plain' ? '' : baseStyles,
    variants[variant],
    'disabled:cursor-not-allowed disabled:opacity-75',
    disabled ? 'cursor-not-allowed opacity-75' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (elementProps.to !== undefined) {
    const { onClick, tabIndex, ...linkProps } = elementProps;

    return (
      <Link
        {...linkProps}
        className={combinedClasses}
        aria-disabled={disabled || linkProps['aria-disabled']}
        tabIndex={disabled ? -1 : tabIndex}
        onClick={(event) => {
          if (disabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }

          onClick?.(event);
        }}
      />
    );
  }

  if (elementProps.href !== undefined) {
    const { href, onClick, tabIndex, ...anchorProps } = elementProps;

    return (
      <a
        {...anchorProps}
        href={disabled ? undefined : href}
        className={combinedClasses}
        aria-disabled={disabled || anchorProps['aria-disabled']}
        tabIndex={disabled ? -1 : tabIndex}
        onClick={(event) => {
          if (disabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }

          onClick?.(event);
        }}
      />
    );
  }

  const { type = 'button', ...buttonProps } = elementProps;

  return (
    <button
      {...buttonProps}
      type={type}
      className={combinedClasses}
      disabled={disabled}
    />
  );
}
