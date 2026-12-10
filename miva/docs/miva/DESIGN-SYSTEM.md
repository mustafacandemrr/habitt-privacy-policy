# Miva design system — provisional
Visual direction: calm, premium, compact, rounded, approachable personal finance. Use the approved reference rather than a generic dashboard. No final palette or font has been approved; derive them from selected images. Prefer semantic tokens, one icon family, restrained surfaces, tabular numerals, clear primary action, consistent alignment and safe areas. Suggested components: AppHeader, BalanceSummary, TransactionRow, GoalCard, ProgressBar, QuickSave, BottomTabs, AmountInput, EmptyState, ErrorState. Use icons rather than photos for savings goals. Keep Home free of Spending Overview. Support text scaling, contrast, keyboard and screen readers. Use localized currency/date formatting; never sum different currencies without conversion rules.

---
## Finalized for implementation (project addendum, derived from references/latest)
Tokens: `src/theme/tokens.ts` (single source) mirrored in `tokens.json` with M (measured) / E (estimated) marks.

Shared components (implemented ✓ / planned ○):
- ✓ Text (display, heading, title, body, bodyStrong, caption, captionStrong; tabular numerals for money)
- ✓ Card (one surface: 24 radius, 1 px light border, one subtle shadow; never nested)
- ✓ AppHeader (script logo + heart, round bell button)
- ✓ BalanceSummary (label, display amount, "of X", ProgressBar + %, mascot)
- ✓ QuickActions (round tinted icon + label; first action filled pink = primary)
- ✓ SectionHeader (title + "See All")
- ✓ TransactionRow (tinted category circle, title, date, signed amount; divider inside card)
- ✓ DailyLimitCard, ProgressBar, IconCircle, BottomTabs (floating pill, active pink pill)
- ✓ EmptyState, ErrorState, LoadingState
- ✓ ScreenHeader (back chevron, centered title, optional right icon) · ScreenIntro (tab title + subtitle, optional icon/mascot)
- ✓ SegmentedControl · MonthStepper (‹ December 2026 ›) · PeriodPicker (This Month ▾ → sheet)
- ✓ StatTile (tinted, or `surface` with icon circle) · MetricTile (value over label) · CategoryGrid
- ✓ AmountInput · Button (primary / secondary / soft / danger) · Sheet + OptionList · CalendarSheet
- ✓ PickerRow / ToggleRow / TextField · InfoRow (read-only label/value) · MenuRow (icon, label, badge, chevron)
- ✓ CategoryProgress (caption + % or amount + %, optional chevron) · GoalRow · DonutChart + CategoryDonut (real data only)
- ✓ AmountHero (centered amount, "of X", progress) · BarChart (columns, optional limit line; real data only) · FitText (one-line amount that shrinks to fit)
- ✓ NotificationToggle / NotificationItem (settings-suite Notifications) · SegmentedControl `compact` for 4 segments
- ✓ AmountChips (+$10 +$25 …) · GoalIconPicker · GoalForm · ContributionRow · StatusScreen (header + loading/error for forms)
- ✓ MenuRow `value` (plain value) and read-only mode · TextField `decimal` / `prefix` · CalendarSheet `range="future"`
- ○ line chart (Stats detail screens)

Icons: lucide (outline, 2 px stroke) everywhere. Category tints: pink (food/home), orange (shopping/health), violet (transport/other), green (income/salary).
Mascot: white cat, one pose per context (heart, jar, sleeping, laptop, coffee, vault, coins). Provisional cut-outs from references until real asset files are supplied.
