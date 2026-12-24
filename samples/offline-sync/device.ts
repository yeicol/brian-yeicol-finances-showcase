import { applySave, type Applied, type Data, type ExpenseSave, type Refusal } from './rules.ts';
import type { Answer, Server } from './server.ts';

export type SyncResult =
  | { readonly kind: 'done' }
  /** The PC could not be reached, or its answer was lost. Nothing is lost: try again later. */
  | { readonly kind: 'offline' }
  /** The PC refused a save. It and the ones after it wait until the owner decides. */
  | { readonly kind: 'conflict'; readonly save: ExpenseSave; readonly reason: Refusal };

/** The phone: the last data it took from the PC, plus the saves the PC has not confirmed yet. */
export class Device {
  #fromServer: Data;
  #waiting: readonly ExpenseSave[] = [];
  #running: Promise<SyncResult> | null = null;
  readonly #server: Server;

  constructor(server: Server, data: Data) {
    this.#server = server;
    this.#fromServer = data;
  }

  get waiting(): readonly ExpenseSave[] {
    return this.#waiting;
  }

  /** What the screens show: the PC's data with the waiting saves applied on top, so it is right while offline too. */
  get data(): Data {
    return this.#waiting.reduce(withSave, this.#fromServer);
  }

  /** Works with no connection: the rules run here, and the save waits its turn. */
  record(save: ExpenseSave): Applied {
    const applied = applySave(this.data, save);
    if (applied.ok) this.#waiting = [...this.#waiting, save];
    return applied;
  }

  /** The owner's answer to a conflict. Only the owner can drop a save. */
  discard(saveId: string): void {
    this.#waiting = this.#waiting.filter(({ id }) => id !== saveId);
  }

  /** One sync at a time: asking again while one runs gives the same one. */
  sync(): Promise<SyncResult> {
    this.#running ??= this.#sync().finally(() => {
      this.#running = null;
    });
    return this.#running;
  }

  async #sync(): Promise<SyncResult> {
    // Oldest first, one by one: a later save may depend on an earlier one.
    for (let save = this.#waiting[0]; save !== undefined; save = this.#waiting[0]) {
      let answer: Answer;
      try {
        answer = await this.#server.receive(save);
      } catch {
        return { kind: 'offline' };
      }
      if (answer.kind === 'refused') return { kind: 'conflict', save, reason: answer.reason };

      // Only now, with the PC's word that it holds the save, does it stop waiting. It moves to the phone's copy of the
      // PC's data, so the expense stays on screen even if the connection drops before the next line.
      this.#fromServer = withSave(this.#fromServer, save);
      this.discard(save.id);
    }

    try {
      this.#fromServer = await this.#server.readData();
    } catch {
      return { kind: 'offline' };
    }
    return { kind: 'done' };
  }
}

/** A save that no longer fits is left out of the view, but it keeps waiting: the next sync shows it as a conflict. */
function withSave(data: Data, save: ExpenseSave): Data {
  const applied = applySave(data, save);
  return applied.ok ? applied.data : data;
}
