import type { Product } from '../types/productTypes';

/**
 * Brand + name, without repeating the brand when the product name already
 * starts with it (Kroger often returns names like "Kroger® Pure Cane Sugar").
 */
export function formatProductLabel(
  product: Pick<Product, 'brand' | 'productName'>,
): string {
  const brand = product.brand?.trim();
  const name = product.productName.trim();
  if (!brand) return name;

  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const normalizedBrand = normalize(brand);
  if (normalizedBrand && normalize(name).startsWith(normalizedBrand)) {
    return name;
  }

  return `${brand} ${name}`;
}
