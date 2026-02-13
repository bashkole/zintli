/**
 * Barcode Generator Utility
 * Generates EAN-13 and other barcode formats for supplier accounts
 */

export type BarcodeEncoding = 'EAN13' | 'EAN8' | 'CODE128';

/** Auto-detect suggested encoding from account number (digit count). */
export function detectBarcodeEncoding(accountNumber: string): BarcodeEncoding {
  const digitsOnly = (accountNumber ?? '').replace(/\D/g, '');
  if (digitsOnly.length === 13) return 'EAN13';
  if (digitsOnly.length === 8 || digitsOnly.length === 7) return 'EAN8';
  return 'CODE128';
}

export const BARCODE_ENCODING_OPTIONS: { value: BarcodeEncoding; label: string }[] = [
  { value: 'CODE128', label: 'Code 128 (any length, alphanumeric)' },
  { value: 'EAN13', label: 'EAN-13 (13 digits)' },
  { value: 'EAN8', label: 'EAN-8 (7–8 digits)' },
];

export interface BarcodeConfig {
  type: 'EAN13' | 'CODE128' | 'CODE39';
  accountNumber: string;
  supplierId: number;
}

/**
 * Generate EAN-13 barcode for supplier account
 * EAN-13 requires 12 data digits + 1 check digit = 13 total.
 * Format: 200 + supplier (3) + account hash (6) = 12 data digits, then check digit.
 */
export function generateEAN13(accountNumber: string, supplierId: number): string {
  // Supplier code (3 digits, padded)
  const supplierCode = String(supplierId).padStart(3, '0').slice(-3);
  
  // Generate account hash (6 digits)
  const accountHash = accountNumber
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const accountCode = String(accountHash).padStart(6, '0').slice(-6);
  
  // Build 12 data digits: 200 (prefix) + supplier (3) + account (6)
  const dataDigits = `200${supplierCode}${accountCode}`;
  
  // Calculate check digit for EAN-13
  const checkDigit = calculateEAN13CheckDigit(dataDigits);
  
  return `${dataDigits}${checkDigit}`;
}

/**
 * Calculate EAN-13 check digit (expects 12 data digits).
 * Must match JsBarcode: even index (0,2,4...) * 1, odd index (1,3,5...) * 3.
 */
export function calculateEAN13CheckDigit(code: string): number {
  let sum = 0;
  for (let i = 0; i < code.length; i++) {
    const digit = parseInt(code[i], 10);
    if (i % 2 === 0) {
      sum += digit;
    } else {
      sum += digit * 3;
    }
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Encode the actual account number as EAN-13 for scanning.
 * Use when the account number is numeric (e.g. 154543157) so the barcode
 * scans to that number (with leading zeros if needed). Input must be
 * 1-12 digits; returns 13-digit EAN-13 or null if invalid.
 */
export function accountNumberToEAN13(accountNumber: string): string | null {
  const digitsOnly = accountNumber.replace(/\D/g, '');
  if (digitsOnly.length === 0 || digitsOnly.length > 12) return null;
  const dataDigits = digitsOnly.padStart(12, '0');
  const checkDigit = calculateEAN13CheckDigit(dataDigits);
  return `${dataDigits}${checkDigit}`;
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
