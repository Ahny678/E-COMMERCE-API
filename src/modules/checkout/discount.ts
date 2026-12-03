import { badRequest } from '../../common/errors';

// Percentage discount codes. Swap for a table when codes need to be managed.
const CODES: Record<string, number> = { SAVE10: 10, SAVE20: 20 };

export function calculateDiscount(code: string | undefined, subtotal: number): number {
  if (!code) return 0;
  const percent = CODES[code.toUpperCase()];
  if (!percent) throw badRequest('Invalid discount code');
  return Math.floor((subtotal * percent) / 100);
}
