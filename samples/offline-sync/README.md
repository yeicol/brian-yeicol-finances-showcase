# Offline sync, in small

A phone records expenses with no connection and sends them to a PC later. The connection can drop at any moment, and every
expense must still arrive exactly once.

The hard case is a lost **answer**: the PC stored the expense, but the phone never heard back. The phone cannot tell this
from a lost request, so it always sends the save again, and the PC recognizes it by its id.

This version was written for the showcase, to show the idea on its own. It is not the app's sync code, which also handles
edits, deletes, other kinds of conflict and saves from older versions of the app.

Read it in this order:

1. [`sync.test.ts`](sync.test.ts): what must be true, with a connection that drops on purpose, 300 random rounds included
2. [`rules.ts`](rules.ts): the business rules, run by both sides
3. [`server.ts`](server.ts): the PC, which stores each save once
4. [`device.ts`](device.ts): the phone, which keeps a save until the PC confirms it
