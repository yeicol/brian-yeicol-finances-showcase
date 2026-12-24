# Spec 020: Home Screen Income and Expense Charts

Status: BUILT AND MERGED (final review done; no open questions). Built on 2026-11-29
Depends on: spec 001 (number input rules), specs 003 and 004 (income and expense transactions), specs 005 to 011 (the transaction types
they add), spec 014 (category names), `docs/glossary.md`, and the UI Rules in `CLAUDE.md`
Out-of-scope ideas live in `docs/roadmap.md`.

## Goal

When the app opens, the owner sees how the money of a month is distributed: one pie chart for expenses and one for incomes, split by
transaction type. Choosing a type opens a second pie chart that splits it by category.

Success looks like this: in November the expense chart shows "Regular transaction" 90.0%, "4x1000" 6.0% and "Fee" 4.0%. The owner taps
"Regular transaction" and a chart below it shows "Groceries" 55.0%, "Restaurant" 30.0% and "Transport" 15.0%.

## In Scope

- A home screen with an expense chart and an income chart by transaction type, for one month.
- Seeing one currency at a time, or both combined in COP with a TRM typed by hand.
- A category chart for a chosen type.

## Non-Goals (each moves to a later spec, see `docs/roadmap.md`)

- Periods other than one calendar month, and comparing months or showing trends
- Combining the currencies in USD, or converting each transaction with the TRM of its own date
- Looking up the TRM automatically, or saving the one typed
- Charts by tag, by product or by product type
- Listing the transactions behind a slice (a later spec; spec 015 lists all transactions)
- Balances, net worth, budgets and savings
- Reports about the 4x1000 monthly caps
- Exporting or sharing a chart

## User Story

As the owner, I want to see at a glance where my money came from and where it went this month, and look inside a type by category, so that I
understand my spending without adding records up myself.

## Key Terms

- **Chosen month** and **chosen currency view**: what the home screen is showing. The view is "COP", "USD" or "Combined".
- **Combined view**: the COP and USD transactions together, with the USD ones converted to COP at the typed TRM.
- **TRM**: COP per 1 USD, as in `docs/glossary.md`; here it is today's rate, typed by the owner.
- **Counted transaction**: a transaction that appears in a chart (see What Is Counted).
- **Share**: a slice's amount divided by the total of its chart, as a percentage.

## The Home Screen

| Element | Behavior |
|---------|----------|
| Month selector | Shows the chosen month as `YYYY-MM`, with controls for the previous and the next month. Starts on the current month, in the owner's local time zone. The next control is disabled on the current month |
| Currency dropdown | "COP", "USD" and "Combined". Starts on COP |
| TRM input | Shown only in the Combined view: COP per 1 USD, greater than 0, at most 2 decimals, typed by hand |
| Expense chart | A heading "Expenses", the total, a pie chart by transaction type and its legend |
| Income chart | A heading "Incomes", the total, a pie chart by transaction type and its legend |

The expense chart comes first. A chart with nothing to count shows "No expenses in 2026-11" or "No incomes in 2026-11" instead of the total,
the pie and the legend.

**Legend.** One row per type present, largest amount first (equal amounts by label), each with a color matching its slice, the label, the
amount and the share. A legend row and its slice do the same thing when tapped, so a thin slice can always be chosen from its row.

## What Is Counted

A transaction is counted when its date is in the chosen month, its currency belongs to the chosen view (both currencies in Combined), and
its type is listed here:

| Chart | Types | Counted amount |
|-------|-------|----------------|
| Expenses (outflows) | Regular transaction | The amount plus its commission |
| Expenses | Fee, Conversion loss, Hidden cost, 4x1000 | The amount |
| Incomes (inflows) | Regular transaction | The amount minus its commission |
| Incomes | Cashback, Earning | The amount |

"Transfer between my accounts" is in neither chart, because money moved between the owner's own products is not spent or earned. The fees,
conversion losses and taxes that a transfer causes are counted. A counted amount of 0 or less is left out.

## The Category Chart

- Choosing "Regular transaction" in a chart shows, directly below that chart, a second pie chart of the same transactions split by category,
  with the type's name as its heading and a legend like the one above.
- The other types have no category. Choosing one shows, in the same place, "<type> has no categories".
- Choosing the open type again closes it. Choosing another type of the same chart replaces it. Each of the two charts opens and closes its own.
- Changing the month, the currency view or the TRM closes both.
- With more than 7 categories, the pie shows the 6 largest and one "Other categories" slice for the rest. The legend still lists every
  category.
- A category is shown with its current name, archived or not.

