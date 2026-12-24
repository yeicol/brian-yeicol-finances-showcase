/**
 * Spec 030 R3, Percentage: (this month minus the previous one) over the size of the previous one, in tenths of a percent,
 * rounded half up on its size and keeping its sign. No point without a previous value or when it is 0. Spec 041 uses it
 * for a month's percent change, where null is "New".
 */
export function growthTenths(previous: bigint, current: bigint): bigint | null {
  if (previous === 0n) return null;
  const size = previous < 0n ? -previous : previous;
  const change = current - previous;
  const changeSize = change < 0n ? -change : change;
  // Tenths of a percent: change × 1000 / size. Half up: add half the divisor before the whole division.
  const tenths = (changeSize * 2000n + size) / (2n * size);
  return change < 0n ? -tenths : tenths;
}

/**
 * Spec 057: part over whole in tenths of a percent, rounded half up on its size and keeping its sign (a savings rate can be
 * below 0). Null when the whole is 0 or less: there is nothing to take a percent of.
 */
export function percentTenths(part: bigint, whole: bigint): bigint | null {
  if (whole <= 0n) return null;
  const size = part < 0n ? -part : part;
  const tenths = (size * 2000n + whole) / (2n * whole);
  return part < 0n ? -tenths : tenths;
}
