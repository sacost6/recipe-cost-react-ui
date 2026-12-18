import type { ProductPrice } from '../types/productPriceTypes';
import type { Product, Unit } from '../types/productTypes';
import type { UnitPrice } from '../../../lib/format';

export function getPackageUnitPrice(
  price: ProductPrice | string,
  product: Product,
  unit: Unit | undefined,
  densityGramsPerMl?: number | null,
): UnitPrice | null {
  if (!unit) return null;

  const packageQuantity = Number(product.packageQuantity);
  const priceAmount = Number(typeof price === 'string' ? price : price.price);
  const conversionToBase = Number(unit.conversionToBase);
  if (
    !Number.isFinite(packageQuantity) ||
    packageQuantity <= 0 ||
    !Number.isFinite(priceAmount) ||
    priceAmount < 0 ||
    !Number.isFinite(conversionToBase) ||
    packageQuantity * conversionToBase <= 0
  ) {
    return null;
  }

  let baseQuantity = packageQuantity * conversionToBase;
  let unitLabel = 'ea';

  if (unit.unitType === 'weight') {
    unitLabel = 'g';
  } else if (unit.unitType === 'volume') {
    if (densityGramsPerMl && densityGramsPerMl > 0) {
      baseQuantity *= densityGramsPerMl;
      unitLabel = 'g';
    } else {
      unitLabel = 'mL';
    }
  }

  return {
    amount: priceAmount / baseQuantity,
    currencyCode: typeof price === 'string' ? 'USD' : price.currencyCode,
    unitLabel,
  };
}
