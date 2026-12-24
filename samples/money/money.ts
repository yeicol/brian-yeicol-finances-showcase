/** Currencies of the MVP (CLAUDE.md, Domain Rules). */
export const CURRENCIES = ['COP', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

/**
 * The largest amount, rate or converted value: 9999999999999.99 (spec 001 R16), in hundredths.
 * It is below 2^53, so it travels exactly through SQLite and JavaScript numbers.
 */
export const MAX_HUNDREDTHS = 999_999_999_999_999n;

/** 100% in hundredths of a percent. */
export const ONE_HUNDRED_PERCENT = 10_000n;

/**
 * Value in COP of a balance (spec 009): a COP balance is itself; a USD balance is multiplied by the TRM
 * (COP per 1 USD) and rounded half up to 2 decimals. Every value is in hundredths, so the product of two of them is in
 * ten-thousandths: adding 50 and dividing by 100 rounds it half up (bigint division drops the rest).
 */
export function valueInCopMinor(balanceMinor: bigint, currency: Currency, trmHundredths: bigint | null): bigint {
  if (currency === 'COP') return balanceMinor;
  if (trmHundredths === null) throw new Error('A USD balance needs a TRM');
  return (balanceMinor * trmHundredths + 50n) / 100n;
}

/**
 * A USD amount that may be below 0 (a current balance, spec 027) in COP: rounded half up to 2 decimals on its size,
 * keeping its sign (spec 029 plan, decision 2), so an amount and its opposite show the same digits. Used by the product
 * totals (spec 029) and the Statistics chart (spec 030).
 */
export function signedUsdInCopMinor(usdMinor: bigint, trmHundredths: bigint): bigint {
  return usdMinor < 0n
    ? -valueInCopMinor(-usdMinor, 'USD', trmHundredths)
    : valueInCopMinor(usdMinor, 'USD', trmHundredths);
}
