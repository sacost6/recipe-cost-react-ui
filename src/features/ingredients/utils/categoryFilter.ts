import type { Ingredient } from '../types';

/** Category filter value that matches ingredients without a category. */
export const UNCATEGORIZED_FILTER = 'none';

export interface CategoryFilterOption {
  /** '' for all, a categoryId string, or UNCATEGORIZED_FILTER. */
  value: string;
  label: string;
  count: number;
}

/**
 * Filter options for the categories the user's ingredients actually use,
 * alphabetical, with "Uncategorized" last when any ingredient has no category.
 */
export function buildCategoryFilterOptions(
  ingredients: Ingredient[],
): CategoryFilterOption[] {
  const byCategory = new Map<string, CategoryFilterOption>();
  let uncategorized = 0;

  for (const ingredient of ingredients) {
    if (ingredient.categoryId === null) {
      uncategorized += 1;
      continue;
    }
    const value = String(ingredient.categoryId);
    const existing = byCategory.get(value);
    if (existing) {
      existing.count += 1;
    } else {
      byCategory.set(value, {
        value,
        label: ingredient.category?.name ?? 'Category',
        count: 1,
      });
    }
  }

  const options: CategoryFilterOption[] = [
    { value: '', label: 'All', count: ingredients.length },
    ...[...byCategory.values()].sort((a, b) => a.label.localeCompare(b.label)),
  ];
  if (uncategorized > 0) {
    options.push({
      value: UNCATEGORIZED_FILTER,
      label: 'Uncategorized',
      count: uncategorized,
    });
  }
  return options;
}

export function matchesCategoryFilter(
  ingredient: Ingredient,
  filter: string,
): boolean {
  if (filter === '') return true;
  if (filter === UNCATEGORIZED_FILTER) return ingredient.categoryId === null;
  return String(ingredient.categoryId) === filter;
}
