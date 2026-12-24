# Spec 020: Tasks

Status: **approved by the owner on 2026-11-29; built the same day, brought up to date with `main` on 2026-12-02** (see `plan.md`). Merged.

In every task from T1 to T9, and in T10, write the tests named after the listed criteria first, see them fail, then write the code
until they pass. A criterion listed in more than one task gets a test at each level named in the plan.

- [x] **T0. Start.** `pnpm install` in the worktree; `lint`, `typecheck`, `format:check`, `test` and `test:e2e` pass before any change.

**Domain rules**

- [x] **T1. Months and number formats.** `monthOf`, `previousMonth`, `nextMonth`, `formatAmount`, `formatShare`. Tests: year
  changes; both currencies, zero, thousands, very large values (AC16).
- [x] **T2. Type charts.** Chart types, counting rules, totals, shares and order. Tests: AC4, AC6 to AC15, AC17.
- [x] **T3. Category chart and Combined view.** Category breakdown, grouping, TRM reading and conversion. Tests: AC25, AC26, AC28,
  AC35 to AC37, AC39; ties at the sixth place; a share of 0.0%; an amount converting to 0.

**Server and data access**

- [x] **T4. Request.** `GET /api/month-activity`. Tests: AC9, AC10, AC12, AC27, AC42; a bad month; the log holds no amount or name.
- [x] **T5. Data access.** `getMonthActivity` in the interface, the server version and the in-memory version. Tests: answers and
  failures are translated.

**Screen**

- [x] **T6. Selectors and states.** Month selector, currency dropdown, loading, error and empty states. Tests: AC2, AC3, AC5,
  AC32, AC33.
- [x] **T7. Type charts.** Pie, legend, totals. Tests: AC4, AC6 to AC11, AC13 to AC18; pie geometry.
- [x] **T8. Category chart.** Tests: AC19 to AC28; the keyboard part of AC29.
- [x] **T9. Combined view.** TRM input and messages. Tests: AC34 to AC40, AC42.

**App shell (after merging `origin/main`, plan decision 1)**

- [x] **T10. Home tab.** Merge `origin/main`; the Home tab and the addresses of decision 2; the TRM held by `App`; the earlier tests
  listed in the plan. Tests: AC1, AC29, AC31, AC40, AC41.

**Verification**

- [x] **T11. Browser flows.** At 360px, light and dark: record expenses, an income and a transfer in a past month; open the category
  chart from a row and from a slice; the Combined view; a reload empties the TRM; only the keyboard; long names and large totals; no
  sideways scroll; legend rows and controls at least 48px high; the earlier flows still pass (AC1, AC18 to AC20, AC29 to AC31,
  AC35, AC41).
- [x] **T12. Look at the screen.** Every state at 360px in light and dark, compared with the spec.
- [x] **T13. Close.** Every criterion has a passing test named after it; `lint`, `format:check`, `typecheck`, `test` and `test:e2e`
  pass; a fresh clone of the branch installs and passes; `plan.md` gets "What Changed While Building"; the spec's confirmed
  assumptions, the roadmap (status of 020, type codes under 006 to 011) and CLAUDE.md (Project Status, Architecture) are updated;
  commit, push and open the merge request only when the owner asks.
