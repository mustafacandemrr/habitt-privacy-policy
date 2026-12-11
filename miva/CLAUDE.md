# Miva project instructions

Miva is a personal finance and savings app (Expo + React Native + TypeScript, Expo Router) with the tabs
Home, Statistics, Savings and Profile. Before editing UI read: `.claude/skills/miva-ui/SKILL.md`,
`docs/miva/DESIGN-SYSTEM.md`, `docs/miva/ANTI-SLOP.md`, `docs/miva/SCREENS.md`, `docs/miva/SCREEN-MAP.md`,
`docs/miva/UI-CHECKLIST.md`, `docs/miva/tokens.json` and `references/README.md`.

## Working rules (owner, 2026-12-09)
1. **References first.** `references/latest/` (13 images from Drive "MIVA – Development/references/latest") is the
   priority source. Keep its pastel colours, oval/pill corners, compact spacing, outline icons in tinted circles,
   typography, components and screen layouts. Do not invent a new design language.
   Use `references/earlier/` only where latest has no equivalent. Re-scan Drive with pagination (all pages).
2. **Reference beats Anti-Slop where they conflict.** Elements that appear consistently in the references
   (e.g. the 👋 in the greeting, emoji after goal names, the cat mascot) are intentional and stay.
   Anti-Slop still applies to anything the references do not show.
3. **Build order (screen groups):** Home and its details → Add expense → Add income → Transaction history →
   Transaction detail and edit → Statistics and all detail screens → Savings and all detail screens →
   Profile and settings → Onboarding.
4. **No per-screen approval.** After each screen group: run visual + functional tests, commit the group, and
   show reference-vs-app comparison screenshots. Ask the owner only for important design decisions or when
   references conflict (record the question and the answer in `docs/miva/DECISIONS.md`).
5. **One design system.** Every screen uses `src/theme/tokens.ts` and the shared components in
   `src/components/`. No per-screen colours or sizes; extend tokens/components instead.
6. **Mascots** are provisional cut-outs managed only through `assets/mascots/` and `src/theme/mascots.ts`;
   they will be replaced by final transparent PNGs with the same keys.
7. **Never add Spending Overview to Home.** Preserve onboarding once it exists, and its order.
8. **Testing honesty.** Web: `npm run export:web && npm run visual` (Playwright, 360/390/430 px).
   Native: `npm run check:native` bundles iOS and Android with Metro and runs expo-doctor. If an emulator,
   simulator or device test was not run, say so; never report an unrun test as passed.
9. **Data and secrets.** Never expose real financial data or secrets. Demo data is local only.
10. **Language.** All UI strings go through `src/i18n`: English and Turkish (matching the EN and TR references), plus Spanish, Portuguese (Brazil), French and German (added 2026-12-11; `npm run check:i18n` keeps keys and placeholders in sync).
    Money and dates use locale formatting; never sum different currencies without conversion rules.

## Where things live
- Rules from Drive: `docs/miva/`. Decisions log: `docs/miva/DECISIONS.md`.
- Tokens (single source): `src/theme/tokens.ts`, mirrored in `docs/miva/tokens.json`.
- Mascots: `assets/mascots/` + `src/theme/mascots.ts`.
- Data store: `src/data/` (transactions persisted locally with AsyncStorage).
- Visual test: `scripts/visual-test.cjs`; comparison sheets: `scripts/compare.py` → `visual-output/`.
