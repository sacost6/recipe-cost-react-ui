const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const quantityFormatter = new Intl.NumberFormat('en-US', {
  style: 'decimal',
  maximumFractionDigits: 4,
});

const densityFormatter = new Intl.NumberFormat('en-US', {
  style: 'decimal',
  maximumFractionDigits: 3,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatQuantity(value: number): string {
  return quantityFormatter.format(value);
}

/**
 * Formats a density in g/mL for reading. The API sends densities as decimal
 * strings with up to 28 places ("0.5283441047162968307597998432").
 */
export function formatDensity(gramsPerMl: string | number): string {
  return densityFormatter.format(Number(gramsPerMl));
}
