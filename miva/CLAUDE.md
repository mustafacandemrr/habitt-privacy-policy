# Miva project instructions
Read SKILL.md, DESIGN-SYSTEM.md, ANTI-SLOP.md, SCREENS.md, UI-CHECKLIST.md and tokens.json before editing UI. Inspect the existing repository and preserve its framework, data and functionality. Miva is a personal finance and savings app with Home, Statistics, Savings, Profile. Preserve onboarding. Never add Spending Overview to Home. Reference images are candidates until the owner approves a canonical image for each screen. Do not mix conflicting references. Start with Home only; render, compare, fix and request approval before moving on. Never claim a visual test passed without actually running it. Do not expose financial data or secrets. Install the skill locally at .claude/skills/miva-ui/SKILL.md and keep this file at repository root; Drive alone does not activate either.

## Where things live (this repo)
- Rule documents copied from Drive "MIVA – Development": `docs/miva/` (DESIGN-SYSTEM.md, ANTI-SLOP.md, SCREENS.md, UI-CHECKLIST.md, tokens.json).
- Skill: `.claude/skills/miva-ui/SKILL.md`.
- Single token source used by code: `src/theme/tokens.ts` (mirrors `docs/miva/tokens.json`).
- Canonical references: `references/` (only approved images; see `references/README.md`).
- Visual test: `npm run visual` (Playwright against the Expo web export, 360/390/430 px).
