/**
 * Barcode Generator Utility
 * Generates EAN-13 and other barcode formats for supplier accounts
 */

export interface BarcodeConfig {
  type: 'EAN13' | 'CODE128' | 'CODE39';
  accountNumber: string;
  supplierId: number;
}

/**
 * Generate EAN-13 barcode for supplier account
 * Format: 2XXXXXXXYYYYY where X = supplier code, Y = account hash
 */
export function generateEAN13(accountNumber: string, supplierId: number): string {
  // Supplier code (3 digits, padded)
  const supplierCode = String(supplierId).padStart(3, '0');
  
  // Generate account hash (6 digits)
  const accountHash = accountNumber
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const accountCode = String(accountHash).padStart(6, '0').slice(-6);
  
  // Build barcode: 2 + supplier (3) + account (6) = 10 digits
  const barcode = `2${supplierCode}${accountCode}`;
  
  // Calculate check digit for EAN-13
  const checkDigit = calculateEAN13CheckDigit(barcode);
  
  return `${barcode}${checkDigit}`;
}

/**
 * Calculate EAN-13 check digit
 */
function calculateEAN13CheckDigit(code: string): number {
  let sum = 0;
  
  // Sum odd positions (1,3,5...) and even positions (2,4,6...)
  for (let i = 0; i < code.length; i++) {
    const digit = parseInt(code[i]);
    if (i % 2 === 0) {
      sum += digit; // Odd positions (0-indexed)
    } else {
      sum += digit * 3; // Even positions (0-indexed)
    }
  }
  
  // Return check digit
  return (10 - (sum % 10)) % 10;
}

/**
 * Generate CODE128 barcode (simpler format)
 */
export function generateCODE128(accountNumber: string, supplierId: number): string {
  const supplierCode = String(supplierId).padStart(3, '0');
  return `AC${supplierCode}${accountNumber}`;
}

/**
 * Generate CODE39 barcode
 */
export function generateCODE39(accountNumber: string, supplierId: number): string {
  const supplierCode = String(supplierId).padStart(3, '0');
  return `*${supplierCode}${accountNumber}*`;
}

/**
 * Generate barcode based on configuration
 */
export function generateBarcode(config: BarcodeConfig): string {
  switch (config.type) {
    case 'EAN13':
      return generateEAN13(config.accountNumber, config.supplierId);
    case 'CODE128':
      return generateCODE128(config.accountNumber, config.supplierId);
    case 'CODE39':
      return generateCODE39(config.accountNumber, config.supplierId);
    default:
      return generateEAN13(config.accountNumber, config.supplierId);
  }
}

/**
 * Validate barcode format
 */
export function validateBarcode(barcode: string, type: 'EAN13' | 'CODE128' | 'CODE39'): boolean {
  switch (type) {
    case 'EAN13':
      return /^\d{13}$/.test(barcode);
    case 'CODE128':
      return /^AC\d{3}.+$/.test(barcode);
    case 'CODE39':
      return /^\*[A-Z0-9]+\*$/.test(barcode);
    default:
      return false;
  }
}

/**
 * Format barcode for display
 */
export function formatBarcodeDisplay(barcode: string): string {
  if (barcode.length === 13) {
    // EAN-13: 1234567890123 -> 1234 567890 123
    return `${barcode.slice(0, 4)} ${barcode.slice(4, 10)} ${barcode.slice(10)}`;
  }
  return barcode;
}
