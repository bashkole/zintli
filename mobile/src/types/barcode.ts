/**
 * Barcode and Product System
 * Handles barcodes, products, ingredients, and pricing
 */

export interface Barcode {
  id?: number;
  code: string;  // EAN-13, UPC-A, etc.
  format: string;  // Type of barcode
  ingredient_id: number;
  product_variant_id?: number;
  created_at?: string;
}

export interface ProductVariant {
  id?: number;
  ingredient_id: number;
  barcode: string;
  size: string;  // "330ml", "500ml", "1L"
  price: number;  // Price for this specific variant
  supplier_id?: number;
  supplier_sku?: string;
  created_at?: string;
}

export interface IngredientWithBarcodes {
  id?: number;
  name: string;
  category: string;
  preferred_unit: string;
  tax_type: 'high' | 'low' | 'none';
  
  // UPC for products without barcodes (fresh produce)
  upc?: string;  // Auto-generated unique product code
  
  // Multiple variants with different barcodes and prices
  variants: ProductVariant[];
  
  // Conversion info
  conversion?: {
    base_quantity: number;
    base_unit: string;
    equivalent_quantity: number;
    equivalent_unit: string;
  };
}

export interface ShoppingListItem {
  id?: number;
  shopping_list_id: number;
  ingredient_id: number;
  product_variant_id?: number;  // Specific variant if barcode scanned
  quantity: number;
  unit: string;
  price?: number;  // Price from variant or manual entry
  supplier_id?: number;
  notes?: string;
  barcode?: string;  // The barcode that was scanned
  added_via?: 'scan' | 'manual' | 'recipe';
}

export interface ShoppingList {
  id?: number;
  name: string;
  supplier_id: number;  // MUST have supplier selected
  status: 'draft' | 'submitted' | 'approved' | 'received';
  items: ShoppingListItem[];
  created_at?: string;
  submitted_at?: string;
  approved_at?: string;
}

export interface SupplierProduct {
  id?: number;
  supplier_id: number;
  ingredient_id: number;
  product_variant_id?: number;
  supplier_sku: string;
  supplier_name: string;  // Supplier's name for product
  pack_size: number;
  pack_unit: string;
  price_per_pack: number;
  available: boolean;
  last_ordered?: string;
  created_at?: string;
  approved_via_invoice?: boolean;  // Created after invoice approval
}

/**
 * Generate UPC for products without barcodes
 */
export function generateUPC(ingredientName: string): string {
  // Format: UPC-[INGREDIENT_HASH]
  const hash = ingredientName
    .toLowerCase()
    .replace(/\s+/g, '')
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const timestamp = Date.now().toString().slice(-6);
  return `UPC-${hash}-${timestamp}`;
}

/**
 * Validate barcode format
 */
export function validateBarcode(code: string): { valid: boolean; format: string } {
  // EAN-13
  if (/^\d{13}$/.test(code)) {
    return { valid: true, format: 'EAN-13' };
  }
  
  // UPC-A
  if (/^\d{12}$/.test(code)) {
    return { valid: true, format: 'UPC-A' };
  }
  
  // EAN-8
  if (/^\d{8}$/.test(code)) {
    return { valid: true, format: 'EAN-8' };
  }
  
  // Generated UPC
  if (/^UPC-\d+-\d+$/.test(code)) {
    return { valid: true, format: 'UPC-GENERATED' };
  }
  
  return { valid: false, format: 'UNKNOWN' };
}

export default {
  generateUPC,
  validateBarcode,
};

