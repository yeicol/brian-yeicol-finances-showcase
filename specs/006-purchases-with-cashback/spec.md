# Spec 006: Purchases That Generate Cashback

Status: BUILT AND MERGED (amended: no cashback input for types without cashback; no open questions; amended during planning on 2026-11-29:
the currency code (Records, AC16), the largest value (R8, AC32), the wording of AC26, cashback on a TC, and expenses saved before
this spec)
Depends on: spec 001 (cashback % and cashback target of a product), spec 003 (income transactions), spec 004 (expense transactions),
spec 005 (transaction types and tied transactions), `docs/glossary.md`, and the UI Rules in `CLAUDE.md`
Out-of-scope ideas live in `docs/roadmap.md`.

## Goal

When the owner records a purchase, the expense form offers a Cashback % pre-filled from the product. Saving creates the expense and, when
there is a cashback, an income of type "Cashback" on the product chosen as the cashback target, tied to the expense.

Success looks like this: the owner records "200,000 COP on TC - Visa" with a cashback of 1.5%, and the app saves the expense and a tied
income of 3,000.00 on the product that the card sends its cashback to, for example "CA - Main account".

## In Scope

- A "Cashback %" input on the regular expense form.
- Calculating the cashback and creating its tied income when the expense is saved.

## Non-Goals (each moves to a later spec, see `docs/roadmap.md`)

- Cashback on transfers (never applies)
- 4x1000 on a purchase (spec 011); criteria here that count transactions do not include 4x1000 expenses
- Entering a cashback income by hand, or recording a cashback that arrives later than the purchase
- Changing a product's cashback % or cashback target (set in spec 001; changed later in the manage-products spec)
- Editing or deleting transactions; deleting the expense will also delete its cashback income (specs 016 and 017)
- Balance effects. Balances are counted by the monthly report (specs 009 and 010); a cashback income on a TC is an inflow, so it raises
  the TC's available credit like any other income (decided 2026-11-29)
- Cashback for expenses saved before this spec: they keep no cashback % and get no cashback income (decided 2026-11-29)
- Cashback limits, caps and expiry
- Currency conversion (the cashback target always has the same currency as the product, by spec 001)

## User Story

As the owner, I want my purchases to record their cashback automatically, with the percentage of the day, so that I don't have to enter
the cashback income by hand and I can always trace it back to the purchase.

## Transaction Type

A new transaction type is introduced here:

| Type | Meaning | Who creates it |
|------|---------|----------------|
| Cashback | Money returned to the owner by a purchase | Created automatically, as an income tied to the purchase expense |

The purchase itself stays a "Regular transaction" (money going to a third party).

## Records

**Expense (regular, as in spec 004), with one more field:**

| Field | Source | Notes |
|-------|--------|-------|
| cashback % | User | The percentage used for this purchase, 0 to 100; empty when there is no cashback |

The expense keeps its full amount. The cashback is a separate income; it never reduces the amount spent.

**Cashback income (created automatically when the expense has a cashback):**

| Field | Value |
|-------|-------|
| direction | Inflow |
| type | Cashback |
| source product | None (the cashback comes from a third party, such as the bank or the card issuer) |
| target product | The cashback target stored on the expense's product |
| currency | The expense's currency code (the cashback target has the same currency) |
| amount | The calculated cashback amount |
| commission | None (mode None, amount 0), even if the target product has an inflow fee |
| date | The same date as the expense |
| category and tags | None |
| tied transaction | The expense |
| created at / updated at | UTC; equal on creation, and the same as the expense |

Rules:

- **Cashback amount:** the amount spent times the cashback % divided by 100, rounded half up to 2 decimals. The commission is not part of the base.
- **When the income is created:** only if the cashback % is greater than 0 and the calculated cashback amount is greater than 0.
- **Cashback target:** the one stored on the product when the expense is saved: the product itself, or another product of the same currency.

## Requirements

