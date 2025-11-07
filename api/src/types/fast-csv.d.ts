declare module 'fast-csv' {
  export interface CsvRow {
    [key: string]: any;
  }

  export interface CsvParseOptions {
    headers?: boolean;
    delimiter?: string;
    quote?: string;
    escape?: string;
    skipEmptyLines?: boolean;
  }

  export interface CsvTransformOptions {
    headers?: boolean;
    delimiter?: string;
    quote?: string;
    escape?: string;
  }

  export function parse(options?: CsvParseOptions): any;
  export function transform(options?: CsvTransformOptions): any;
  export function format(options?: CsvTransformOptions): any;
}
