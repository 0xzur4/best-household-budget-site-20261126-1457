# Copper Pot — Household Budget

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/0xzur4/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/0xzur4/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Copper Pot is a household budget site for the Moreau family: two incomes, two
kids, one shared pot. It runs in a web browser from static files, works fully
offline, and keeps every figure on the device it runs on. No account, no
server, no tracking.

## What it does

- **Dashboard** — income, spending, money left over, and savings rate for
  November 2026, plus where the money went, recent transactions, budgets to
  watch, and the emergency-fund goal.
- **Transactions** — the full month, with add, edit, and delete. Filter by
  category, type, or a search of the notes. Totals update at once.
- **Budgets** — a monthly limit per category with a progress bar, a status
  (on track, almost there, over budget), and an editable limit.
- **Bills & goals** — recurring bills with due days and a mark-paid button,
  and savings goals you can add money to.
- **Reports** — income against spending for June to November 2026, spending
  by category, and plain-language insights computed from the live data.
- **Manage data** — download the month as CSV or JSON, import a JSON export,
  reset to the sample month, or clear everything.

## Screenshots

Four real renders of the site's own code, under `screenshots/`:

1. `1-dashboard.jpg` — dashboard at desktop size (1280x800)
2. `2-budgets.jpg` — budgets at desktop size (1280x800)
3. `3-reports.jpg` — reports at desktop size (1280x800)
4. `4-dashboard-phone.jpg` — dashboard at phone size (390x844)

## Data

Sample data for November 2026 is loaded on first visit so every page works at
once. Change it, delete it, or reset it from Manage data. Everything is stored
in the browser's local storage; nothing leaves the device.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080>. The site is plain HTML, CSS, and
JavaScript under `app/` — no build step, no libraries, no network requests.

## Hand in

`main.ts` copies `app/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built as an entry for the [make.fun bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457)
"Make the best household budget site". MIT licensed.
