# Personal Finances: an offline-first finance tracker

[![Tests](https://github.com/yeicol/brian-yeicol-finances-showcase/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/yeicol/brian-yeicol-finances-showcase/actions/workflows/tests.yml)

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

## See it work offline

An expense is saved with no connection. Later the PC stores it, but its answer is lost on the way, so the phone sends the
same expense again. The PC still keeps one, not two.

<img src="images/offline-demo.png" width="560" alt="30-second animation. An expense is added while the phone is offline and waits on the phone, even after a reload. The PC then stores it but its answer is lost, so the phone sends it again. The PC ends with one expense, not two.">

This is the real app running on made-up data, and I made the connection fail on purpose. The line "The expense on the
PC" is read from the PC itself at every step. [How it works](#engineering-decisions)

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
flowchart TB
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

## Engineering decisions

The hard part of this app is one question: **how do you record money on a phone with no connection, and never lose or
duplicate anything?** Four decisions answer it.

**1. Repeating a sync is safe.**
The connection can drop after the PC stores an expense but before the phone hears back. The phone sends it again, and the
same lunch could be paid for twice. So each save carries its own id, time and record ids, and the PC recognizes one it
already has. *The cost:* no business rule may read the clock or create an id; both are always handed in.
See it in small in [`samples/offline-sync`](samples/offline-sync).

**2. Both devices run the same rules.**
The phone must work out a tax or a balance while offline, and the PC must check it later. Written twice, the two versions
would one day disagree. So the rules are one pure TypeScript package that both run, and a lint rule keeps UI, database and
network code out of it. *The cost:* the server has to be TypeScript too.

**3. A conflict is shown, never settled in silence.**
If the last change simply won, an edit could disappear without anyone knowing. So when a save no longer fits the PC's
data, the app shows it and asks what to do. *The cost:* the saves behind it wait until I answer.

**4. Unsent data survives an app update.**
A phone can hold expenses saved by an older version of the app. So a change to the format of synced data ships with a step
that upgrades them. *The cost:* those steps have to be tested and kept.

Two simpler rules support them:

- **Money is never a float.** Amounts and rates are whole numbers with explicit rounding ([`samples/money`](samples/money)).
- **Totals are worked out, not stored,** so they always match the records.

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

Three real examples, copied from the private repository:

| Example | What it shows |
|---|---|
| [Purchases with cashback](specs/006-purchases-with-cashback) | A spec with its plan and tasks: exact money, records saved together or not at all, and a plan that had to change |
| [Home screen charts](specs/020-home-charts) | A spec with its plan and tasks: four decisions with their alternatives, and charts that work without color or hover |
| [An excerpt of `CLAUDE.md`](docs/claude-md-excerpt.md) | The rules I give the AI: when it stops for my approval, and what "done" means |

For a feature with its code and tests as well, see [`samples/spec-to-code`](samples/spec-to-code).

## Code samples

| Sample | What it shows |
|---|---|
| [`samples/offline-sync`](samples/offline-sync) | Expenses recorded offline that arrive exactly once, tested with a connection that drops at random |
| [`samples/money`](samples/money) | Exact currency conversion, rounding, and sharing an amount out so the parts always add up |
| [`samples/encrypted-backup`](samples/encrypted-backup) | A sealed backup file: scrypt and AES-256-GCM with Node's own crypto, and tests that tamper with it |
| [`samples/spec-to-code`](samples/spec-to-code) | One small feature from start to end: its spec, plan, tasks, code and tests |

The offline sync sample was written for this page, to show the idea on its own; the others are copied from the app. A
pipeline checks the types and runs the tests of all of them on every pull request. To run them yourself, with Node.js 26:

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
```

## Author

Brian Restrepo, full-stack engineer · [github.com/yeicol](https://github.com/yeicol)

© 2026 Brian Restrepo. All rights reserved. See [LICENSE.md](LICENSE.md).
