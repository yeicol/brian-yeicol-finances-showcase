import { describe, expect, it } from 'vitest';
import { percentTenths } from './growth.ts';

describe('percentTenths', () => {
  it('057 AC11: rounds half up on its size to tenths of a percent', () => {
    // 1.500,00 of 3.000.000,00 is 0,05%: half up to 0,1%.
    expect(percentTenths(1_500_00n, 3_000_000_00n)).toBe(1n);
    expect(percentTenths(1_000_000_00n, 3_000_000_00n)).toBe(333n);
  });

  it('057 AC9: keeps its sign below 0', () => {
    expect(percentTenths(-1_000_000_00n, 4_000_000_00n)).toBe(-250n);
  });

  it('057 AC10: has no percent of 0', () => {
    expect(percentTenths(5n, 0n)).toBeNull();
  });
});
