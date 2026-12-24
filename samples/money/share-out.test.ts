import { describe, expect, it } from 'vitest';
import { shareOut } from './share-out.ts';

describe('spec 081: sharing an amount out', () => {
  it('081 AC32: shares follow the weights', () => {
    expect(shareOut(400000n, [3000000n, 1000000n])).toEqual([300000n, 100000n]);
  });

  it('081 AC33: the shares add up exactly, the leftover on the largest (the first of equal ones)', () => {
    expect(shareOut(10000n, [10000n, 10000n, 10000n])).toEqual([3334n, 3333n, 3333n]);
    expect(shareOut(100n, [100n, 200n, 100n])).toEqual([25n, 50n, 25n]);
    expect(shareOut(10n, [100n, 200n, 100n])).toEqual([2n, 6n, 2n]);
  });

  it('never gives a line more than it has', () => {
    expect(shareOut(2n, [1n, 1n, 1n])).toEqual([1n, 1n, 0n]);
    expect(shareOut(0n, [0n, 0n])).toEqual([0n, 0n]);
    expect(() => shareOut(4n, [1n, 1n, 1n])).toThrow();
  });

  it('adds up exactly for many made-up amounts', () => {
    let seed = 7;
    const next = (max: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return BigInt(seed % max);
    };
    for (let round = 0; round < 500; round += 1) {
      const weights = Array.from({ length: Number(next(12)) + 1 }, () => next(5_000_000));
      const sum = weights.reduce((added, weight) => added + weight, 0n);
      const total = sum === 0n ? 0n : (sum * next(1001)) / 1000n;
      const shares = shareOut(total, weights);
      expect(shares.reduce((added, share) => added + share, 0n)).toBe(total);
      expect(shares.every((share, index) => share >= 0n && share <= (weights[index] ?? 0n))).toBe(true);
    }
  });
});
