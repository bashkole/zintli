/**
 * Unit Conversion System
 * Handles complex conversions between units, equivalents, and supplier pack sizes
 */

export interface UnitConversion {
  fromUnit: string;
  toUnit: string;
  factor: number;
  ingredient?: string;  // Specific to ingredient (e.g., eggs)
}

export interface IngredientEquivalent {
  ingredientName: string;
  baseUnit: string;          // Preferred unit (e.g., "unit" for eggs)
  baseQuantity: number;      // Amount in base unit (e.g., 1)
  equivalentUnit: string;    // Equivalent unit (e.g., "g")
  equivalentQuantity: number; // Amount in equivalent (e.g., 50)
  notes?: string;
}

export interface SupplierPackSize {
  ingredientName: string;
  supplierName: string;
  packSize: number;          // Units per pack (e.g., 12 eggs)
  packUnit: string;          // Unit of pack (e.g., "eggs")
  packWeight?: number;       // Total weight if applicable (e.g., 600g)
  costPerPack: number;       // Cost of the pack
  notes?: string;
}

export interface RecipeYield {
  quantity: number;          // e.g., 4
  unit: string;              // e.g., "portions" or "pcs"
  equivalents: YieldEquivalent[];  // Multiple equivalents
}

export interface YieldEquivalent {
  quantity: number;          // e.g., 1
  unit: string;              // e.g., "pizza" or "kg"
  notes?: string;
}

// Common conversions database
export const STANDARD_CONVERSIONS: UnitConversion[] = [
  // Weight conversions
  { fromUnit: 'kg', toUnit: 'g', factor: 1000 },
  { fromUnit: 'g', toUnit: 'kg', factor: 0.001 },
  { fromUnit: 'lb', toUnit: 'g', factor: 453.592 },
  { fromUnit: 'oz', toUnit: 'g', factor: 28.3495 },
  
  // Volume conversions
  { fromUnit: 'l', toUnit: 'ml', factor: 1000 },
  { fromUnit: 'ml', toUnit: 'l', factor: 0.001 },
  { fromUnit: 'cup', toUnit: 'ml', factor: 240 },
  { fromUnit: 'tbsp', toUnit: 'ml', factor: 15 },
  { fromUnit: 'tsp', toUnit: 'ml', factor: 5 },
  
  // Count-based (when not ingredient-specific)
  { fromUnit: 'dozen', toUnit: 'unit', factor: 12 },
  { fromUnit: 'unit', toUnit: 'dozen', factor: 1/12 },
];

// Ingredient-specific conversions (examples)
export const INGREDIENT_EQUIVALENTS: IngredientEquivalent[] = [
  {
    ingredientName: 'eggs',
    baseUnit: 'unit',
    baseQuantity: 1,
    equivalentUnit: 'g',
    equivalentQuantity: 50,
    notes: 'Average large egg weight',
  },
  {
    ingredientName: 'eggs',
    baseUnit: 'dozen',
    baseQuantity: 1,
    equivalentUnit: 'g',
    equivalentQuantity: 600,
    notes: '12 eggs at 50g each',
  },
  {
    ingredientName: 'butter',
    baseUnit: 'stick',
    baseQuantity: 1,
    equivalentUnit: 'g',
    equivalentQuantity: 113,
    notes: 'US butter stick',
  },
  {
    ingredientName: 'flour',
    baseUnit: 'cup',
    baseQuantity: 1,
    equivalentUnit: 'g',
    equivalentQuantity: 120,
    notes: 'All-purpose flour',
  },
];

