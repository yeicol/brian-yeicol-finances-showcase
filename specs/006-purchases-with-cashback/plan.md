# Spec 006: Plan

Status: **built and merged**; approved by the owner on 2026-11-29, including the assumptions below. Building waited until spec 019 (offline use and
sync) was built: the owner kept the build order. Before building, this plan was checked against what spec 019 changed (the data access, the
phone's database, ids and sync of tied records).
Branch: `spec/006-purchases-with-cashback`.
Sources: `spec.md` (amended on 2026-11-29), `specs/001-finance-products/type-rules.md`, `docs/glossary.md`, `docs/roadmap.md`
(006 decisions and "Waiting from spec 013"), `CLAUDE.md`, and the plans of specs 004 and 005 as the pattern.

## Changes After Spec 019 (2026-11-29, before building)

Spec 019 was built and merged after this plan was approved. Its "Waiting from spec 019" note and its plan change these parts; the rest
of this plan stands.

| Here | Becomes |
|------|---------|
| Migration `0005` | Migration **`0006`** (019 took `0005`) |
| `POST /api/expenses` is how the app saves | The app saves on the device (`LocalFinanceData`, which runs `MemoryFinanceData`) and syncs a `createExpense` save. The server applies it with the same repository code (`apps/server/src/sync/apply-save.ts`). The per-feature request stays, as 019 decided, and gets the same change |
| The cashback income's id from `newId()` | The same; on the device the id is recorded in the save's `newIds`, and the PC replays it, so the income has the same id everywhere (extends the 019 AC7 test) |
| `HttpFinanceData` sends the cashback % | Removed by spec 019. Nothing to change |
| The save result carries the cashback line | The form builds the confirmation itself: each expense product option carries its cashback target's label, and the amount comes from the domain's `cashbackAmount`. The save result stays `{ ok, id }` |
| (new) Data version | `DATA_VERSION` becomes **2**: the expense input gains `cashbackPercent`, and a transaction gains `cashbackPercentHundredths`. One upgrade step for saves (a version-1 `createExpense` gets `cashbackPercent: ""`, for an older phone syncing to the updated PC) and one for snapshots (every version-1 transaction gets `cashbackPercentHundredths: null`, for the PC data a device kept from before the update) |
| (new) Waiting saves kept on the device | Saves in IndexedDB have no version today. They are stored with their `dataVersion` from now on; a save with none counts as version 1 and is upgraded when the app loads, as is the kept PC data. So a phone that updates with waiting expenses still syncs them |

## Decisions Taken Before Planning (2026-11-29)

| Question | Owner's answer | Where it is written |
|----------|----------------|---------------------|
| Roadmap amendment ("the system") | AC26 and its edge case say "the database of the device in use" | Spec |
| Largest value (001 R16) | New R8 and AC32 | Spec |
| Currency on the record | The cashback income stores the expense's currency code | Spec (Records, AC16) |
| Parts of later specs | Nothing waits: 4x1000 is already a non-goal, and regular commissions make no Fee expense (spec 007). Spec 013 AC16 is built here | Spec (Assumptions) |
| Cashback on a TC | An ordinary inflow: it raises the TC's available credit | Spec (Non-Goals, Edge Cases), roadmap |
| Expenses saved before spec 006 | Left as they are: no cashback %, no cashback income | Spec (Non-Goals), roadmap |
| Build order | First answered "006 now"; after reviewing the plan the owner kept the order: spec 019 first, then 006 to 012 | Roadmap |

## What Gets Built

A **Cashback %** input on the regular expense form, and the **cashback income** that saving creates and ties to the expense. The
expense, its cashback income and the new tags are saved in the PC's database together, or not at all.

**Covered:** spec 006 AC1 to AC32, and spec 013 AC16 (its cashback part; the commission part already passes).

**Not covered** (non-goals): cashback on transfers, 4x1000 (spec 011), typing a cashback by hand, editing or deleting transactions
(015), balances (009 and 010), cashback for expenses saved before this spec, the date limit of spec 009, using the app from the phone
and offline (019).

**No new libraries.** One database migration (below).

## The Main Ideas

**1. The cashback % is stored on the expense; the cashback amount lives only on the income.** The expense gets one more column, the
percentage used for this purchase (R4, AC18). The amount is calculated once, when saving, and stored as the amount of the income. So
changing the product's cashback % later never touches a saved purchase (013 AC16): the expense keeps its own copy of the percentage.

**2. The cashback income is one more tied record, built by the rules.** It follows the pattern of the transfer income (spec 005): the
rules build it, its id comes from the `newId()` given to them (on the PC the server passes `crypto.randomUUID`), and its
`tiedTransactionId` points at the expense. Only the expense's id comes from the form.

**3. The cashback % reads like a percentage commission.** It is typed text (spec 001 R15), read by the same number reader into
hundredths of a percent (1.5% is 150), and the amount uses the same formula as a percentage commission (spec 003 R5): amount × hundredths
/ 10000, rounded half up, with whole numbers only (no floats). For AC10: 33333 × 150 = 4999950; adding 5000 and dividing by 10000 gives
500, that is 5.00.

**4. The regular form stays shared, with one switch.** The income and expense forms are the same `TransactionForm` with a setup.
The setup of the expense gets `cashback: true`; the income's does not, so the income form is unchanged. This is a small branch, not a
new form, because the cashback input is one more field with no effect on the other inputs.

## How a Save Travels

```
Regular expense form (web)
  1. keeps the product, the amount, the commission, the cashback %, the date, the category and the chips
  2. domain.validateExpenseInput()        -> field errors at once (the cashback % included)
  3. FinanceData.createExpense(input)      <- the data-access interface, now with `cashbackPercent`
        HttpFinanceData -> POST /api/expenses
Server
  4. checks the shape of the request (Zod) and the device's date (as in spec 001)
  5. opens ONE "immediate" database transaction
  6. domain.buildNewExpense() again, with what the database says, and newId = crypto.randomUUID
  7. inserts the new tags, the expense, its tag links and the cashback income; all or nothing
```

## Domain Package (`packages/domain/src/transactions/`)

| Module | Change |
|--------|--------|
| `transaction` | `TRANSACTION_TYPES` gains `cashback`, labeled "Cashback". `Transaction` gains `cashbackPercentHundredths: bigint \| null` (the % used; null on every record except a regular expense that had a cashback % typed) |
| `regular-input` | `expenseInputSchema` gains `cashbackPercent` (typed text, `""` for none). Fields gain `cashbackPercent`; error codes gain `cashback_target_invalid` (R6, AC21) |
| `transaction-checks` | `readCashbackPercent(text, errors)`: empty → none; otherwise the number reader of the commission and at most 100 (AC7) |
| `cashback` | **New.** `cashbackAmount(amountMinor, percentHundredths)` (reuses the percentage formula of `commissionAmount`), `buildCashbackIncome(expense, targetId, newId)`, and `hasCashback(type)` from the type rules |
| `choices` | `ProductOption` gains `cashback: string \| null`: the text that pre-fills the input (`""` when the product has no %), or null when the type has no cashback (R1, R2). The income list always gives null |
| `build-new-regular` | `validateExpenseInput` and `buildNewExpense(input, context, now, newId)` add the cashback step; the income side is unchanged. The result gains `cashbackIncome: Transaction \| null` |

### The cashback step (R1, R3, R4, R6, AC31)

```
percent = readCashbackPercent(input.cashbackPercent)            // none, or 0 to 10000 hundredths
if percent is set and the product's type has no cashback (CASH)  -> cashbackPercent: invalid      (AC31)
expense.cashbackPercentHundredths = percent ?? null              // the % used, 0 included (AC18)
amount = percent > 0 ? cashbackAmount(expense.amountMinor, percent) : 0
if amount > 0:
  target = context.findProduct(product.cashbackTargetId)
  if target is missing, archived, of another currency or its type cannot receive cashback
                                                                 -> cashbackPercent: cashback_target_invalid (R6, AC21)
  income = { id: newId(), direction: 'inflow', type: 'cashback', sourceProductId: null, targetProductId: target.id,
             currency: expense.currency, amountMinor: amount, commission: none, commissionAmountMinor: 0,
             categoryId: null, tagIds: [], date: expense.date, tiedTransactionId: expense.id,
             cashbackPercentHundredths: null, createdAt = updatedAt = now }       (Records, AC16 to AC20)
```

The product the context returns gains its `cashbackTargetId`. The base is the amount spent only, never with the commission (AC12).

## Database (`apps/server/`)

**Migration `0005`** (written by `pnpm db:generate`):

- New column `cashback_percent_hundredths` on `transactions`, null or 0 to 10000.
- The type check accepts `'cashback'`.
- New checks, so the database refuses a bad row even if the rules were skipped:
  - only a **regular expense** can have a cashback %;
  - a **cashback** transaction is an inflow with a target product, no source product, no category and no commission;
  - `transactions_tie` widens, as its comment says: a transfer income **or a cashback income** is tied (and never to itself);
    every other row is not.

In plain words, as in spec 005: SQLite cannot change the checks of an existing table, so Drizzle writes "create the new table, copy
every row, drop the old one, rename". It is not destructive. I will read the SQL it writes: in spec 005 the copy step read the new
column from the old table, which does not have it, and needed a hand fix to copy `NULL`. The migration test of
`apps/server/src/db/connection.test.ts` gets one more case: a database with spec 003, 004 and 005 rows, tags and tied incomes is
migrated, and every row, link and tie is still there, with SQLite's `foreign_key_check` finding nothing wrong.

## Server (`apps/server/src/transactions/`)

| Request | Change |
|---------|--------|
| `GET /api/expense-products` | Each product gains `cashback` (above) |
| `POST /api/expenses` | Accepts `cashbackPercent`; saves the cashback income too. Answers as before: `201` · `422` · `400` · `500` |

- `regular-repository`: the expense context reads each product's `cashbackTargetId` and the facts the target needs; the save inserts
  the cashback income after the expense, inside the same immediate transaction.
- A retry with an id that already exists works as in spec 004: the same inputs, the cashback % included, answer `201` and save nothing
  more (no second income, AC25); a changed input answers `form` / `already_saved`.
- Nothing about amounts, percentages, names or labels is logged.

## Web (`apps/web/src/`)

### The Cashback % input (`features/transactions/`)

| State | What the owner sees |
|-------|---------------------|
| No product chosen | "Cashback %" input after the commission, disabled (AC1, AC27) |
| A product whose type has cashback | Enabled, filled from the product: `1.5` for "TC - Visa", empty when the product has none (AC3, AC4) |
| A CASH product | No input (AC28) |
| Transfer chosen | No input: the transfer form never had one (AC2) |

- A text input with a numeric keyboard (`inputMode="decimal"`), 48px high, with "%" after it.
- **Choosing another product** replaces the cashback text with the new product's (AC6, AC30); a CASH product clears it, so the save
  sends `""` (AC29). The amount and commission keep the spec 004 behavior.
- **Messages:** the commission's number messages ("Use a number, such as 1250.50.", "Use at most 2 decimals.", "Use a number of 0 or
  more.", "Use at most 100%."), and for R6: "The cashback target of this product can no longer receive cashback. Clear the cashback %
  for this purchase, or change the product's "Cashback goes to"." A refused product reloads the product list, as today.
- **Confirmation (R7):** the spec 004 text, `Expense saved from "TC - Visa".`, with a second line when a cashback income was created:
  `Cashback of 3.000,00 COP saved to "CA - Main account".` (amount in the currency's format). The save result gains the cashback
  amount and target label for this; with no cashback the text is as in spec 004 (AC13).
- `form-state.ts` gains `cashbackPercent` and the rules above, tested without a screen.

### Data access

`ExpenseInput` gains `cashbackPercent`. `HttpFinanceData` sends it; the in-memory `MemoryFinanceData` runs the same domain rules,
creates the cashback income with its own `newId`, answers a retry as the server does, and can be told to fail.

## Testing

Test-first: each task's criteria become failing tests, seen failing, then code. New names start with `006 ACn`.

| Level | What it checks | Tool |
|-------|----------------|------|
| U: domain | Rules, without screen or database (reducers count here too) | Vitest |
| S: server | The real server with a real temporary database | Vitest |
| C: screen | The screen with the in-memory data access | Vitest + Testing Library |
| E: browser | A few whole flows at 360px, light and dark | Playwright |

### Criteria to tests

| Criteria | Levels | Subject |
|----------|--------|---------|
| AC1, AC2 | C (AC1 also E) | Order of the inputs; disabled until a product; no input on a transfer |
| AC3, AC4, AC6, AC28, AC30 | U (options, reducer), S (list), C | Pre-fill from the product, empty, replaced on a product change, hidden for CASH |
| AC5 | U, S, C | An edited % is used; the product's own % does not change |
| AC7, AC8 | U, C | Errors for 101, -1, 1.555 and text; empty and 0 create no income |
| AC9 to AC12, AC32 | U, S | The amount: 3000.00, 5.00, rounding to 0.00, the commission left out, the largest value |
| AC13 | U, S, C | No cashback: exactly one transaction, the spec 004 confirmation |
| AC14, AC15 | U, S (AC15 also E) | The target: the product itself, another product |
| AC16 to AC20 | U, S | The income record, the tie both ways, the stored %, the timestamps, no commission |
| AC21, AC22 | U, S, C | An ineligible target (set up in the database): refused with the message, nothing saved; cleared % saves |
| AC23 | U, S, C | Expense, income and new tags saved together |
| AC24 | S, C | A database trigger makes the income's insert fail: nothing remains; the screen keeps the inputs |
| AC25 | C, S | One call from the screen; the same request twice leaves one expense and one income |
| AC26 | S | A real connection cut after sending everything (saved in full) and halfway (nothing) |
| AC27 | C (also E) | Confirmation and reset, the cashback input empty and disabled |
| AC29, AC31 | U, S, C | A CASH product sends no %; a request with one is refused |
| 013 AC16 | S | After the product's cashback % changes, a saved expense and its income are unchanged; the next form is pre-filled with the new % |

Also: the migration keeps the spec 003 to 005 rows (S); the database refuses a cashback % on an income or a transfer, a cashback row
with a source, a category, a commission or no tie (S); a retry with a changed cashback % is `already_saved` (S); the log of a save holds
no amount, percentage, name or label (S); every earlier test still passes, the ones that compare a whole record gaining
`cashbackPercentHundredths: null` (renamed with `006 AC13`, as spec 005 did).

The browser flow checks, at 360px in light and dark: create "Cashback Visa" (TC, 1.5%, cashback to "Cashback Main account"), record a
200000 COP purchase, see the confirmation with the cashback line and the form reset (AC1, AC3, AC9, AC15, AC27); no sideways scroll;
every control at least 48px high. Names start with "Cashback" so they do not clash with other flows in the shared test database.

## Assumptions to Review

Approving this plan confirms them; say which to change.

1. A typed 0 is stored on the expense as 0% (the % used, AC18); an empty input stores none. Neither creates an income (AC8).
2. The cashback income gets its id from the rules' `newId()`, not from the form (Main idea 2).
3. The product's eligibility as a cashback target is checked with the type rules ("Can receive cashback"), not archived, same currency.
4. The confirmation adds a cashback line naming the amount and the target (the spec only asks for "a confirmation").
5. The R6 error is shown under the cashback % input, because clearing it is one of the two fixes.
6. A retry of an already-saved expense behaves as spec 004's Assumption 3, comparing the cashback % too; it never creates a second
   income.
7. The messages and labels in the Web section.

## What Changed While Building (2026-11-29)

- **After spec 019**, the changes listed under "Changes After Spec 019" were built as written: migration `0006_cashback`,
  `DATA_VERSION` 2 with one save step and one snapshot step, and waiting saves stored with their data version on the device.
- **Migration 0006 needed the same hand fix as 0004:** Drizzle's copy step read `cashback_percent_hundredths` from the old table,
  which does not have it; it now copies `NULL`. The file was renamed from Drizzle's random name to `0006_cashback.sql`.
- **A tied-records list:** the regular builder's result gained `tied` (empty for an income), and the server and the in-memory
  save insert those records after the expense. Later specs (007, 011) can add their automatic records there.
- **The confirmation is built on the device** (`savedCashback` in the form state), from the amount, the % and the target label
  that each expense product option carries. The save result stays `{ status }`.
- **Messages:** a cashback % that is not a number says "Use a number, such as 1.5." (the amount's example, 1250.50, reads oddly for a
  percentage). The others are as planned.
- **Earlier tests that changed:** record comparisons of specs 003 and 004 gained `cashbackPercentHundredths: null` / `tied: []`
  (renamed with `006 AC13`); test inputs of expenses gained `cashbackPercent: ''` (the field is required); `004 AC1` counts three
  "Choose a product first." hints (amount, commission and now the cashback %; renamed `004 AC1, 006 AC1`); the spec 014 browser flow's
  seeded expense gained the field.
- **Test-first, honestly:** domain, form state, screen and local-copy tests were run and seen failing before their code. The
  migration test, the database checks and the server tests were written after the schema and server code and passed at once; to
  check that they test something, a deliberately wrong cashback calculation was tried and 6 server tests failed.
- **Spec 013 AC16** (its cashback part) is tested in `manage-products-api.test.ts`.
- **Tests:** 1451 Vitest tests (104 new) and 60 Playwright runs (2 new flows in light and dark). In one of four browser runs the
  spec 014 flow failed once in light mode and passed in the other three; nothing in spec 006 touches that screen.

## Risks

| Risk | What we do |
|------|------------|
| The table rebuild of migration 0005 loses or breaks rows or ties | Read the generated SQL; a test migrates a database with spec 003 to 005 rows, tags and ties and checks them all |
| The new field changes the income form or earlier tests | The income setup has no cashback; every spec 001 to 005, 013 and 014 test passes, the record comparisons gaining one null field |
| A float slips into the calculation | Whole numbers only (bigint), the same formula as the percentage commission, tested with AC10 and AC32 |
