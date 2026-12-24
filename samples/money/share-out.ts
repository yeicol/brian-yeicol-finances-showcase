/**
 * Spec 081, Amounts: shares an amount out among weights in proportion, in whole minor units, so the shares add up to it
 * exactly. The units left over by rounding down go to the largest weight; no share is above its weight, so what does not
 * fit there goes to the next largest. `total` is from 0 to the sum of the weights, and no weight is negative.
 */
export function shareOut(total: bigint, weights: readonly bigint[]): bigint[] {
  const sum = weights.reduce((added, weight) => added + weight, 0n);
  if (total < 0n || total > sum) throw new Error('The amount to share must be from 0 to the sum of the weights');
  if (sum === 0n) return weights.map(() => 0n);
  const shares = weights.map((weight) => (total * weight) / sum);
  let left = total - shares.reduce((added, share) => added + share, 0n);
  const largestFirst = weights.map((weight, index) => ({ weight, index }));
  largestFirst.sort((a, b) => (a.weight === b.weight ? a.index - b.index : a.weight > b.weight ? -1 : 1));
  for (const { weight, index } of largestFirst) {
    const share = shares[index] ?? 0n;
    const room = weight - share;
    const given = left < room ? left : room;
    shares[index] = share + given;
    left -= given;
  }
  return shares;
}
