import { applySave, type Data, type ExpenseSave, type Refusal } from './rules.ts';

export type Answer =
  | { readonly kind: 'stored' }
  | { readonly kind: 'already_stored' }
  | { readonly kind: 'refused'; readonly reason: Refusal };

/** What the phone can ask the PC. Either call can fail when the connection drops. */
export interface Server {
  receive(save: ExpenseSave): Promise<Answer>;
  readData(): Promise<Data>;
}

/** The PC: it holds the official copy of the data, here in memory. */
export class HomeServer implements Server {
  #data: Data;
  readonly #storedSaves = new Set<string>();

  constructor(data: Data) {
    this.#data = data;
  }

  /**
   * Safe to call again with the same save. The phone cannot tell "the PC never got it" from "the PC got it, but its answer
   * was lost", so it sends the save again in both cases. The save's id lets the PC tell them apart.
   */
  async receive(save: ExpenseSave): Promise<Answer> {
    if (this.#storedSaves.has(save.id)) return { kind: 'already_stored' };

    // The phone ran these rules too, but against an older copy of the data.
    const applied = applySave(this.#data, save);
    if (!applied.ok) return { kind: 'refused', reason: applied.reason };

    // With a real database, these two lines are one transaction: the records and the save's id are stored together or not
    // at all. Otherwise a crash between them would bring the duplicate back.
    this.#data = applied.data;
    this.#storedSaves.add(save.id);
    return { kind: 'stored' };
  }

  async readData(): Promise<Data> {
    return this.#data;
  }

  /** Something the owner did on the PC while the phone was away. */
  closeAccount(accountId: string): void {
    const accounts = this.#data.accounts.map((account) =>
      account.id === accountId ? { ...account, closed: true } : account,
    );
    this.#data = { ...this.#data, accounts };
  }
}
