# Spec 020: home screen charts

Two pie charts show where a month's money came from and where it went. Choosing a type opens a second chart by category.

<img src="../../images/home-charts.png" width="280" alt="The expense chart by type, with the regular transactions opened below it as a second chart by category. Each row shows its color, icon, name, amount and share.">

*The screen as it is today, with made-up data. The icons and the category colors came with later specs.*

If you only have two minutes, look at:

- **Decisions, with their alternatives.** [Decisions for the Owner](plan.md#decisions-for-the-owner): four choices I had to
  make before any code was written, each with a recommendation and what else was possible.
- **A slice too thin to touch.** In the picture, 4x1000 is 0.6% of the pie. Requirement R5 makes every row of the list do
  the same as its slice, so nothing depends on color, hover or a precise finger.
- **No chart library.** The plan explains why the pie is drawn by hand, and the one case that breaks a simple version: a
  single slice of 100%.
- **What really happened.** [What Changed While Building](plan.md#what-changed-while-building-2026-11-29): a server request
  was built and later removed, because offline sync made it unnecessary. It also says which tests were not seen failing first.

## Files

[spec.md](spec.md) says what and why · [plan.md](plan.md) says how · [tasks.md](tasks.md) is the checklist

## Words used

| Word | Meaning |
|---|---|
| COP, USD | Colombian pesos and US dollars |
| TRM | The official exchange rate of a day, in pesos per dollar |
| 4x1000 | A Colombian tax on money leaving some accounts |
| BD | Digital wallet (*billetera digital*) |
| "the owner" | Me, the app's only user |

Copied from the private repository. Only the status and branch lines were updated. Files and specs mentioned here that you
cannot find are in that repository.
