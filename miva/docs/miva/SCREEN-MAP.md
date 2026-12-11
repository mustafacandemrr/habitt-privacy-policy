# Screen map from the latest references (proposal, not authorization)

Every latest image shares one language: pastel pink background, white-pink rounded cards, white cat mascot,
script "Miva" logo with heart, outline icons in tinted circles, pink pill primary buttons, floating pill tab bar.

| # | Screen | Best latest reference | Notes / conflicts to decide |
|---|---|---|---|
| 0 | Welcome / onboarding | ui-collage (1st) + Drive mascots | Built 2026-12-11 (`src/app/onboarding.tsx`). Order to preserve: Welcome → 3 slides → name → monthly budget → all set. No account buttons (no accounts). |
| 1 | Home | pastel-finance-dashboard (left) | **Built.** 4 Home variants in latest agree on: cat balance card, 4 round quick actions, Recent Transactions. They differ in the last block (Daily Limit / Goal / This Month). No Spending Overview. |
| 2 | Balance Detail | pastel-finance-dashboard (right) | Has Category Breakdown — fine off Home. |
| 3 | Add Transaction (Expense/Income/Transfer) | cat-finance-screenshots (2nd) | ui-collage has separate Add Income / Add Expense with quick-amount chips: pick one. |
| 4 | Transaction History | cat-finance-screenshots (4th) | app-flow "Expense History" and ui-collage "Expenses" are close variants. |
| 5 | Transaction Detail | ui-collage / app-flow | Edit + Delete. |
| 6 | Stats: Overview / Categories / Category / Income vs Expenses / Comparisons / Budget Analysis / Monthly Report / Savings Rate / Date Range / Trends | latest/stats-dashboard.png; ui-collage (row 1 #7, row 2 #1–2) | Donut, line and bar charts must use real data (Anti-Slop: no fake charts). |
| 7 | Category detail, Budget Analysis, Monthly Report | app-flow | Proposed extras; confirm scope. |
| 8 | Savings | app-flow / ui-collage | Earlier savings-goals.png adds Quick Save (built 2026-12-11, card under My Savings Goals); latest adds Vaults/Withdraw/History actions. |
| 9 | Goal Detail, Withdraw, Goal Progress, Savings Statistics, Vaults (list, create/edit, detail, add/withdraw), Challenges (list, detail, incl. 52-Week) | savings-screen-collage, savings-ui-collage, savings-kawaii-mockup; app-flow / ui-collage | Goal Detail uses a photo header (Mt. Fuji); DESIGN-SYSTEM says icons, not photos, for goals → needs decision. |
| 10 | Profile, Preferences, Plan & Subscription | app-flow / ui-collage | Subscription = paid feature; needs product decision. |
