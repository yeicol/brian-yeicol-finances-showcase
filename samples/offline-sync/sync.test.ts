import { describe, expect, it } from 'vitest';
import { Device } from './device.ts';
import type { Data, ExpenseSave } from './rules.ts';
import { HomeServer, type Answer, type Server } from './server.ts';

const START: Data = {
  accounts: [
    { id: 'savings', closed: false },
    { id: 'wallet', closed: false },
  ],
  entries: [],
};

function expense(name: string, amountMinor: bigint, accountId = 'savings'): ExpenseSave {
  const madeAt = '2026-12-01T12:00:00.000Z';
  return { id: `save-${name}`, madeAt, accountId, amountMinor, expenseId: name, taxId: `${name}-tax` };
}

type Drop = 'nothing' | 'request' | 'answer';

/** A connection that fails when told to: before the PC gets the message, or after the PC has already acted on it. */
class Connection implements Server {
  readonly #server: Server;
  readonly #nextDrop: () => Drop;

  constructor(server: Server, nextDrop: () => Drop) {
    this.#server = server;
    this.#nextDrop = nextDrop;
  }

  receive(save: ExpenseSave): Promise<Answer> {
    return this.#send(() => this.#server.receive(save));
  }

  readData(): Promise<Data> {
    return this.#send(() => this.#server.readData());
  }

  async #send<T>(message: () => Promise<T>): Promise<T> {
    const drop = this.#nextDrop();
    if (drop === 'request') throw new Error('The connection dropped before the PC got the message');
    const answer = await message();
    if (drop === 'answer') throw new Error('The connection dropped before the answer came back');
    return answer;
  }
}

/** A phone and a PC with the same data; `drops` says what happens to each message in turn, then all of them arrive. */
function setUp(...drops: Drop[]) {
  const server = new HomeServer(START);
  const device = new Device(new Connection(server, () => drops.shift() ?? 'nothing'), START);
  return { server, device };
}

const idsOf = (data: Data) => data.entries.map(({ id }) => id);

describe('recording offline', () => {
  it('shows the expense and its tax at once, before any sync', () => {
    const { device } = setUp();
    device.record(expense('lunch', 2_500_000n));
    expect(device.data.entries.map(({ kind, amountMinor }) => [kind, amountMinor])).toEqual([
      ['expense', 2_500_000n],
      ['tax', 10_000n],
    ]);
    expect(device.waiting).toHaveLength(1);
  });

  it('refuses a mistake on the phone, without waiting for the PC', () => {
    const { device } = setUp();
    expect(device.record(expense('nothing', 0n))).toEqual({ ok: false, reason: 'invalid_amount' });
    expect(device.waiting).toEqual([]);
  });
});

describe('a connection that drops', () => {
  it('before the PC gets the save: it keeps waiting, and the next sync stores it', async () => {
    const { server, device } = setUp('request');
    device.record(expense('lunch', 2_500_000n));

    expect(await device.sync()).toEqual({ kind: 'offline' });
    expect((await server.readData()).entries).toEqual([]);
    expect(device.waiting).toHaveLength(1);

    expect(await device.sync()).toEqual({ kind: 'done' });
    expect(idsOf(await server.readData())).toEqual(['lunch', 'lunch-tax']);
  });

  it('after the PC stored the save: the phone sends it again, and lunch is still paid for once', async () => {
    const { server, device } = setUp('answer');
    device.record(expense('lunch', 2_500_000n));

    expect(await device.sync()).toEqual({ kind: 'offline' });
    expect(idsOf(await server.readData())).toEqual(['lunch', 'lunch-tax']); // The PC has it...
    expect(device.waiting).toHaveLength(1); // ...but the phone cannot know.

    expect(await device.sync()).toEqual({ kind: 'done' });
    expect(idsOf(await server.readData())).toEqual(['lunch', 'lunch-tax']);
    expect(device.waiting).toEqual([]);
  });

  it('between the last save and the new data: the expense stays on screen', async () => {
    const { device } = setUp('nothing', 'answer');
    device.record(expense('lunch', 2_500_000n));

    expect(await device.sync()).toEqual({ kind: 'offline' });
    expect(device.waiting).toEqual([]);
    expect(idsOf(device.data)).toEqual(['lunch', 'lunch-tax']);
  });

  it('at random, 300 times over: every expense arrives exactly once and in order', async () => {
    let seed = 7;
    const random = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return Math.floor((seed / 2_147_483_648) * max);
    };
    const drops: readonly Drop[] = ['nothing', 'request', 'answer'];

    for (let round = 0; round < 300; round += 1) {
      const server = new HomeServer(START);
      const device = new Device(new Connection(server, () => drops[random(3)] ?? 'nothing'), START);
      const names = Array.from({ length: random(6) + 1 }, (_, index) => `expense-${index}`);
      for (const name of names) {
        device.record(expense(name, BigInt(random(1_000_000) + 1)));
        if (random(2) === 0) await device.sync();
      }
      const recorded = device.data;

      let tries = 0;
      while ((await device.sync()).kind !== 'done') {
        tries += 1;
        if (tries > 1_000) throw new Error('The sync never finished');
      }
      expect(idsOf(recorded)).toEqual(names.flatMap((name) => [name, `${name}-tax`]));
      expect(await server.readData()).toEqual(recorded); // The PC built the very same records.
      expect(device.data).toEqual(recorded);
    }
  });
});

describe('using the app while it syncs', () => {
  it('asking to sync twice sends each save once', async () => {
    let messages = 0;
    const server = new HomeServer(START);
    const device = new Device(new Connection(server, () => ((messages += 1), 'nothing')), START);
    device.record(expense('lunch', 2_500_000n));

    await Promise.all([device.sync(), device.sync()]);
    expect(messages).toBe(2); // The save, then the new data.
  });

  it('an expense recorded during a sync is not lost', async () => {
    const { server, device } = setUp();
    device.record(expense('lunch', 2_500_000n));
    const running = device.sync();
    device.record(expense('coffee', 600_000n));

    await running;
    await device.sync();
    expect(idsOf(await server.readData())).toEqual(['lunch', 'lunch-tax', 'coffee', 'coffee-tax']);
  });
});

describe('a conflict', () => {
  async function closedWhileAway() {
    const { server, device } = setUp();
    device.record(expense('lunch', 2_500_000n, 'wallet'));
    device.record(expense('coffee', 600_000n, 'savings'));
    server.closeAccount('wallet');
    return { server, device, result: await device.sync() };
  }

  it('is shown, and nothing is dropped: that save and the ones after it wait', async () => {
    const { server, device, result } = await closedWhileAway();
    expect(result).toMatchObject({ kind: 'conflict', save: { id: 'save-lunch' }, reason: 'account_closed' });
    expect(device.waiting.map(({ id }) => id)).toEqual(['save-lunch', 'save-coffee']);
    expect(idsOf(device.data)).toEqual(['lunch', 'lunch-tax', 'coffee', 'coffee-tax']);
    expect((await server.readData()).entries).toEqual([]);
  });

  it('ends when the owner decides, and the rest goes through', async () => {
    const { server, device } = await closedWhileAway();
    device.discard('save-lunch');
    expect(await device.sync()).toEqual({ kind: 'done' });
    expect(idsOf(await server.readData())).toEqual(['coffee', 'coffee-tax']);
    expect(device.data).toEqual(await server.readData());
  });
});