## The Combined View

- The charts appear once a valid TRM is typed. Until then, the screen asks for it and shows no total, pie or legend.
- Each USD transaction's counted amount is multiplied by the TRM and rounded half up to 2 decimals, and then added to the COP amounts.
- All amounts are shown in COP, and the screen says which TRM was used.
- The same TRM applies to whichever month is chosen, so a past month shows its value at today's rate and changes when the TRM changes.
- The TRM is kept while the app is open, also when the month or the view changes. It is not saved: the next time the app opens, the input is
  empty.
- The number input rules of spec 001 (R15 and R16) apply to it, and it is shown in the COP format.

## Numbers

- Amounts are added exactly, and are shown in the number format of the chosen currency (COP in the Combined view).
- A share is rounded half up to 1 decimal. Shares may not add up to exactly 100.0% because of rounding.

## Requirements

- **R1.** The app has a "Home" tab, first in the bottom bar, and opens on it.
- **R2.** The home screen shows the elements described in The Home Screen.
- **R3.** Each chart counts transactions as described in What Is Counted.
- **R4.** The category chart behaves as described in The Category Chart.
- **R5.** Every slice can be identified and chosen without relying on color or hover: the legend carries the label, amount and share, its
  rows are at least 48px high, and it works with the keyboard.
- **R6.** Charts are readable at 360px width, in light and dark.
- **R7.** The screen reads the data on the device, shows it as it is when opened, and changes nothing.
- **R8.** The Combined view behaves as described in The Combined View.

## Effect on Earlier Specs

- The app opens on the home screen. The monthly balance report of spec 009 still comes before it when a balance is missing.

## Effect of Later Specs

- Spec 022 adds a "Yearly report" button beside "See transactions" at the top of the home screen (since 2026-12-17 "See transactions" is above the Expense and Income tabs, spec 015); it opens the yearly export screen
  (022 R1). It is built and tested with spec 022.
- Spec 025 adds the type Conversion earning: the income chart counts it at its amount, as it counts Cashback and Earning (025 R6, AC11).
- Spec 026 makes the category chart's slices (except "Other categories") and legend rows choosable: choosing a category opens the list
  of its tags below that chart (026 R1). This answers in part the non-goal "charts by tag".
- Spec 028 fills the Combined view's TRM with today's official TRM, until the owner types in it (028 AC23). This answers the non-goal
  "looking up the TRM automatically".
- Spec 030 changes the bottom bar to Home, Transaction, Statistics, Product and Category; "Home" stays first (R1 still holds).

## Acceptance Criteria

**Screen and selectors**

1. Given I open the app, then I see the home screen, "Home" is the first tab, and the expense chart comes before the income chart.
2. Given today is in November 2026, then the month selector shows "2026-11" and the next control is disabled; the currency is COP.
3. Given I press the previous control, then the month is "2026-10", both charts show October and the next control is enabled.
4. Given I choose "USD", then both charts count only USD transactions and use the USD number format.
5. Given no counted expense in the chosen month and currency, then the expense chart shows "No expenses in 2026-11" while the income chart still shows its own.

**What is counted**

6. Given regular expenses, a Fee, a Conversion loss, a Hidden cost and a 4x1000 expense in the month, then the expense chart has one row for each of the five types with the right total.
7. Given a regular income, a cashback and an Earning, then the income chart has one row for each of the three types.
8. Given a transfer between my accounts with a fee, then neither chart counts the transfer's expense or income, and the expense chart counts its Fee.
9. Given a regular expense of 100,000.00 with a commission of 1,500.00, then it counts 101,500.00.
10. Given a regular income of 500,000.00 with a commission of 2,500.00, then it counts 497,500.00.
11. Given a regular income whose commission equals or exceeds its amount, then it is not counted.
12. Given transactions dated the last day of October and the first day of December, then November counts neither.
13. Given a type with no counted transaction, then it has no slice and no row.

**Amounts and legend**

14. Given expenses of 900,000.00, 60,000.00 and 40,000.00 in three types, then the total is 1,000,000.00 and the shares are 90.0%, 6.0% and 4.0%, largest first.
15. Given three equal amounts, then each share is 33.3% and they are ordered by label.
16. Given the currency is COP, then 1250000.50 is shown as "1.250.000,50"; given USD, as "1,250,000.50".
17. Given only one type is present, then its slice fills the pie and its share is 100.0%.
18. Given any chart, then each legend row shows the label, amount and share, and its color matches its slice.

**Category chart**

