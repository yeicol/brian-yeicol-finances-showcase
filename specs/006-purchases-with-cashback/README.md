# Spec 006: purchases that generate cashback

When I record a card purchase, the app works out its cashback and saves it as an income tied to the purchase.

A short feature to describe, and a good example of how I handle money. If you only have two minutes, look at:

- **Exact amounts.** [Acceptance criteria 9 to 12](spec.md#acceptance-criteria): 4.99995 becomes 5.00, and a cashback that
  rounds to zero creates no record. The plan does it with whole numbers only, never a float.
- **Both records or neither.** Criteria 23 to 26: what must be true when saving fails, when Save is pressed twice, and when
  the page closes halfway.
- **A plan that changed.** The plan was approved before offline sync existed.
  [Changes After Spec 019](plan.md#changes-after-spec-019-2026-11-29-before-building) says what had to move once it did.
- **What really happened.** [What Changed While Building](plan.md#what-changed-while-building-2026-11-29) also records what
  went differently from the plan, such as which tests were not written first.

## Files

[spec.md](spec.md) says what and why · [plan.md](plan.md) says how · [tasks.md](tasks.md) is the checklist

## Words used

| Word | Meaning |
|---|---|
| CA | Savings account (*cuenta de ahorro*) |
| TC | Credit card (*tarjeta de crédito*) |
| CASH | Physical cash |
| 4x1000 | A Colombian tax on money leaving some accounts |
| "the owner" | Me, the app's only user |

Copied from the private repository. Only the status and branch lines were updated. Files and specs mentioned here that you
cannot find are in that repository.
