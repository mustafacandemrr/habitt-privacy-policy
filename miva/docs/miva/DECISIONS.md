# Decisions log

| Date | Topic | Decision | By |
|---|---|---|---|
| 2026-12-09 | Platform | Build from scratch with Expo (React Native + TypeScript) in `miva/` | Owner |
| 2026-12-09 | Home reference | latest/pastel-finance-dashboard.png, left phone | Owner (approach accepted) |
| 2026-12-09 | Greeting emoji | Keep 👋; references outrank Anti-Slop | Owner |
| 2026-12-09 | Mascots | Provisional cut-outs, central `assets/mascots`, replace later | Owner |
| 2026-12-09 | Workflow | Build groups in fixed order, test + commit per group, ask only on conflicts | Owner |
| 2026-12-09 | Language | EN and TR references show the same design; UI ships both, follows device language | Owner (approved 2026-12-09) |
| 2026-12-09 | Add / history refs | Canonical: latest/tr-finance-screens.png (Gelir Ekle, Gider Ekle, Harcama Geçmişi, İşlem Detayı); EN wording from latest/cat-finance-screenshots.png | Owner (approved 2026-12-09) |
| 2026-12-09 | Transfer | "Transfer" tab in cat-finance-screenshots left out: no accounts model yet | Owner (approved 2026-12-09) |
| 2026-12-09 | Order change | Owner asked to add Stats, Savings and Profile main screens before Home details; their detail screens keep the original order | Owner |
| 2026-12-09 | Stats "Saved" | Saved = income − expenses in the period (no separate savings transfers yet); Savings Rate = Saved ÷ Income | Claude |
| 2026-12-09 | Goal images | Goals use outline icons in tinted circles (savings-screen-collage), not photos (savings-ui-collage); DESIGN-SYSTEM says icons over photos | Claude |
| 2026-12-10 | Balance Detail | Opened by tapping the Home balance card. Third tile = Saved/Birikim (income − expenses, same as Stats); EN ref says "Savings", TR ref "Kalan" with different numbers. Category rows open filtered history | Claude |
| 2026-12-10 | Budgets | Home "Budgets" opens Monthly Budget (tr-finance-collage "Aylık Bütçe"). Category limits are one set for every month; tap to edit, remove; total budget editable | Claude |
| 2026-12-10 | Daily Limit screen | No reference; built from the Home card with shared components. Limit = monthly budget ÷ days in month (unchanged); also shows the per-day amount that keeps the rest of the month within budget | Claude |
| 2026-12-10 | Notifications | Bell opens in-app updates computed from local data (budget ≥ 80 %, daily limit passed, goal ≥ 50 % / reached, nothing logged today) plus the settings-suite toggles. No push notifications yet. "Insights & Tips", "Product Updates" and "Recurring Payments" left out: no content or feature behind them | Claude |
| 2026-12-10 | Goals list | Home "Goals" and Savings "See All" open My Goals with Active / Completed (savings-screen-collage "Completed Goals") | Claude |
| 2026-12-10 | Savings money | Add / Withdraw Savings are goal records (contributions), separate from income, expenses and the budget; a withdrawal can never take a goal below zero. Editing a goal never changes its saved amount (history stays correct) | Claude |
| 2026-12-10 | Goal screens | Goal Detail, New/Edit Goal, Add/Withdraw follow savings-screen-collage (icon header); quick amounts and coins cat from savings-ui-collage. Vaults, Challenges, Goal Progress chart and Savings Statistics left for later | Claude |
| 2026-12-10 | Edit Profile | Name and bio only. No username (no account) and no theme colour picker (Pink is the only theme) | Claude |
| 2026-12-10 | Plan & Subscription | Shows the Free plan and "Miva Plus is not available yet"; no prices or purchase buttons until the owner decides on a paid plan | Claude (open: owner decision) |
| 2026-12-10 | Settings scope | Only working features: language switch (remembered), CSV export, delete all data, FAQ + version. Theme, currency, date format shown read-only; cloud backup, app lock, biometrics, password, contact/feedback not shown as features (stated as not available) | Claude |
| 2026-12-11 | More languages | Owner asked for Spanish, Portuguese, French and German. Added as es-ES, pt-BR (Brazil), fr-FR, de-DE; all languages share one key set checked by `npm run check:i18n`. References exist only in EN/TR, so ES/PT/FR/DE copy is Claude's translation and needs a native-speaker review before store release | Owner (request) / Claude (variants) |
| 2026-12-11 | Demo currency per language | First-launch demo data uses USD (en), TRY (tr), EUR (es, fr, de), BRL (pt). Stored data keeps its currency when the language changes; amounts are never converted | Claude |
| 2026-12-11 | Store locales | `expo-localization` declares en, tr, es, pt-BR, fr, de to iOS (CFBundleLocalizations) and Android 13+ (per-app language). App name "Miva" is the same in every language, so no per-language display name | Claude |
| 2026-12-11 | App identifier | Android package and iOS bundle ID: `com.mivafinance.app` (was `app.miva.finance`). Fixed forever after the first store upload | Owner |
| 2026-12-11 | Android text fit | Owner saw Home and Preferences currency text overflow on the phone. Cause: React Native on Android mis-measures text with `fontVariant: tabular-nums` and a custom font, and the amount fit maths ignored the phone's text-size setting. `numeric` is now iOS/web only; fit maths divides by fontScale; one-line amounts also use native adjustsFontSizeToFit | Owner (report) / Claude (fix) |
| 2026-12-11 | App passcode | Owner asked for an app passcode in Security. 4-digit code; only a salted SHA-256 hash in the phone's secure storage (expo-secure-store; web test build: AsyncStorage). Asked on launch and after ≥ 30 s in the background; 5 wrong tries → 30 s wait (survives restart); "Forgot passcode?" can only delete all data, because there is no account to recover with. Change and turn-off need the current code. Face ID / fingerprint not added (not asked; stated as not available yet). The code locks the screen; it does not encrypt the data | Owner (request) / Claude (details) |
