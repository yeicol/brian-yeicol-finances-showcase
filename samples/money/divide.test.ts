import { describe, expect, it } from 'vitest';
import { divideHalfUp } from './divide.ts';

describe('divideHalfUp', () => {
  it('056 AC6: 1.000,00 over 3 is 333,33 and 2.000,00 over 3 is 666,67', () => {
    expect(divideHalfUp(100_000n, 3n)).toBe(33_333n);
    expect(divideHalfUp(200_000n, 3n)).toBe(66_667n);
  });

  it('rounds an exact half up, and a negative one away from 0', () => {
    expect(divideHalfUp(5n, 2n)).toBe(3n);
    expect(divideHalfUp(-5n, 2n)).toBe(-3n);
    expect(divideHalfUp(6n, 3n)).toBe(2n);
  });

  it('refuses a divisor of 0', () => {
    expect(() => divideHalfUp(1n, 0n)).toThrow();
  });
});
