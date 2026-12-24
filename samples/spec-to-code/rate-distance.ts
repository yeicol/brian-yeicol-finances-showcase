import type { Currency } from '../money/money.ts';
import { growthTenths } from '../money/growth.ts';

/** Spec 100: from this percent of the TRM, on either side, a rate applied is far from it. */
const FAR_PERCENT = 5n;

/** Spec 100: how far a rate applied is from the TRM, and whether that is good or bad for the owner. */
export interface FarRate {
  /** The distance in tenths of a percent of the TRM, rounded half up; never negative. */
  readonly tenths: bigint;
  readonly side: 'better' | 'worse';
}

/**
 * Spec 100 R1: a cross-currency transfer's rate when it is far from the TRM, or null when it is not. Both are hundredths of
 * COP per 1 USD, above 0. The exact values are compared, so a distance that only rounds to 5,0% is not far.
 */
export function farRate(sourceCurrency: Currency, trmHundredths: bigint, rateHundredths: bigint): FarRate | null {
  const change = rateHundredths - trmHundredths;
  const size = change < 0n ? -change : change;
  if (size * 100n < trmHundredths * FAR_PERCENT) return null;
  // Buying dollars, a higher rate costs more pesos; selling them, it gives more (spec 025).
  const better = sourceCurrency === 'USD' ? change > 0n : change < 0n;
  return { tenths: growthTenths(trmHundredths, trmHundredths + size) ?? 0n, side: better ? 'better' : 'worse' };
}
