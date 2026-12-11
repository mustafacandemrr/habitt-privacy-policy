# Store localization (App Store + Google Play)

The app itself is localized in `src/i18n` (en, tr, es, pt-BR, fr, de). The stores are localized separately:
each store keeps its own listing text and screenshots per language. Nothing here is uploaded automatically.

## What is localized where
| Part | Where | Status |
|---|---|---|
| In-app text, money, dates | `src/i18n/*`, `Intl` formatting | Done for 6 languages |
| Languages the OS sees (iOS `CFBundleLocalizations`, Android 13+ per-app language) | `app.json` → `expo-localization` `supportedLocales` | Done |
| App name under the icon | Same "Miva" in every language, so no per-language name | Done |
| Store listing: name, subtitle / short description, description, keywords, What's New | App Store Connect / Play Console, per language | Draft below, not uploaded |
| Store screenshots | One set per language (generated from the web build: `visual-output/*-<lang>-*.png`, then real device captures) | Not made yet |
| Privacy policy / support URL | One page per language, or one multilingual page | Not done |

## Store language codes
| Code | App Store Connect | Google Play Console |
|---|---|---|
| en-US | English (U.S.) | English (United States) – en-US |
| tr-TR | Turkish | Turkish – tr-TR |
| es-ES | Spanish (Spain) | Spanish (Spain) – es-ES |
| pt-BR | Portuguese (Brazil) | Portuguese (Brazil) – pt-BR |
| fr-FR | French | French (France) – fr-FR |
| de-DE | German | German – de-DE |

Optional extra markets later: Spanish (Mexico / Latin America, es-MX / es-419) and Portuguese (Portugal, pt-PT)
can reuse the es-ES and pt-BR text with small wording changes.

## Limits
- App Store: name 30, subtitle 30, keywords 100 (comma-separated, no spaces needed), promotional text 170, description 4000.
- Google Play: title 30, short description 80, full description 4000.

## Draft listing text (character count in brackets)
Name/title and subtitle are used on both stores (Play has no subtitle; use it as the start of the full description).
The short description is the Play Store field.

| Locale | Name / title (≤30) | App Store subtitle (≤30) | Play short description (≤80) |
|---|---|---|---|
| en-US | Miva: Budget & Savings (22) | Track spending, reach goals (27) | Track expenses, set budgets and save for goals. Your data stays on your phone. (78) |
| tr-TR | Miva: Bütçe ve Birikim (22) | Harca, takip et, biriktir (25) | Harcamalarını takip et, bütçe koy, hedeflerine biriktir. Verilerin telefonunda. (79) |
| es-ES | Miva: Presupuesto y ahorro (26) | Controla gastos y ahorra (24) | Controla tus gastos, crea presupuestos y ahorra. Tus datos, solo en tu móvil. (77) |
| pt-BR | Miva: Orçamento e economia (26) | Controle gastos e economize (27) | Controle seus gastos, crie orçamentos e economize. Seus dados ficam no celular. (79) |
| fr-FR | Miva : budget et épargne (24) | Suivez vos dépenses (19) | Suivez vos dépenses, fixez un budget, épargnez. Vos données restent chez vous. (78) |
| de-DE | Miva: Budget & Sparen (21) | Budget planen, Ziele erreichen (30) | Ausgaben erfassen, Budgets setzen, sparen. Deine Daten bleiben auf dem Handy. (77) |

ES / PT / FR / DE text is a draft by Claude: have a native speaker review it, and the in-app strings, before release.

## Steps
1. App Store Connect → the app → App Information → Localizable Information: add each language, fill name and subtitle.
   Version page → add the same languages, fill description, keywords, What's New and upload screenshots per language.
2. Play Console → Grow → Store presence → Main store listing → Manage translations → Add your own translations:
   add each language, fill title, short and full description, upload screenshots per language.
3. Both stores show the language of the listing that matches the user's store language, else the default (en-US).
