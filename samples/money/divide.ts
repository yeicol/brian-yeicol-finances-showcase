/**
 * Spec 056: a whole division rounded half up, on whole minor units (bigint). An average of money is never a float. The
 * divisor must be above 0; a negative dividend rounds half away from 0, as a positive one does.
 */
export function divideHalfUp(dividend: bigint, divisor: bigint): bigint {
  if (divisor <= 0n) throw new Error('The divisor must be above 0');
  const size = dividend < 0n ? -dividend : dividend;
  const quotient = (size * 2n + divisor) / (2n * divisor);
  return dividend < 0n ? -quotient : quotient;
}
