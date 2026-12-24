# Plan 100: Rate Far From the TRM Warning

Status: BUILT on 2026-12-23, merged (approved by the owner the same day; no open questions)
Branch: `spec/100-rate-trm-warning`, on `origin/main` (`ae5fc88`, spec 099 merged) on 2026-12-23.

## Decisions

1. **No new data.** The TRM and the rate are already on the form. No migration, `DATA_VERSION` stays 45, nothing changes on the PC, so the real data and the saves waiting on the phone are not
   touched.
2. **Worked out on the form, with no question to the data.** Spec 099's section had to ask `FinanceData`, because a cap depends on the month's saved payments. Here both numbers are on
   the screen, so a pure function in the domain is enough: simpler, and there is no late answer to guard against.
3. **Compared without dividing.** "5% or more" is asked as `difference × 100 >= TRM × 5`, on whole numbers (bigint). *The other way* is to work out the percent first and compare that; but
   the percent is rounded, so 4.199,99 would become 5,0% and warn. Only the text uses the rounded percent, from `growthTenths`, which specs 030 and 041 use.
4. **A pause of one second before it appears** (a *debounce*: a timer that starts again at every keystroke, so it only ends once the typing stops). *The trade-off:* without it the code
   is a little simpler, but every ordinary rate would flash "99,9% better" after its first digit, and a warning that cries wolf stops being read. Showing it when the owner *leaves the
   field* was the other choice; but then touching "Save" straight from the field would make the form grow under the finger, and the touch could miss the button.
5. **Its own small component**, `RateWarning`, between the rate field and the "Conversion" values. The form's state does not know about it, so it cannot count as an unsaved change or
   stop a save.

No new dependency.

## Changes

| Where | What |
|---|---|
| `packages/domain/src/transactions/rate-distance.ts` (new), `index.ts` | `farRate(source currency, TRM, rate)`: the percent in tenths and `better` or `worse`, or null when it is not far |
| `apps/web/src/features/transfers/rate-warning.tsx` (new) | reads the two typed values, waits for the pause, shows the words |
| `apps/web/src/features/transfers/transfer-form.tsx` | `RateWarning` under the rate, for cross-currency transfers |
| `docs/`, `CLAUDE.md`, `e2e/` | below |

Reused: `parseDecimalInput` (reads the typed values as the save does), `growthTenths`, `formatShare`, and `isCrossCurrency`. The same form serves the edit, the templates and the
routes, so they need no code of their own.

## User Guide

- `investments-and-tax.md`, Buy or Sell Dollars: when the app warns and what to check, with a new picture, `transfer-rate` (a rate typed and not saved).
- The README's row for 100.

## Testing

Test-first, named `100 AC<n>`, with the spec's Example.

- Domain (`rate-distance.test.ts`): AC1, AC2.
- Web (`rate-warning.test.tsx`): the form (AC3 to AC9), a template (AC10), a route's step (AC11), the edit (AC12, AC14), the save (AC13).
- Browser (`cross-currency.spec.ts`): a far rate, the warning, its correction, and a very large rate at 360px, with the browser offline (AC15, AC16). I look at the form at 360px in light and dark.
- Then the full suites once, right before the merge request.

## Risks

- **The transfer form is much used.** The component only reads two texts and shows nothing on a transfer in one currency; the form's own tests must stay green.
- **Tests with a timer** can be slow or fail by chance. The web tests wait for the text, or use a clock they move by hand for the "between digits" case.
