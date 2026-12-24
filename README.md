# Personal Finances: an offline-first finance tracker

A full-stack TypeScript app I designed and use every day to follow my income, expenses, accounts and investments in two
currencies. It runs on my phone, works fully offline, and syncs with my own PC, so my financial data stays on my devices.

> **This is a showcase, not the full source.** The app holds a real person's finances, so its repository is private. Here
> you find the case study, screenshots and a few code samples. Every name and amount shown is made up.
> I can give interviewers read access to the full code on request.

| Home | Cash flow | Month in review |
|---|---|---|
| <img src="images/home.png" width="250" alt="Home screen: payments due, the month's projection and a budget that is over its limit"> | <img src="images/cash-flow.png" width="250" alt="Cash flow screen: expected incomes, spending and net worth for the next six months"> | <img src="images/month-review.png" width="250" alt="Month in review: expenses, incomes and savings rate compared with the month before"> |

| Spending by day | Budgets | Products |
|---|---|---|
| <img src="images/spending-days.png" width="250" alt="Calendar with each day shaded by how much was spent"> | <img src="images/budgets.png" width="250" alt="Budgets with the amount used, carried over and projected"> | <img src="images/products.png" width="250" alt="List of accounts, cards and investments with their balances"> |

## The problem

Colombian personal finance has rules that general budgeting apps do not cover: accounts in pesos and dollars, the
official daily exchange rate (TRM), a tax on money leaving some accounts (4x1000), and pension and severance funds beside
ordinary savings. I also wanted to record an expense anywhere, with or without a connection, without handing my data to a
third party.

## What it does

- Records income, expenses and transfers, including transfers between currencies with their fees and exchange losses
- Works out the 4x1000 tax with its monthly exemption caps
- Compares each month's real balances with the records, and explains every difference
- Reads electronic invoices and tracks what each product costs over time, per store and per brand
- Tracks investments by purchase lot, with realized gains
- Projects cash flow, balances and budgets for the coming months
- Exports to Excel, and makes encrypted backups

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Phone (installed PWA)"]
    UI["React screens"] --> Local["Local copy<br/>IndexedDB + waiting saves"]
    Local --- RulesA["Domain rules"]
  end
  subgraph PC["Home PC"]
    API["Fastify API"] --> DB[("SQLite")]
    API --- RulesB["Domain rules<br/>(same package)"]
  end
  Local <-->|"sync over a private network"| API
  API -->|"encrypted backups"| Cloud["Cloud storage"]
```

| Area | Choice |
|---|---|
| Language | TypeScript (strict), pnpm monorepo |
| Web | React, Vite, Tailwind CSS, shadcn/ui, my own service worker |
| Server | Node.js, Fastify, SQLite, Drizzle |
| Validation | Zod schemas shared by both sides |
| Tests | Vitest, Playwright |

## Decisions I would defend in an interview

**One set of business rules, run on both devices.** The rules live in a pure TypeScript package with no UI, database or
network code; a lint rule enforces it. The phone applies a save at once while offline, and the PC checks it again with the
same code when it arrives.

**A save is a fact that can be replayed.** Each save carries its own time and record ids, and the rules never read the
clock or create ids. The phone and the PC therefore build identical records, and repeating a sync creates no duplicates.

**A conflict is shown, never resolved in silence.** For financial data, losing an edit quietly is worse than asking.

**Money is never a float.** Amounts, rates and share quantities are whole numbers (`bigint`), with explicit rounding.
See [`samples/money`](samples/money).

**Totals are worked out, not stored.** Balances, budgets, projections and gains are calculated from the records, so they
cannot drift away from them.

**Data outlives versions.** Saves waiting on a phone may come from an older version of the app, so changes to synced data
ship with an upgrade step for them, along with any database migration.

### Trade-offs I accepted

- **One device at a time.** I chose not to support concurrent editing: there is one user, and it kept sync much simpler.
- **The server is a home PC.** It costs nothing and keeps the data home, but syncing and backups wait until it is on.
- **No login.** The server is reachable only from my own devices on a private network. A public version would need
  authentication first.

## How I work

Each feature goes through the same loop: **specify → plan → tasks → failing tests → code → verify**. A spec says what and
why, with acceptance criteria in Given/When/Then form, and each test is named after the criterion it covers.

The result so far: more than 100 specs, more than 5,000 automated tests, browser tests on a phone-sized screen, and a
pipeline that runs all of them on every merge request.

**I build with an AI coding assistant (Claude Code), and I say so openly.** I decide what to build, approve each spec
and plan before any code is written, and review and merge every change. The specs and tests are what keep that way of
working under control.

## Code samples

| Sample | What it shows |
|---|---|
| [`samples/money`](samples/money) | Exact currency conversion, rounding, and sharing an amount out so the parts always add up |
| [`samples/encrypted-backup`](samples/encrypted-backup) | A sealed backup file: scrypt and AES-256-GCM with Node's own crypto, and tests that tamper with it |
| [`samples/spec-to-code`](samples/spec-to-code) | One small feature from start to end: its spec, plan, tasks, code and tests |

The samples are copied from the app to be read. They are not a package to install.

## Author

Brian Restrepo, full-stack engineer · [github.com/yeicol](https://github.com/yeicol)

© 2026 Brian Restrepo. All rights reserved. See [LICENSE.md](LICENSE.md).