// Supplier pack sizes (examples)
export const SUPPLIER_PACK_SIZES: SupplierPackSize[] = [
  {
    ingredientName: 'eggs',
    supplierName: 'Fresh Foods Co.',
    packSize: 12,
    packUnit: 'eggs',
    packWeight: 600,
    costPerPack: 4.50,
    notes: 'Standard carton',
  },
  {
    ingredientName: 'eggs',
    supplierName: 'Bulk Suppliers Inc.',
    packSize: 24,
    packUnit: 'eggs',
    packWeight: 1200,
    costPerPack: 8.00,
    notes: 'Bulk carton',
  },
  {
    ingredientName: 'flour',
    supplierName: 'Bakery Supply',
    packSize: 25,
    packUnit: 'kg',
    costPerPack: 18.75,
    notes: 'Commercial bag',
  },
];

/**
 * Convert between units
 */
export function convertUnits(
  amount: number,
  fromUnit: string,
  toUnit: string,
  ingredientName?: string
): number | null {
  if (fromUnit === toUnit) return amount;
  
  // Check ingredient-specific conversions first
  if (ingredientName) {
    const specific = INGREDIENT_EQUIVALENTS.find(
      eq => eq.ingredientName.toLowerCase() === ingredientName.toLowerCase()
        && eq.baseUnit === fromUnit
        && eq.equivalentUnit === toUnit
    );
    
    if (specific) {
      return (amount / specific.baseQuantity) * specific.equivalentQuantity;
    }
  }
  
  // Check standard conversions
  const conversion = STANDARD_CONVERSIONS.find(
    c => c.fromUnit === fromUnit && c.toUnit === toUnit
  );
  
  if (conversion) {
    return amount * conversion.factor;
  }
  
  // Try reverse conversion
  const reverseConversion = STANDARD_CONVERSIONS.find(
    c => c.fromUnit === toUnit && c.toUnit === fromUnit
  );
  
  if (reverseConversion) {
    return amount / reverseConversion.factor;
  }
  
  return null;  // Conversion not found
}

/**
 * Calculate unit cost from pack cost
 */
export function calculateUnitCost(
  ingredientName: string,
  supplierName: string
): number | null {
  const packInfo = SUPPLIER_PACK_SIZES.find(
    ps => ps.ingredientName.toLowerCase() === ingredientName.toLowerCase()
      && ps.supplierName === supplierName
  );
  
  if (!packInfo) return null;
  
  return packInfo.costPerPack / packInfo.packSize;
}

/**
 * Convert recipe requirement to shopping list quantity
 * Example: Recipe needs 200g eggs → Calculate how many eggs (units) needed
 */
export function convertRecipeToShoppingUnit(
  amount: number,
  recipeUnit: string,
  ingredientName: string,
  preferredShoppingUnit: string
): { amount: number; unit: string } | null {
  const converted = convertUnits(amount, recipeUnit, preferredShoppingUnit, ingredientName);
  
  if (converted !== null) {
    return { amount: converted, unit: preferredShoppingUnit };
  }
  
  return null;
}

/**
 * Calculate packs needed from supplier
 * Example: Need 50 eggs → Need to order (50 / 12) = 5 packs (rounded up)
 */
export function calculatePacksNeeded(
  amount: number,
  unit: string,
  ingredientName: string,
  supplierName: string
): { packs: number; totalCost: number; packSize: number } | null {
  const packInfo = SUPPLIER_PACK_SIZES.find(
    ps => ps.ingredientName.toLowerCase() === ingredientName.toLowerCase()
      && ps.supplierName === supplierName
  );
  
  if (!packInfo) return null;
  
  // Convert amount to pack unit if different
  let amountInPackUnits = amount;
  if (unit !== packInfo.packUnit) {
    const converted = convertUnits(amount, unit, packInfo.packUnit, ingredientName);
    if (converted === null) return null;
    amountInPackUnits = converted;
  }
  
  // Calculate packs needed (round up)
  const packsNeeded = Math.ceil(amountInPackUnits / packInfo.packSize);
  const totalCost = packsNeeded * packInfo.costPerPack;
  
  return {
    packs: packsNeeded,
    totalCost,
    packSize: packInfo.packSize,
  };
}

export default {
  convertUnits,
  calculateUnitCost,
  convertRecipeToShoppingUnit,
  calculatePacksNeeded,
};

