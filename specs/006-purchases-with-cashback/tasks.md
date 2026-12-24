# Spec 006: Tasks

Status: **approved by the owner on 2026-11-29; built on 2026-11-29, after spec 019** (see `plan.md`). Merged.

In every task, write the tests named after the listed criteria first, see them fail, then write the code until they pass.
A criterion listed in more than one task gets a test at each level named in the plan.

- [x] **T0. Start.** `spec/006-purchases-with-cashback` cut from `origin/main`; spec 006 amended with the owner on
  2026-11-29 (currency in the record, R8 and AC32, AC26 wording, cashback on a TC, older expenses, 013 AC16 here); the roadmap and the
  build order kept (spec 019 first).

**Domain rules**

- [x] **T1. Type and record.** The `cashback` type and `cashbackPercentHundredths` (null on incomes and transfers). Tests: the type
  label; incomes, expenses without a %, and transfers are built with null (AC13); the record comparisons of specs 003 to 005 gain the
  field.
- [x] **T2. Reading and calculating.** `readCashbackPercent`, `cashbackAmount`, `hasCashback`. Tests: AC7, AC8, AC9 to AC12, AC32.
- [x] **T3. Product options.** `cashback` on each expense product option. Tests: AC3, AC4, AC28 (null for CASH), null on income options.
- [x] **T4. Building an expense with cashback.** `expenseInputSchema`, `validateExpenseInput`, `buildNewExpense` with `newId`.
  Tests: AC5, AC8, AC9, AC13 to AC23, AC29, AC31, AC32; a missing target.

**Database and server**

- [x] **T5. Migration.** `cashback_percent_hundredths`, the `cashback` type and the new checks; `pnpm db:generate`, read the SQL and fix
  the copy step if needed. Tests: spec 003 to 005 rows, tags and ties survive; the database refuses a cashback % on an income or a
  transfer, and a cashback row with a source, a category, a commission or no tie.
- [x] **T6. List.** `GET /api/expense-products` with `cashback`. Tests: AC3, AC4, AC28.
- [x] **T7. Saving.** `POST /api/expenses` with `cashbackPercent` and the cashback income in the same transaction.
  Tests: AC5, AC8 to AC23, AC29, AC31, AC32; a retry with the same id; a retry with a changed %; 013 AC16.
- [x] **T8. Reliability and privacy.** Tests: AC24, AC25, AC26; the log holds no amount, percentage, name or label.

**Screen**

- [x] **T9. Data access.** `cashbackPercent` in the HTTP and in-memory versions, the save result's cashback line. Tests: answers and
  failures translated correctly; the in-memory save ties the income.
- [x] **T10. Form state.** `cashbackPercent` in the reducer. Tests: AC6, AC27, AC29, AC30; the income form state unchanged.
- [x] **T11. Form.** The Cashback % input, its place, its messages, the confirmation line. Tests: AC1 to AC8, AC13, AC21 to AC25,
  AC27 to AC30.

**Verification**

- [x] **T12. Browser flows.** At 360px, light and dark: record a purchase on "Cashback Visa" with its cashback sent to "Cashback Main
  account"; the confirmation with the cashback line and the reset (AC1, AC3, AC9, AC15, AC27); no sideways scroll; controls at least
  48px high; every earlier flow still passes.
- [x] **T13. Look at the screen.** Every cashback state at 360px in light and dark (the real viewport as well as full-page screenshots),
  compared with the spec; the income and transfer forms too.
- [x] **T14. Close.** Every criterion in the plan's table has a passing test named after it; `lint`, `format:check`, `typecheck`,
  `test` and `test:e2e` pass; `plan.md` gets a "What Changed While Building" section; the roadmap (spec 006 and "Waiting from spec
  013") and CLAUDE.md (Project Status) are updated; commit, push and open the merge request with `git push -o merge_request.create`
  only when the owner asks; then `git checkout --detach` in the worktree.
