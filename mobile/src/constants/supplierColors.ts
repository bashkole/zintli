/**
 * Web-safe hex colors for supplier badges (255 color palette subset).
 * Distinct, visible colors for supplier identification.
 */
export const SUPPLIER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F8B739', '#52B788', '#E76F51', '#2A9D8F', '#E9C46A',
  '#264653', '#F4A261', '#2E86AB', '#A23B72', '#F18F01',
] as const;

export type SupplierColor = (typeof SUPPLIER_COLORS)[number];
