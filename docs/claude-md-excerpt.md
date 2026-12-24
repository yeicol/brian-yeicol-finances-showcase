# How I instruct the AI: an excerpt of `CLAUDE.md`

`CLAUDE.md` is the file Claude Code reads at the start of every session. It holds the rules of the project, so I do not have
to repeat them and a new session works like the last one.

This is an excerpt. The rules below are copied word for word from the real file, which is about 700 lines long. I left out
the architecture, the commands, how my own devices are set up, and rules that only make sense with the full code. "The owner"
is me.

What I would point out:

- **The AI stops for approval** after writing the plan, and it never merges its own work.
- **It asks instead of assuming**, and says so when the code and the spec disagree.
- **"Done" is defined**, so it does not depend on anyone's opinion that day.

---

## Workflow (Spec Driven Development)

- Loop: specify -> plan -> tasks -> implement -> verify -> update the spec.
- One spec at a time, each in its own session and on its own branch.
- Write `plan.md` and `tasks.md`, then **stop for the owner's approval**. After approval, implement and verify the whole spec.
- The spec is the source of truth. If code and spec disagree, flag it; do not silently pick one.
- `spec.md` describes WHAT and WHY. HOW (architecture, libraries) belongs in `plan.md`.
- `plan.md` and `tasks.md` are written only when implementation is about to start.
- Every requirement needs acceptance criteria in Given/When/Then form, plus edge cases and error states.
- Every acceptance criterion must be testable by at least one automated test.
- Unclear requirements go in an "Open Questions" section. Ask the owner; never assume.
  If an assumption is unavoidable, label it "Assumption:" so it can be reviewed.
- A spec is "ready" only when its Open Questions section is empty.
- Keep scope small: start simple, add complexity in later specs. Respect each spec's non-goals.
- Park out-of-scope ideas and decisions in `docs/roadmap.md` instead of expanding the current spec.

## Working With the Owner

- The owner wants to learn: when a new tool, pattern or trade-off appears, explain it in plain language, with the reason for the choice.

## Testing and Definition of Done

- Test-first: turn the acceptance criteria into failing tests, then write the code that makes them pass.
- Name tests after the spec and criterion they cover (for example `001 AC12`).
- Tests, fixtures and examples use made-up data only.
- A spec is done when every acceptance criterion has a passing test, lint and type checks pass, new screens were checked at
  phone width in light and dark, the spec and the user guide are up to date, and the merge request is open.

## Git

- Never commit directly to `main`. Branch per spec: `spec/<NNN-feature-name>`; other work: `chore/...` or `docs/...`.
- Commit messages start with a type, such as `feat:`, `fix:`, `test:`, `docs:` or `chore:`.
- Open a merge request for each branch. The owner reviews and merges it; Claude never merges.
- Before opening a merge request:
  1. Look for code, in the new changes on `main` and in what was already there, that the branch can reuse. Reuse it, or move
     shared logic to one place, so that there is as little duplicated code as possible.
  2. Say in the merge request description what was reused, or that nothing was found.

## Offline and Sync

- One device at a time: the owner syncs the phone before entering data on the PC. Concurrent editing is not supported.
- A sync clash is shown to the owner to fix. Never silently drop or overwrite data.
- Never delete phone data that the PC has not confirmed it saved.
- A save and its tied records sync completely or not at all, and repeating a sync never creates duplicates.
- The server validates synced data again.

## Domain Rules

- **Money is never a float.** Store amounts as integers in minor units (e.g., cents/centavos).
  Exchange rates and investment quantities/prices need decimal precision; never use floats for them.
- Timestamps are stored in UTC and converted only at the UI layer.
- Income and expense transactions are one kind of record (a transaction with a direction, a source product and a target product).
  They differ only in labels and in which product side is filled; do not model them as two separate things.
- Calendar dates the owner picks (such as a transaction's date) are stored as a day, without time or time zone.

## UI Rules

- Mobile first: design for a 360px wide Android screen (Chrome), then adapt to larger screens, including the PC browser.
- Touch first: nothing depends on hover, touch targets are at least 48px, and numeric fields open a numeric keyboard.
- Light and dark themes, following the device setting.
- Format and read numbers in one shared place. Numbers written in specs (such as `1250.50`) describe values, not their display.

## Security & Privacy

- This app holds sensitive financial data. Never log amounts, balances, product names, account identifiers, passphrases or tokens.
- No secrets in code or commits; use environment variables.
- Validate all input at the API boundary.

## Do Not

- Do not edit existing specs without being asked; propose changes and explain why.
- Do not add dependencies without asking first.
- Do not run destructive database commands.
- Do not commit directly to `main`.

## Maintaining This File

- Keep it short and specific; vague rules get ignored. Update it when a decision changes.
