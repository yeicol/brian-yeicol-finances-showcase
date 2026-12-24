# Spec 020: Plan

Status: **built and merged**; approved by the owner on 2026-11-29, with the recommended answer to the four decisions and the assumptions below
Branch: `spec/020-home-screen-charts`.
Sources: `spec.md`, specs 001 (R15, R16), 003 to 005, `docs/glossary.md`, `docs/roadmap.md`, `CLAUDE.md`, and the plans of specs
013 and 014, which are being built at the same time.

## Decisions for the Owner

Approving this plan accepts the recommendation of each row; say which to change.

### 1. Specs 013 and 014 are being built at the same time

CLAUDE.md says one spec at a time. Specs 013 and 014 are in progress in other sessions. All three change the app shell (the screen
chosen by the address), the data-access files, and `CLAUDE.md`; 013 also adds the amount display format that this spec needs.

**Recommended:** start now. Build the rules, the server request and the Home screen first (mostly new files). Do the app shell
last (task T10), after merging into this branch whatever 013 and 014 have merged into `main` by then.
**Alternatives:** wait until both are merged (no conflicts, but nothing to see until then), or ignore them and solve every conflict
when the merge request is opened.

### 2. The address `/` becomes the Home screen

R1 says the app opens on Home, and the app opens at `/`. Today `/` is "New product". The approved plan of spec 013 also uses `/`,
for its product list.

**Recommended:** `/` is Home; "New product" moves to `/products/new` (where spec 013 puts it too); spec 013's product list moves to
`/products`. An unknown address shows Home. The spec 013 session has to be told about `/products`.
**Alternative:** Home at `/home`, with `/` forwarding to it. Spec 013 stays as planned, at the cost of an extra address rule.

### 3. What the Home screen remembers when you change tabs

The spec says the TRM is kept while the app is open, and that the month and currency start fresh "each time the app opens". It does
not say what happens after visiting another tab.

**Recommended:** every visit to Home starts on the current month and COP, with the category charts closed; only the TRM is kept. So
after recording an expense you see it at once (AC31).
**Alternative:** keep the month and currency until the app is closed.

### 4. Six transaction types do not exist yet

AC6, AC7 and AC8 use Fee, Conversion loss, Hidden cost, 4x1000, Cashback and Earning, which specs 006 to 011 create.

**Recommended:** write their names and counting rules now, in the domain package only, with no database change. Their codes are
`fee`, `conversion_loss`, `hidden_cost`, `tax_4x1000`, `cashback` and `earning`; specs 006 to 011 add their type under that code,
and the chart then counts it with no further work. The type check fails if a new type has no counting rule. Until then those
criteria are tested with made-up records, at the rules and screen levels, not through the database.
**Alternative:** only count today's two types; each later spec edits the chart, and AC6 and AC7 stay untested for now.

## What Gets Built

The **Home** tab: month selector, currency dropdown, TRM input, an expense chart and an income chart by transaction type, and a
category chart under each.

**Covered:** R1 to R8 and AC1 to AC42. **Not covered:** the spec's non-goals, and the order with spec 009's report (not built).
R7's "the data on the device" means the data behind the data-access interface: today the PC's server, the phone's database after
spec 019.

**No new libraries and no database change.**

## How the Numbers Travel

```
Home screen (web)
  -> FinanceData.getMonthActivity("2026-11")        <- the data-access interface
        HttpFinanceData -> GET /api/month-activity?month=2026-11
Server: reads that month's transactions and the names of their categories. It calculates nothing.
  <- the records
Domain (in the browser): what counts, conversion with the TRM, totals, shares, order, grouping
  -> the screen draws the result
```

The calculation runs on the device, not the server, for two reasons: typing a TRM or switching the currency updates the charts
without asking the server again, and spec 019 can feed the same rules from the phone's database while the PC is off.

The answer holds only what the charts need: for each transaction its type, direction, currency, amount, commission and category; and
the id and current name of those categories, archived or not (AC27). No product, tag or transaction id. Amounts travel as text
holding whole minor units, so they stay exact (as in the plan of spec 013).

## Domain Package (`packages/domain/src/`)

| Module | Change |
|--------|--------|
| `charts/chart-types` | **New.** The chart type codes and labels, and the table "What Is Counted" (decision 4). "Transfer between my accounts" is marked as counted in neither chart |
| `charts/month-activity` | **New.** The shape of the answer above, checked with Zod on both sides |
| `charts/month-charts` | **New.** Counted amount, conversion (reusing `valueInCopMinor`, rounded per transaction), totals, shares, order, the category chart, and the grouping into "Other categories" above 7 |
| `charts/chart-trm` | **New.** Reads the typed TRM: empty, valid, or which error (reusing `parseDecimalInput`) |
| `shared/calendar` | **New:** `monthOf`, `previousMonth`, `nextMonth`, first day of a month |
| `shared/number-format` | **New:** `formatAmount` (`1.250.000,50`, `1,250,000.50`) and `formatShare` (always 1 decimal). Spec 013 plans `formatAmount` too: whichever merges second keeps one |

