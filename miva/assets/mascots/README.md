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

Recommended export for final art: transparent PNG, at least 3x the display size (e.g. 360 x 360 px for a 120 pt mascot).

Cut-outs are made reproducibly with `python3 scripts/cutout.py`.
