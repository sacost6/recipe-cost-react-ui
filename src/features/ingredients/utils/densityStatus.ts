import type { UnitType } from '../../products/types/productTypes';
import type {
  ConversionCheckUse,
  IngredientDensity,
} from '../types/densityTypes';

export type DensityStatus =
  'checking' | 'confirmed' | 'default' | 'needed' | 'optional' | 'unknown';

export type Measure = 'weight' | 'volume';

export interface DensityStatusResult {
  status: DensityStatus;
  /**
   * When `needed`, which recipe mixes volume and weight. When `optional`
   * because the ingredient's own conversions cover the mix, says so.
   */
  reason: string | null;
}

/** The measure density converts to, or null for count units. */
export function oppositeMeasure(unitType: UnitType): Measure | null {
  if (unitType === 'volume') return 'weight';
  if (unitType === 'weight') return 'volume';
  return null;
}

/**
 * Density is needed when a recipe line and one of the ingredient's products
 * could be linked only by a density. The pricing service's conversion check
 * says which pairs those are, by the rules it costs recipes with, so this page
 * and the recipe builder agree. Cups of milk sold by the gallon don't need it.
 *
 * `uses` is null when the check couldn't be made.
 */
export function getDensityStatus({
  density,
  isLoading,
  uses,
}: {
  density: Pick<IngredientDensity, 'source'> | null;
  isLoading: boolean;
  uses: readonly ConversionCheckUse[] | null;
}): DensityStatusResult {
  if (density) {
    return {
      status: density.source === 'shared' ? 'default' : 'confirmed',
      reason: null,
    };
  }
  if (isLoading) return { status: 'checking', reason: null };
  if (uses === null) return { status: 'unknown', reason: null };

  const needing = uses.flatMap((use) =>
    use.products
      .filter((product) => product.missing === 'density')
      .map((product) => ({ use, product })),
  );
  if (needing.length === 0) {
    const coveredByConversions = uses.some((use) =>
      use.products.some(
        (product) =>
          product.route === 'conversion' && product.unitType !== use.unitType,
      ),
    );
    return {
      status: 'optional',
      reason: coveredByConversions
        ? 'Its own unit conversions already cover how your recipes measure it.'
        : null,
    };
  }

  const first = needing[0];
  const lineMeasure = first.use.unitType;
  const recipeNames = [
    ...new Set(
      needing
        .filter(({ use }) => use.unitType === lineMeasure)
        .map(({ use }) => use.recipeName),
    ),
  ];
  const others = recipeNames.length - 1;
  const subject =
    others === 0
      ? `${recipeNames[0]} measures`
      : `${recipeNames[0]} and ${others} other ${others === 1 ? 'recipe' : 'recipes'} measure`;

  return {
    status: 'needed',
    reason: `${subject} it by ${lineMeasure}, but its products are sold by ${first.product.unitType}.`,
  };
}

export const densityStatusChip: Record<
  DensityStatus,
  { label: string; className: string }
> = {
  checking: { label: 'Checking…', className: 'bg-background text-muted' },
  confirmed: { label: 'Confirmed', className: 'bg-olive/10 text-olive' },
  default: { label: 'USDA default', className: 'bg-olive/10 text-olive' },
  needed: { label: 'Needed', className: 'bg-amber-100 text-amber-950' },
  optional: { label: 'Not needed', className: 'bg-background text-muted' },
  unknown: { label: "Couldn't check", className: 'bg-background text-muted' },
};
