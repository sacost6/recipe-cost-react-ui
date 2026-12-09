export const landingRecipeData = {
  servings: 4,
  pastaPrice: 2.1,
  alternatePastaPrice: 3,
  recipeLines: {
    chickpeas: 1.35,
    oliveOil: 1.68,
    tomatoes: 1.2,
    herbs: 0.32,
  },
  packagePrices: {
    oliveOil: 8.4,
    flour: 2.19,
    chickpeas: 1.35,
  },
} as const;

export function getNextPastaPrice(currentPrice: number): number {
  return currentPrice === landingRecipeData.pastaPrice
    ? landingRecipeData.alternatePastaPrice
    : landingRecipeData.pastaPrice;
}

export function getRecipeTotal(pastaPrice: number): number {
  const { chickpeas, oliveOil, tomatoes, herbs } = landingRecipeData.recipeLines;
  return pastaPrice + chickpeas + oliveOil + tomatoes + herbs;
}

export function getRecipeCostPerServing(pastaPrice: number): number {
  return (
    Math.round(
      (getRecipeTotal(pastaPrice) / landingRecipeData.servings) * 100,
    ) / 100
  );
}

export function getOliveOilShareCents(): number {
  return Math.round(
    (landingRecipeData.recipeLines.oliveOil / landingRecipeData.servings) * 100,
  );
}

export function getPackageBasketTotal(pastaPrice: number): number {
  const { oliveOil, flour, chickpeas } = landingRecipeData.packagePrices;
  return pastaPrice + oliveOil + flour + chickpeas;
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}