- **R1.** With "Regular transaction" selected and a source product chosen, the expense form shows a "Cashback %" input right after the
  commission. The order becomes: transaction type, source product, amount spent, commission, cashback %, date, category, tags.
  The input is disabled until a product is chosen. It is hidden when the chosen product's type has no cashback (its "Cashback %" is No
  in `type-rules.md`, as for CASH), and the expense is then saved with no cashback %. It is not shown for a transfer.
- **R2.** When a product is chosen, the cashback % input is filled with that product's cashback % (empty if the product has none). The
  owner can edit or clear it for this purchase, for example for a promotion; the product's own cashback % does not change. When the source
  product changes, the input is cleared and filled again from the new product (or hidden, as in R1).
- **R3.** The cashback % is optional. When filled it is a number from 0 to 100 with at most 2 decimals. Empty or 0 means no cashback.
- **R4.** On save, the expense is created as in spec 004, plus the cashback % used. If the cashback % is greater than 0 and the calculated
  cashback amount is greater than 0, a cashback income is created as described in Records. Otherwise no income is created and the expense
  is still saved.
- **R5.** The expense, the cashback income and any new tags are saved together: all of it, or nothing. Both transactions have the same date
  and timestamps, and the income is tied to the expense.
- **R6.** When saving with a cashback, the cashback target product must still be eligible (not archived, same currency as the purchase's
  product). Otherwise the save fails with an error that says what to do: clear the cashback % for this purchase, or change the product's
  cashback target. Nothing is saved.
- **R7.** After a successful save, the user sees a confirmation and the form is reset, including the cashback % input.
- **R8.** The amount spent keeps the largest value of spec 004 R15 (9999999999999.99, as in spec 001 R16). The cashback amount is never
  larger than the amount spent (the cashback % is at most 100), so it never passes that value either.

## Effect of Later Specs

- Spec 024 moves the category and tags to right after the source product; the cashback % stays right after the commission (024 R3, AC12).

## Acceptance Criteria

**Form**

1. Given I choose "Regular transaction", when I look at the form, then I see, in this order, the transaction type, source product, amount spent, commission, cashback %, date, category and tags, and the cashback % input is disabled.
2. Given I choose "Transfer between my accounts", then there is no cashback % input.
3. Given the product "TC - Visa" has a cashback % of 1.5, when I choose it, then the cashback % input shows 1.5 and is enabled.
4. Given a product with no cashback %, when I choose it, then the cashback % input is empty.
5. Given the input was pre-filled with 1.5, when I change it to 5 and save, then the expense uses 5 and the product's own cashback % is still 1.5.
6. Given I chose a product and then choose another one, then the cashback % input is cleared and filled again from the new product.

**Validation**

7. Given I enter a cashback % of 101, -1, 1.555 or text, then I see an error and nothing is saved.
8. Given I leave the cashback % empty or enter 0, then no cashback is created.

**Calculation and creation**

9. Given a purchase of 200000 COP with a cashback of 1.5%, when I save, then a cashback income of 3000.00 is created.
10. Given a purchase of 333.33 USD with a cashback of 1.5%, when I save, then the cashback income is 5.00 (4.99995 rounded half up).
11. Given a purchase of 0.10 USD with a cashback of 1%, when I save, then the calculated cashback rounds to 0.00, so no income is created, and the expense is saved.
12. Given a purchase with a commission, when I save with a cashback, then the cashback is calculated on the amount spent only, not on the amount plus the commission.
13. Given I save a purchase with no cashback, then exactly one transaction is created, the expense, as in spec 004.
14. Given a CA whose cashback goes to itself, when I save a purchase with a cashback, then the cashback income is created on the same CA.
15. Given "TC - Visa" sends its cashback to "CA - Main account", when I save a purchase with a cashback, then the cashback income is created on "CA - Main account".
16. Given a cashback income was created, then it has direction Inflow, type Cashback, no source product, the cashback target as target product, the expense's currency code, the same date as the expense, no commission, no category and no tags.
17. Given a cashback income was created, then it is tied to the expense, the expense has no tied transaction, and each can be found from the other.
18. Given a cashback income was created, then the expense keeps its full amount spent, and it stores the cashback % used.
19. Given a cashback income was created, then both transactions have equal created and updated timestamps in UTC, the same on both.
20. Given the cashback target product has an inflow fee, when a cashback income is created, then its commission is None with an amount of 0 (the cashback income carries no commission, confirmed by the owner).

