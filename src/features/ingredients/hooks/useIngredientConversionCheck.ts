import { useEffect, useState } from 'react';
import { getIngredientConversionCheck } from '../api';
import type { IngredientConversionCheck } from '../types/densityTypes';

interface CheckSnapshot {
  key: string;
  check: IngredientConversionCheck | null;
  error: string | null;
}

/**
 * Asks the server which of the ingredient's recipe lines convert to its
 * products. Waits until `enabled`, and asks again whenever `refreshKey`
 * changes, so callers can pass whatever the answer depends on (the density,
 * the products and the recipes).
 */
export function useIngredientConversionCheck(
  ingredientId: string | undefined,
  { enabled, refreshKey }: { enabled: boolean; refreshKey: string },
) {
  const [snapshot, setSnapshot] = useState<CheckSnapshot | null>(null);
  const key = `${ingredientId ?? ''}|${refreshKey}`;

  useEffect(() => {
    if (!ingredientId || !enabled) return;
    let cancelled = false;
    void getIngredientConversionCheck(ingredientId)
      .then((check) => {
        if (!cancelled) setSnapshot({ key, check, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSnapshot({
            key,
            check: null,
            error:
              error instanceof Error
                ? error.message
                : 'Unable to check unit conversions.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, ingredientId, key]);

  const current = snapshot?.key === key ? snapshot : null;

  return {
    check: current?.check ?? null,
    isLoading: Boolean(ingredientId) && current === null,
    error: current?.error ?? null,
  };
}
