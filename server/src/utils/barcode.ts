import { randomBytes } from 'node:crypto';
import type { Format } from '../constants/index.js';

const BARCODE_BYTES = 5;

const FORMAT_PREFIXES: Record<Format, string> = {
  Hardcover: 'HC',
  Paperback: 'PB',
  'E-Book': 'EB',
};

/** Example: HC-9F3A61C07B. The unique index on the barcode guards against a collision. */
export const createBarcode = (format: Format): string =>
  `${FORMAT_PREFIXES[format]}-${randomBytes(BARCODE_BYTES).toString('hex').toUpperCase()}`;