**Cashback target**

21. Given the cashback target product was archived after the purchase's product was created, when I save with a cashback %, then I see an error explaining that I can clear the cashback % or change the target, and nothing is saved.
22. Given the same situation, when I clear the cashback % and save, then the expense is saved with no cashback.

**Saving**

23. Given I fill the form with a cashback and new tags and save, then the expense, the cashback income and the new tags are all saved.
24. Given saving fails for a technical reason, then I see an error, my inputs are kept, and neither the expense nor the income was saved.
25. Given I press Save twice quickly, then exactly one expense and one cashback income are created.
26. Given I pressed Save and the request reached the database of the device in use, when I close the page before the confirmation appears, then the expense and its cashback income exist in full; given it never reached that database, then nothing exists; in neither case is only one of them created.
27. Given a successful save, then I see a confirmation and the form is back to its initial state, with the cashback % input empty and disabled.

**Types without cashback**

28. Given I choose a CASH product as the source, then no cashback % input is shown.
29. Given I chose a product with a cashback % and then choose a CASH product, when I save, then the expense has no cashback % and no cashback income is created.
30. Given I chose a CASH product and then choose a TC, then the cashback % input is shown again, filled from the TC.
31. Given a request to save an expense from a CASH product with a cashback % reaches the system, then it is rejected and nothing is saved.

**Largest value**

32. Given a purchase of 9999999999999.99 with a cashback of 100%, when I save, then the cashback income is 9999999999999.99; given an amount spent of 10000000000000.00, then I see the error of spec 004 R15 and nothing is saved.

## Edge Cases and Error States

- A product with no cashback % where the owner types one for a single purchase (the promotion case)
- A cashback of 0 or a calculated cashback below 0.01 (the expense is saved, no income)
- A cashback target that is the product itself
- A cashback target that was archived since the product was created
- A TC whose cashback goes to the TC itself: the cashback income is an inflow, so it raises the TC's available credit (decided 2026-11-29)
- The cashback usually arrives days or weeks after the purchase: for now the income uses the purchase date
- The page is closed before Save is pressed: nothing is created
- The page is closed or the connection drops after Save is pressed: both transactions or none, never one, in the database of the device in use
- An amount spent above 9999999999999.99 (R8)

## Assumptions (confirmed by the owner)

- The purchase stays a "Regular transaction"; only the automatic income has the new type "Cashback".
- The cashback income has no source product (the cashback comes from a third party), and no category or tags; its type already says what it is.
- The cashback is calculated on save and is never typed as an amount.
- The cashback % input appears on every regular expense of a product whose type can have cashback. That way a promotion can be entered even when the product has no cashback %. Types without cashback, such as CASH, do not show it.
- The cashback income uses the purchase date, even if the cashback arrives later. The owner can change the date later (spec 016).
- A calculated cashback that rounds to 0.00 creates no income.
- If the cashback target is no longer eligible, the save is rejected instead of silently dropping the cashback.
- All dropdowns follow the UI Rules in `CLAUDE.md` (search and autocomplete).
- Added 2026-11-29: "the database of the device in use" (AC26) is the PC's database until offline use and sync (spec 019) is built.
- Added 2026-11-29: the cashback income stores the currency code, copied from the expense (CLAUDE.md: every monetary value is stored
  with its currency code).
- Added 2026-11-29: since spec 013, archiving a cashback target or changing its currency sends its senders back to "This product", so
  the app no longer leaves a product pointing to an archived or other-currency target. R6, AC21 and AC22 stay as a safeguard (spec 013
  says so); their tests set up such a target directly in the database.
- Added 2026-11-29: spec 013 AC16 (changing a product's cashback % never changes the cashback of a saved expense) is built and tested
  with this spec.

## Open Questions

None.
