/**
 * The business rules, run by both the phone and the PC.
 *
 * They are pure: no clock, no random ids, no storage. Everything a save needs travels inside it, so the same save builds
 * the same records wherever it is applied.
 */

export interface Account {
  readonly id: string;
  readonly closed: boolean;
}

/** Money is a whole number of cents, never a float. */
export interface Entry {
  readonly id: string;
  readonly accountId: string;
  readonly kind: 'expense' | 'tax';
  readonly amountMinor: bigint;
  readonly savedAt: string;
}

export interface Data {
  readonly accounts: readonly Account[];
  readonly entries: readonly Entry[];
}

/** One thing the owner did. The device that made it chose its ids and its time, once. */
export interface ExpenseSave {
  readonly id: string;
  readonly madeAt: string;
  readonly accountId: string;
  readonly amountMinor: bigint;
  readonly expenseId: string;
  readonly taxId: string;
}

export type Refusal = 'invalid_amount' | 'unknown_account' | 'account_closed';
export type Applied = { readonly ok: true; readonly data: Data } | { readonly ok: false; readonly reason: Refusal };

/** A tax of 4 per 1,000 on money leaving an account, rounded half up. */
function taxOn(amountMinor: bigint): bigint {
  return (amountMinor * 4n + 500n) / 1000n;
}

/** The data with the expense and its tax added, both or neither. The data handed in is never changed. */
export function applySave(data: Data, save: ExpenseSave): Applied {
  if (save.amountMinor <= 0n) return { ok: false, reason: 'invalid_amount' };
  const account = data.accounts.find(({ id }) => id === save.accountId);
  if (account === undefined) return { ok: false, reason: 'unknown_account' };
  if (account.closed) return { ok: false, reason: 'account_closed' };

  const { accountId, amountMinor, madeAt: savedAt } = save;
  const expense: Entry = { id: save.expenseId, accountId, kind: 'expense', amountMinor, savedAt };
  const tax: Entry = { id: save.taxId, accountId, kind: 'tax', amountMinor: taxOn(amountMinor), savedAt };
  return { ok: true, data: { ...data, entries: [...data.entries, expense, tax] } };
}
