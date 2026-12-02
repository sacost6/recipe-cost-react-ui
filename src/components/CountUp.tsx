import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: number | undefined;
  padded?: boolean;
  className?: string;
}

export default function CountUp({
  value,
  padded = false,
  className = '',
}: CountUpProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const previousValue = useRef(0);

  useEffect(() => {
    if (value === undefined) return;

    const targetValue = value;
    const from = previousValue.current;
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    const startedAt = performance.now();
    const duration = prefersReducedMotion ? 0 : 600;
    let frame = 0;

    function update(now: number) {
      const progress =
        duration === 0 ? 1 : Math.min((now - startedAt) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      const next = Math.round(from + (targetValue - from) * easedProgress);
      previousValue.current = next;
      setDisplayValue(next);

      if (progress < 1) frame = window.requestAnimationFrame(update);
    }

    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  const formatted =
    value === undefined
      ? '—'
      : padded
        ? String(displayValue).padStart(2, '0')
        : displayValue;

  return (
    <span className={`font-mono tabular-nums lining-nums ${className}`}>
      {formatted}
    </span>
  );
}
