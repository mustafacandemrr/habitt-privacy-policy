# Mascots (single source)

All mascot images live here and are referenced only through `src/theme/mascots.ts`.
Current files are **provisional**: cut out of the reference images (`references/latest`).
Replace each file with the final transparent PNG using the same file name; no code change is needed.

| Key | File | Cut from | Used on |
|---|---|---|---|
| heart | cat-heart.png | latest/pastel-finance-dashboard.png | Home balance card |
| sleep | cat-sleep.png | latest/pastel-finance-dashboard.png | Home daily limit |
| chart | cat-chart.png | latest/stats-dashboard.png (Stats) | Stats intro |
| jar | cat-jar.png | latest/savings-ui-collage.png (Savings) | Savings total card |
| avatar | cat-avatar.png | latest/profile-screens.png (Profile) | Profile avatar (round) |
| megaphone | cat-megaphone.png | latest/settings-suite.png (Notifications) | Notifications intro |
| coins | cat-coins.png | latest/savings-ui-collage.png (Add Contribution) | Add / withdraw savings |
| plane | cat-plane.png | latest/savings-ui-collage.png (Goal detail) | Goal detail |
| welcome | cat-welcome.png | Drive mascots/welcome.png | Onboarding welcome |
| shopping | cat-shopping.png | Drive mascots/shopping.png | Onboarding: track expenses |
| saving | cat-saving.png | Drive mascots/saving.png | Onboarding: savings goals |
| laptop | cat-laptop.png | Drive mascots/laptop.png | Onboarding: private by design, setup steps |
| celebrate | cat-celebrate.png | Drive mascots/celebrate.png | Onboarding: all set |

The Drive set ("MIVA – Development/…/mascots", 12 crops from one generated sheet) is a different cat (beige tabby, green
accents) from the pink reference cut-outs above. Its README calls the crops first-pass, not final. They are cleaned with
`python3 -I scripts/clean-drive-mascots.py <downloaded dir> <out dir>` (drops neighbour fragments, trims). Some crops are
cut flat at the bottom or right edge by the original sheet crop; final art should replace them with the same file names.

Recommended export for final art: transparent PNG, at least 3x the display size (e.g. 360 x 360 px for a 120 pt mascot).

Cut-outs are made reproducibly with `python3 scripts/cutout.py`.

After replacing any file, run `python3 scripts/optimize-mascots.py` (max 600 px, 256-colour palette; keeps the app small).
