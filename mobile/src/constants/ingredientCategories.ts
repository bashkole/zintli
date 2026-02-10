/**
 * Standard ingredient categories used across create/edit ingredient and filters.
 */
export const INGREDIENT_CATEGORIES = [
  'Produce',
  'Dairy',
  'Dry stock',
  'Frozen',
  'Fish',
  'Meat',
  'Cleaning',
  'Beverages',
  'Non Food',
] as const;

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];
