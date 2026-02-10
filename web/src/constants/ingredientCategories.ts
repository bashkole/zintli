/**
 * Ingredient categories aligned with mobile app.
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
  'Uncategorized',
] as const

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number]