All of it uses whole numbers (`bigint`). A share is calculated in tenths of a percent and rounded half up, never through a float.

## Server (`apps/server/src/transactions/`)

| Request | Answer |
|---------|--------|
| `GET /api/month-activity?month=YYYY-MM` | `200` with the month's records; `400` if the month is missing or badly formed |

It reads from the first to the last day of the month, inside one database read, so the records and category names agree. It writes
nothing. The log keeps the route only, never the query, amounts or names.

## Web (`apps/web/src/`)

| Part | What it does |
|------|--------------|
| `features/home/home-screen` | Month selector, currency dropdown (the shared searchable dropdown), TRM input, the two charts |
| `features/home/use-month-activity` | Loads a month. Records of one month are never shown under another: while loading or after a failure there is no chart (AC32), only "Loading" or the error with "Try again" |
| `features/home/type-chart`, `category-chart` | Heading, total, pie and legend; opening and closing |
| `features/home/pie-chart`, `pie-geometry` | The pie, drawn as SVG |
| `App`, `lib/navigation`, `bottom-nav` | The Home tab first; addresses of decision 2. The "New product" links of empty forms point to `/products/new` |

- **The pie is drawn by hand.** *In plain words, SVG is a way to draw shapes in a web page; each slice is a shape made of two
  straight lines and an arc.* A chart library would add a large dependency for one shape. A single 100% slice is drawn as a circle
  (AC17), because an arc that ends where it starts draws nothing.
- **Keyboard and screen readers (R5):** the legend rows of a type chart are buttons that say whether their chart is open. Slices
  react to taps but are hidden from keyboards and screen readers, so nothing is offered twice. Category legend rows only show
  information. Nothing needs hover, so there are no tooltips.
- **Colors** go to slices by position (largest first), in an order checked for color blindness in light and dark; "Other
  categories" is gray. Slices are separated by a thin gap. Every value is also written in the legend, so color is never the only clue.
- **TRM:** held by `App`, which lives as long as the app is open (AC40), and never saved (AC41, AC42).
- **Open category charts** close when the month, currency or TRM changes (AC24, AC38).
- **Total** shows the currency code (`1.400.000,00 COP`); legend amounts show the number only, to fit 360px. The Combined view adds
  "USD converted at a TRM of 4.000,00".

`FinanceData` gets `getMonthActivity(month)`, implemented by `HttpFinanceData` and `MemoryFinanceData`.

## Testing

Test-first: each task's criteria become failing tests, seen failing, then code. Names start with `020 ACn`.

| Level | What it checks | Tool |
|-------|----------------|------|
| U: domain | Rules, without screen or database (pie geometry counts here) | Vitest |
| S: server | The real server with a real temporary database | Vitest |
| C: screen | The screen with the in-memory data access | Vitest + Testing Library |
| E: browser | A few whole flows at 360px, light and dark | Playwright |

| Criteria | Levels | Subject |
|----------|--------|---------|
| AC1 to AC3, AC5 | C (AC1 also E) | Tab, first screen, month selector, empty chart |
| AC4, AC16 | U, C | USD view and number formats |
| AC6 to AC8, AC11, AC13 | U, C | What is counted, including types not built yet |
| AC9, AC10, AC12 | U, S, C | Commission; first and last days of the month |
| AC14, AC15, AC17 | U, C | Totals, shares, order, a single slice |
| AC18 | C, E | Legend and colors |
| AC19 to AC24 | C (AC19, AC20 also E) | Opening, closing, replacing the category chart |
| AC25, AC26, AC28 | U, C | Grouping and sums |
| AC27 | S, C | Renamed and archived categories (changed directly in the test data) |
| AC29 | C, E | Keyboard only |
| AC30 | E | 360px, light and dark |
| AC31 | C, E | A new expense is counted |
| AC32 | C | Failure and retry |
| AC33, AC34, AC37, AC38, AC40 | U (AC37), C | Dropdown and TRM input |
| AC35, AC36, AC39 | U, C (AC35 also E) | Conversion |
| AC41 | C, E | TRM empty after reopening |
| AC42 | S, C | Nothing is saved or changed |

Also: a bad month is refused; the log holds no amount or name; every share rounding to 0.0% stays listed; the largest total and the
longest category name do not widen the page; many categories with equal amounts at the sixth place are ordered by label.

