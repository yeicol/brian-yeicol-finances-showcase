import { describe, expect, it } from 'vitest';
import { MAX_HUNDREDTHS, valueInCopMinor } from './money.ts';

describe('value in COP (spec 009)', () => {
  it('009 AC40: 100.00 USD at a TRM of 4000.00 is 400000.00 COP', () => {
    expect(valueInCopMinor(10000n, 'USD', 400000n)).toBe(40000000n);
  });

  it('009 AC15: 250.50 USD at 3999.99 is 1001997.50 COP, rounded half up', () => {
    expect(valueInCopMinor(25050n, 'USD', 399999n)).toBe(100199750n);
  });

  it('rounds half up: 0.01 USD at 0.50 is 0.01 COP; at 0.49 it is 0.00', () => {
    expect(valueInCopMinor(1n, 'USD', 50n)).toBe(1n);
    expect(valueInCopMinor(1n, 'USD', 49n)).toBe(0n);
  });

  it('009 AC36: a COP balance is its own value in COP', () => {
    expect(valueInCopMinor(50000000n, 'COP', null)).toBe(50000000n);
  });

  it('a USD balance without a TRM is a programming error', () => {
    expect(() => valueInCopMinor(100n, 'USD', null)).toThrow();
  });

  it('001 R16: the largest value fits exactly in a JavaScript number', () => {
    expect(MAX_HUNDREDTHS).toBe(999999999999999n);
    expect(Number.isSafeInteger(Number(MAX_HUNDREDTHS))).toBe(true);
  });
});
