import { describe, expect, it } from 'vitest';
import { getDensityStatus } from '../utils/densityStatus';
import type {
  ConversionCheckProduct,
  ConversionCheckUse,
} from '../types/densityTypes';

type Unit = Pick<ConversionCheckUse, 'unitId' | 'unitType' | 'unit'>;

const pound: Unit = { unitId: 7, unitType: 'weight', unit: 'lb' };
const gram: Unit = { unitId: 1, unitType: 'weight', unit: 'g' };
const cup: Unit = { unitId: 12, unitType: 'volume', unit: 'cup' };
const tablespoon: Unit = { unitId: 10, unitType: 'volume', unit: 'tbsp' };
const gallon: Unit = { unitId: 15, unitType: 'volume', unit: 'gal' };
const each: Unit = { unitId: 3, unitType: 'count', unit: 'ea' };

// A product as the conversion check returns it, with its route or gap.
function product(
  unit: Unit,
  result: Pick<ConversionCheckProduct, 'route' | 'missing'>,
): ConversionCheckProduct {
  return {
    productId: `p-${unit.unitId}`,
    productName: `Sold by ${unit.unit}`,
    ...unit,
    ...result,
  };
}

const needsDensity = { route: null, missing: 'density' } as const;
const standard = { route: 'standard', missing: null } as const;
const byConversion = { route: 'conversion', missing: null } as const;

let nextLine = 0;
function use(
  recipeName: string,
  unit: Unit,
  products: ConversionCheckProduct[],
): ConversionCheckUse {
  nextLine += 1;
  return {
    recipeIngredientId: String(nextLine),
    recipeId: recipeName,
    recipeName,
    ...unit,
    products,
  };
}

function status(
  uses: ConversionCheckUse[] | null,
  {
    density = null as { source: 'user' | 'shared' } | null,
    isLoading = false,
  } = {},
) {
  return getDensityStatus({ density, isLoading, uses });
}

describe('getDensityStatus', () => {
  it("is confirmed whenever the user's own density exists", () => {
    expect(
      status([use('Pesto', cup, [product(pound, needsDensity)])], {
        density: { source: 'user' },
      }),
    ).toEqual({ status: 'confirmed', reason: null });
  });

  it('is the USDA default when only the shared density applies', () => {
    expect(status([], { density: { source: 'shared' } })).toEqual({
      status: 'default',
      reason: null,
    });
  });

  it('is checking while its inputs load', () => {
    expect(status(null, { isLoading: true }).status).toBe('checking');
  });

  it('is unknown when the check could not be made', () => {
    expect(status(null)).toEqual({ status: 'unknown', reason: null });
  });

  it('is needed when a product could be linked only by a density', () => {
    expect(status([use('Pesto', cup, [product(pound, needsDensity)])])).toEqual(
      {
        status: 'needed',
        reason:
          'Pesto measures it by volume, but its products are sold by weight.',
      },
    );
  });

  it('is needed the other way round too', () => {
    expect(
      status([use('Bread', gram, [product(cup, needsDensity)])]).reason,
    ).toBe('Bread measures it by weight, but its products are sold by volume.');
  });

  it('is not needed for cups of something sold by the gallon', () => {
    expect(status([use('Pancakes', cup, [product(gallon, standard)])])).toEqual(
      { status: 'optional', reason: null },
    );
  });

  it('is not needed when a count line needs an item weight instead', () => {
    expect(
      status([
        use('Omelette', each, [
          product(pound, { route: null, missing: 'item_weight' }),
        ]),
      ]).status,
    ).toBe('optional');
  });

  it('is not needed before any recipe or product exists', () => {
    expect(status([]).status).toBe('optional');
    expect(status([use('Pesto', cup, [])]).status).toBe('optional');
  });

  it("says when the ingredient's own conversions cover a mix of measures", () => {
    expect(status([use('Pesto', cup, [product(pound, byConversion)])])).toEqual(
      {
        status: 'optional',
        reason:
          'Its own unit conversions already cover how your recipes measure it.',
      },
    );
  });

  it('is still needed when only some products are covered', () => {
    expect(
      status([
        use('Pesto', cup, [
          product(gram, byConversion),
          product(pound, needsDensity),
        ]),
      ]).status,
    ).toBe('needed');
  });

  it('names the first recipe and counts the others', () => {
    expect(
      status([
        use('Pesto', cup, [product(pound, needsDensity)]),
        use('Pesto', cup, [product(pound, needsDensity)]),
        use('Dressing', cup, [product(pound, needsDensity)]),
        use('Focaccia', tablespoon, [product(pound, needsDensity)]),
        use('Soup', gallon, [product(gallon, standard)]),
      ]).reason,
    ).toBe(
      'Pesto and 2 other recipes measure it by volume, but its products are sold by weight.',
    );
  });
});