19. Given I tap the "Regular transaction" row of the expense chart, then a category chart appears below it with the categories of those expenses, their amounts and shares.
20. Given I tap the "Regular transaction" slice, then the same category chart appears.
21. Given I tap "Fee", then I see "Fee has no categories" and no category pie.
22. Given a category chart is open, when I tap its type again, then it closes; when I tap another type of that chart, then it is replaced.
23. Given a category chart is open under the expenses, when I open one under the incomes, then both are shown.
24. Given a category chart is open, when I change the month or the currency, then it closes.
25. Given 9 categories, then the pie has the 6 largest and "Other categories" with the sum of the other 3, and the legend lists all 9.
26. Given 7 categories, then the pie has 7 slices and no "Other categories".
27. Given a renamed or archived category, then it appears with its current name.
28. Given the open category chart, then its amounts add up to the amount of its type.

**Use**

29. Given only the keyboard, then I can change the month and currency and open and close a category chart.
30. Given a 360px screen in light or dark, then no chart or legend is cut off and every legend row is at least 48px high.
31. Given I record an expense and then open the home screen, then the expense is counted.
32. Given the data cannot be read, then I see an error with a way to try again, and no chart with partial numbers.

**Combined view**

33. Given I open the currency dropdown, then it offers exactly "COP", "USD" and "Combined", with COP chosen when the app opens.
34. Given I choose "Combined", then I see an empty TRM input, a request to type the TRM and no charts; given "COP" or "USD", then there is no TRM input.
35. Given a regular expense of 1,000,000.00 COP, a Fee of 100.00 USD and a TRM of 4,000.00, then the combined expense total is 1,400,000.00 COP, with shares 71.4% and 28.6%, and the screen shows the TRM used.
36. Given two expenses of 10.01 USD each and a TRM of 4,000.55, then they add up to 80,091.02 COP (each rounded half up before adding).
37. Given an empty TRM, then I see the request for it; given one that is 0, negative, text, has more than 2 decimals or is above 9999999999999.99, then I see an error; in both cases there is no combined chart.
38. Given combined charts, when I change the TRM, then the converted amounts, totals and shares follow it and any category chart closes.
39. Given regular expenses of the category "Groceries" in COP and in USD, when I open "Regular transaction" in the Combined view, then "Groceries" shows their sum in COP.
40. Given I typed a TRM, when I change the month or switch to COP and back to "Combined", then the TRM is still there.
41. Given I typed a TRM, when I close and reopen the app and choose "Combined", then the input is empty.
42. Given I use the Combined view, then no transaction, product or TRM is saved or changed.

## Edge Cases and Error States

- No transactions at all, or none in the chosen month or currency
- A very small slice beside a very large one (chosen from its legend row)
- A share that rounds to 0.0% (still listed)
- Very large totals and long category names at phone width
- Many categories, and categories with equal amounts at the sixth place (ordered by label)
- A month before the first record
- The month changes while the screen is open: the screen keeps the chosen month until reopened
- Types whose features are not built yet simply have no transactions
- The Combined view with no USD transaction in the month (it still asks for the TRM)

## Assumptions

Confirmed by the owner:

- "Type" is the transaction type, and a type without categories says so when chosen.
- Transfers between my accounts are in neither chart.
- The charts show one month at a time.
- The currency dropdown offers COP (the default), USD and Combined, which converts everything to COP at the current TRM, typed by hand.
- A regular expense counts its amount plus its commission, and a regular income its amount minus its commission.
- The home screen is a new first tab, "Home", and the app opens on it.
- The screen starts on the current month and COP each time the app opens, and again on every visit from another tab, with
  the category charts closed. Only the typed TRM is kept between visits.
- The category chart appears directly below the chart that was tapped, and each chart has its own.
- With more than 7 categories, the smallest are grouped in the pie as "Other categories".
- Shares have 1 decimal and amounts are always shown next to them.

Confirmed by the owner with the plan, on 2026-11-29:

- The typed TRM is not saved, so it is typed again the next time the app opens.
- Each USD transaction is converted and rounded half up to 2 decimals before adding.
- The Combined view asks for the TRM even when the month has no USD transaction.
- Changing the TRM closes any open category chart.
- With more than 7 categories, the legend rows inside "Other categories" are gray like their slice and say so.
- Combined totals are shown even above 9999999999999.99; that limit (spec 001 R16) applies to values typed or saved.
- A USD amount that converts to 0.00 COP is left out, like any counted amount of 0.
- "Current month" is the one when the home screen was opened.
- Amounts always show 2 decimals.
- An unknown address shows the home screen.

## Open Questions

None.