The browser tests share one database, so the spec 020 flows record their transactions in past months of their own.

**Tests of earlier specs whose expectation changes** (decision 2): the app opens on Home instead of "New product", an unknown
address shows Home, the empty-form links point to `/products/new`, the bottom bar lists Home first, and the product browser flows
start at `/products/new`.

## Assumptions to Review

The spec's four "Still to confirm" assumptions (TRM not saved; each USD transaction rounded before adding; the TRM asked even with
no USD transaction; a TRM change closes the category charts) are built as written. Approving this plan confirms them.

1. With more than 7 categories, the legend rows that are inside "Other categories" are gray like their slice and say so.
2. Combined totals are shown even above 9999999999999.99; that limit (001 R16) applies to values that are typed or saved.
3. A USD amount so small that it converts to 0.00 COP is left out, like any counted amount of 0.
4. "Current month" is the one when the Home screen was opened; it is not updated while the screen stays open.
5. Amounts always show 2 decimals.

## What Changed While Building (2026-11-29)

- **Spec 014 was merged into `main` during the work** and its changes are in this branch; the only conflict was one import
  list.
- **Spec 013 was merged next**, and spec 020 took it in afterwards, so the address change of decision 2 was made here: the
  product list moved from `/` to `/products` (`PRODUCT_LIST_PATH` in `lib/paths.ts`), `routeOf` sends product addresses to
  the product screens and anything unknown to Home, and the spec 013 tests that opened the list at `/` now open `/products`.
  Both specs had added the same `formatAmount`; spec 013's is kept, next to `formatShare` from this spec. Spec 013's
  `NEW_PRODUCT_PATH` replaces the one this spec had added.
- **The branch was moved to the new `main` without a commit:** it had none yet, so the work was set aside, the branch
  fast-forwarded, and the work put back.
- **Specs 006 to 011, 015, 019, 021 and 022 were merged next (2026-12-02)**, and this branch took them in the same way. What
  that changed here:
  - **No server request.** Since spec 019 every screen reads the device's own copy (`LocalFinanceData`), so
    `GET /api/month-activity` was removed. `monthActivity` (domain, `charts/month-activity.ts`) picks a month's records;
    `MemoryFinanceData.getMonthActivity` calls it and `LocalFinanceData` hands the call to it, as spec 015 does for its list.
    The server tests of AC12, AC27 and AC42 became domain and local data tests. Amounts no longer travel as text, so the
    Zod description is gone.
  - **The real types.** Specs 006 to 011 added every type under the codes of decision 4, so the charts use
    `TRANSACTION_TYPES` and its labels; `ACTIVITY_RULES` must have a row for each (the type check says so). The test-only
    way to add records of types that did not exist is gone; tests save them like any transaction.
  - **Spec 015's parts for this spec** (its Built Later table): "See transactions" moved from the product list to the home
    screen, where spec 015's AC1 now runs, and the transaction screens belong to the Home tab. The home screen uses spec 015's
    shared month selector (`components/month-selector.tsx`, which got the test id `chosen-month`).
  - **Reused from `main`:** `monthOf`, `previousMonth` and `nextMonth` (spec 015; only `firstDayOfMonth` is added),
    `formatRate` for the TRM line, and spec 015's test record builders (`test/transaction-records.ts`), which `test/records.ts`
    now wraps. The chart total keeps its own markup (bold amount, plain currency code) instead of `moneyText`.
  - **The 4x1000 of spec 011** is counted like any expense: two tests that record an expense from a CA in COP now expect it.
    The browser flows of this spec use BD accounts, which pay no 4x1000, so their totals hold only what they record.
  - Tests of specs 011 and 013 that opened the product list at `/` now open `/products`.
- **Slices have a hover title** (label and amount), which is also how the tests read them. Nothing depends on it.
- **A transaction with an unknown category** makes the rules fail, instead of drawing a wrong chart. The database cannot
  hold one.
- **Test order:** from the data access to the screen (T5 to T9), the tests were written before the code but were not run to
  see them fail first. The rules, the server and the app shell were seen failing.
- **AC12** also has a screen test, as the testing table says.

## Risks

| Risk | What we do |
|------|------------|
| Merge conflicts with specs 013 and 014 in the app shell, data access and number format | Decision 1; shell changes last and small |
| Spec 013 and this spec both claim `/` | Decision 2, agreed before either shell change |
| A later spec adds a type under another code | Decision 4: the codes are noted in the roadmap, and the type check requires a counting rule |
| Thin slices cannot be tapped | The legend row does the same (R5) |
| Large totals or long names overflow at 360px | Wrapping styles as in earlier screens, and a browser test with long values |
