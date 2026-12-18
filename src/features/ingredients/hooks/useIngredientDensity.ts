import { useCallback, useEffect, useState } from 'react';
import { getIngredientDensity } from '../api';
import type { IngredientDensity } from '../types/densityTypes';

interface DensitySnapshot {
  ingredientId: string;
  density: IngredientDensity | null;
  error: string | null;
}

/** Loads an ingredient's confirmed density and lets callers replace it after a save. */
export function useIngredientDensity(ingredientId: string | undefined) {
  const [snapshot, setSnapshot] = useState<DensitySnapshot | null>(null);

  useEffect(() => {
    if (!ingredientId) return;
    let cancelled = false;
    void getIngredientDensity(ingredientId)
      .then((density) => {
        if (!cancelled) setSnapshot({ ingredientId, density, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSnapshot({
            ingredientId,
            density: null,
            error:
              error instanceof Error
                ? error.message
                : 'Unable to load the confirmed density.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ingredientId]);

  const current = snapshot?.ingredientId === ingredientId ? snapshot : null;

  const setDensity = useCallback(
    (density: IngredientDensity | null) => {
      if (ingredientId) setSnapshot({ ingredientId, density, error: null });
    },
    [ingredientId],
  );

  return {
    density: current?.density ?? null,
    isLoading: Boolean(ingredientId) && current === null,
    error: current?.error ?? null,
    setDensity,
  };
}
