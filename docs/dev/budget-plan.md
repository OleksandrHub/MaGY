# Budget plan: how actuals are derived

A month's plan is a set of `BudgetPlanItem` lines in UAH. Actuals are never
stored; `buildPlanReport` derives them from transactions, so editing or deleting
a transaction corrects the plan by itself.

## One line per category

The id is `${month}:${category}`. A transaction carries a category and no plan
line, so two lines in one category could not split its amount between them.

## Sign of the deviation

Positive always means better than planned: `planned − actual` for expenses,
`actual − planned` for income. Plan 4000 and paid 3800 gives +200; plan 5000 and
invested 5100 gives −100.

During the current month an unspent budget is not a gain yet, nor is awaited
income a loss. Lines show «left» or «expected» instead, and the summary uses
`forecastDelta`, which counts only overruns and extra income.

## What counts as an actual

- **Investments.** Money usually reaches savings as a transfer to a cold wallet,
  which is not an expense. The investments line therefore adds net transfers into
  cold wallets (cold → hot subtracts; cold → cold nets to about zero), floored at
  zero, on top of expenses in that category.
- **Other transfers** are ignored: the money stayed in the user's wallets.
- **Balance corrections** are real money the user did not itemise, so they appear
  as unplanned rows. Otherwise the plan's actuals would disagree with balances.
- **Tax ledger.** Marking a period paid does not move money and creates no
  transaction, so it does not affect the taxes line. Counting both would
  double-count a payment that was also logged as an expense.

## Month boundaries use local time

`at` is written by `toISOString()` for same-day entries. At 00:30 on 1 November
in Kyiv that is `2026-10-31T22:30Z`, so `at.slice(0, 7)` would book the purchase
in October. `collectFacts` converts through `new Date(at)` instead.

## Custom categories

`categoryLabel` and `categoryEmoji` are the only way to render a category: a
custom id (`custom:<uuid>`) is not a translation key, and `t()` would print it
raw. Deleting archives the category instead of removing it, so past transactions
keep their label and it stays filterable, while pickers and plan carry-over skip
it. Creating one with an archived name revives it. A partial restore can bring
transactions without their category; those read «Deleted category».

## Rates

Amounts convert at the current manual rates, like the rest of the module, so
a past month's foreign-currency actuals move when the rates are edited.

## Old snapshots

Snapshots pushed before this table existed have no `budgetPlans` key, so
`SyncCounts.budgetPlans` is optional. A full restore from one leaves the plan
empty, and the restore dialog shows 0 for it.

Code: `buildPlanReport` in `src/modules/budget/utils.ts`,
`src/modules/budget/store/useBudgetPlanStore.ts`.

## Savings wallets are separate from hot and cold

Hot means the money can be spent at any moment, cold means it cannot. A
financial cushion is hot, yet putting money into it is saving. Tying the
investments line to cold wallets only left such a transfer at zero.

`Wallet.isSavings` marks a hot wallet whose incoming transfers count toward the
investments line; cold wallets always count. The switch is only shown while the
wallet is hot, and is cleared when the wallet becomes cold.

Only transfers count. Income entered straight into the wallet (for example as
salary) is income, and transfers cannot be edited, only deleted.

Code: `collectFacts` in `src/modules/budget/utils.ts`, `WalletModal`.

## Money entered straight into savings

Income recorded with the Investment category is a deposit into savings that
never passed through a transfer (a salary paid directly into the cushion). It
still counts as money received, so it stays on the income side as an unplanned
row, and it also counts toward the investments line, so the two sides cancel in
«Free by plan».

Re-categorising an entry moves its amount out of the old income line: planned
salary reads that much lower.

Code: `collectFacts` in `src/modules/budget/utils.ts`.
