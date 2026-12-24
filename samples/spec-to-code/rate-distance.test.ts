import { describe, expect, it } from 'vitest';
import { farRate } from './rate-distance.ts';

const TRM = 400000n;

describe('100 the distance between the rate applied and the TRM', () => {
  it.each([
    ['COP', 440000n, { tenths: 100n, side: 'worse' }],
    ['COP', 420000n, { tenths: 50n, side: 'worse' }],
    ['COP', 419999n, null],
    ['COP', 380001n, null],
    ['COP', 380000n, { tenths: 50n, side: 'better' }],
    ['COP', 359000n, { tenths: 103n, side: 'better' }],
    ['USD', 440000n, { tenths: 100n, side: 'better' }],
    ['USD', 359000n, { tenths: 103n, side: 'worse' }],
    ['USD', 4000000n, { tenths: 9000n, side: 'better' }],
    ['COP', TRM, null],
    ['USD', TRM, null],
  ] as const)('100 AC1: from %s at %s', (source, rate, expected) => {
    expect(farRate(source, TRM, rate)).toEqual(expected);
  });

  it('100 AC2: the exact values are compared, not the rounded percent', () => {
    expect(farRate('COP', 351743n, 369330n)).toBeNull();
    expect(farRate('COP', 351743n, 369331n)).toEqual({ tenths: 50n, side: 'worse' });
  });
});
