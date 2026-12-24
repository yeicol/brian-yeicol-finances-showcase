# Spec 100: Rate Far From the TRM Warning

Status: BUILT on 2026-12-23, merged (approved by the owner the same day; no open questions)
Depends on: spec 008 (cross-currency transfers: the TRM and the rate applied), spec 025 (conversion losses and earnings), spec 028 (the TRM filled in on the form), spec 016 (edit
forms), spec 043 (templates fill the form), spec 079 (a route's step is the transfer form), spec 037 (unsaved changes), `docs/glossary.md`, and the UI Rules in `CLAUDE.md`
Out-of-scope ideas live in `docs/roadmap.md`.

## Goal

On a transfer between COP and USD the owner types the rate the bank or wallet applied. A mistyped rate, such as 3.590,00 in place of 3.950,00, is saved without a word: the
app records a conversion earning that never happened, and a balance that is wrong. A really expensive conversion passes unnoticed the same way. This spec says, on the form, when
the rate is far from the TRM.

It only informs. No save is stopped, no amount changes, and nothing new is stored.

Success looks like this: the owner sends pesos to a dollar wallet with a TRM of 4.000,00 and types 4.400,00. Under the rate they read "Far from the TRM: This rate is 10,0% worse
for you than the TRM. Check that it is right." They look at the bank's receipt, see 4.040,00, correct it, and the warning is gone.

## In Scope

- A warning under "Conversion rate applied by the source product" on the transfer form: new, edit, filled from a template or a planned payment, and a route's step.

## Non-Goals

- Stopping a save, or asking to confirm it; a line in the confirmation after a save
- A limit chosen by the owner, or a different one per product or per direction
- Comparing with the rates the owner usually gets, or with another day's TRM
- Checking that a typed TRM is the official one of its day
- Marking saved transfers whose rate is far, on the list, the details, transfer chains or reports
- The warning on a template's or a planned payment's own form, which have no TRM
- Counting the commission or the fees in the distance

## User Stories

- As the owner, I want to be told that the rate I typed is far from the TRM, so that I correct a typing mistake before it is saved.
- As the owner, I want to see that a conversion is expensive before I save it, so that I look for another way next time.

## Key Terms

- **Rate distance**: how far the rate applied is from the TRM on the form, as a percent of the TRM: the difference between the two, without its sign, over the TRM.
- **Far from the TRM**: a rate distance of 5% or more, on either side. The exact values are compared, before any rounding.
- **Better or worse for the owner**, as in spec 025:

| | Rate above the TRM | Rate below the TRM |
|---|---|---|
| COP to USD | Worse (each dollar costs more) | Better |
| USD to COP | Better (each dollar gives more) | Worse |

## The Warning

On a transfer between a COP and a USD product, right under the rate and above the "Conversion" values, when the rate is far from the TRM:

> **Far from the TRM**
> This rate is 10,0% worse for you than the TRM. Check that it is right.

- "worse" or "better", as Key Terms says. The percent has 1 decimal, rounded half up, in the COP format, as the TRM and the rate are written.
- It compares the two values on the form, "TRM of the transaction date" and the rate, whoever typed or filled them. It needs both to be valid and above 0; it does not wait for the
  amount.
- It appears once neither value has changed for one second, so it does not flash while a rate is being typed ("3", "39", "395" are all far from 4.000,00). It goes away at once when a
  value changes, and comes back a second later if the rate is still far.
- It follows every change of the two values: another date that fills in another TRM, a TRM typed over, a template that fills a rate from months ago.
- On an edit it is there too when the saved values are far, before anything is changed.
- It never stops the save, takes no focus, and is not a change of the form (spec 037).

## Example

Made-up data, with a TRM of 4.000,00.

| Transfer | Rate applied | Warning |
|---|---|---|
| COP to USD | 4.400,00 | 10,0% worse |
| COP to USD | 4.200,00 | 5,0% worse |
| COP to USD | 4.199,99 | None |
| COP to USD | 3.800,01 | None |
| COP to USD | 3.800,00 | 5,0% better |
| COP to USD | 3.590,00 | 10,3% better |
| USD to COP | 4.400,00 | 10,0% better |
| USD to COP | 3.590,00 | 10,3% worse |
| USD to COP | 40.000,00 | 900,0% better |
| Either | 4.000,00 | None |

## Requirements

- **R1.** The rate distance, whether it is far and its side are worked out as Key Terms says, with whole numbers only.
- **R2.** The transfer form shows the warning described in The Warning, wherever that form is used.
- **R3.** Nothing is stored, no save is stopped or changed, and it works with the PC off.
- **R4.** It is readable at 360px in light and dark; what it says is never told by color alone.

## Effect on Earlier Specs

- Spec 008 and 025: the non-goal "Warning when the rate applied is far from the TRM" is built here. What a transfer saves does not change.

## Acceptance Criteria

Made-up data: the Example, unless said otherwise.

**The distance (R1)**

1. Given each row of the Example, then the warning says what its row says, or is not there.
2. Given a TRM of 3.517,43, then a rate of 3.693,30 has no warning and 3.693,31 has one, "5,0%".

**The form (R2)**

3. Given COP to USD, a TRM of 4.000,00 and a rate of 4.400,00, then under the rate I read "Far from the TRM" and "This rate is 10,0% worse for you than the TRM. Check that it is
   right."; given USD to COP, then it says "better".
4. Given I am typing 3950, then no warning appears between its digits; given I typed 3590 and stop, then it appears after one second.
5. Given the warning is there, when I correct the rate to 4.040,00, then it goes away at once and does not come back.
6. Given no amount typed, then the warning is there all the same.
7. Given the rate or the TRM is empty, 0 or not a number, then there is no warning.
8. Given a rate of 4.100,00 and a TRM of 4.000,00, when I change the date and the new date's TRM is 3.800,00, then the warning says "7,9% worse"; when I type a TRM of 4.050,00, then
   there is no warning.
9. Given a transfer in one currency, then there is no warning.
10. Given a template that fills a rate of 3.500,00 and a TRM of 4.000,00, then the warning is there without typing anything.
11. Given a step of a route between COP and USD, then the warning is there as on any transfer.
12. Given a saved transfer with a TRM of 4.000,00 and a rate of 4.400,00, when I open its edit form, then the warning is there; when I change the rate to 4.040,00, then it is gone.

**It only informs (R3)**

13. Given the warning, when I press "Save", then it saves with no question, with the same records as without the warning.
14. Given an edit form with the warning and nothing changed, when I leave, then nothing is asked.
15. Given the PC is off and the TRM is on the form, then the warning works.

**Use (R4)**

16. Given a 360px screen in light or dark and a very large rate, then nothing is cut off and nothing scrolls sideways.

## Edge Cases and Error States

- The day's TRM cannot be got: the field is empty with its note (spec 028) and there is no warning; it can appear once the owner types the TRM, which a transfer between COP and USD needs
  to be saved.
- The mistake is in a typed TRM, not in the rate: the warning appears as well, since the two are far apart. The TRM is right above the rate.
- "Save" pressed less than a second after typing: it saves, and the warning is not seen.
- Changing the source or the target product clears the TRM and the rate (spec 008 R6), and with them the warning.
- A distance that rounds to 5,0% but is below 5%: no warning, as with 4.199,99.

## Assumptions

Decided by the owner on 2026-12-23:

- "Far" is 5% or more of the TRM, one fixed limit.
- Both sides warn: worse and better than the TRM.
- It says the percent and the side; the money is already in the "Conversion" values below it.

For review with the spec:

- Assumption: the warning waits one second after the last keystroke, so an ordinary rate never makes it flash.
- Assumption: it compares with the TRM on the form, also when the owner typed it, because the transfer is saved with that one.
- Assumption: on an edit it is shown from the start, since the saved rate may be the mistake the owner came to correct.

## Open Questions

None.
