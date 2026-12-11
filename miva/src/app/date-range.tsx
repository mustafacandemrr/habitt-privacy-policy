import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { CalendarSheet } from '../components/CalendarSheet';
import { Card } from '../components/Card';
import { PickerRow } from '../components/FormRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { OptionList } from '../components/Sheet';
import { Text } from '../components/Text';
import { customPeriod, isCustom, isPeriod, periodRange, PRESETS, type Period, type Preset } from '../data/summary';
import { useI18n } from '../i18n';
import { resolvePeriod } from '../lib/period';
import { colors, spacing } from '../theme/tokens';

type Choice = Preset | 'custom';

/** Select Date Range — reference: latest/stats-dashboard.png (bottom row, fourth phone). */
export default function DateRange() {
  const { s, locale, weekStart } = useI18n();
  const params = useLocalSearchParams<{ value?: string }>();
  const initial: Period = isPeriod(params.value) ? params.value : 'thisMonth';
  const [choice, setChoice] = useState<Choice>(isCustom(initial) ? 'custom' : initial);
  const start = periodRange(initial, new Date(), weekStart);
  const [from, setFrom] = useState(start.from);
  const [to, setTo] = useState(() => new Date(start.to.getFullYear(), start.to.getMonth(), start.to.getDate() - 1));
  const [editing, setEditing] = useState<'from' | 'to' | null>(null);
  const invalid = choice === 'custom' && from > to;
  const day = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  const apply = () => {
    if (invalid) return;
    resolvePeriod(choice === 'custom' ? customPeriod(from, to) : choice);
    if (router.canGoBack()) router.back();
    else router.replace('/stats');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.statsx.dateRange} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md }}>
        <OptionList<Choice>
          options={[...PRESETS.map((p) => ({ value: p as Choice, label: s.periods[p] })), { value: 'custom', label: s.statsx.customRange }]}
          value={choice}
          onSelect={setChoice}
        />
        {choice === 'custom' ? (
          <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
            <Text variant="title" accessibilityRole="header" style={{ color: colors.accentText }}>{s.statsx.customRange}</Text>
            <PickerRow icon={CalendarDays} showLabel label={s.statsx.startDate} value={day(from)} onPress={() => setEditing('from')} />
            <PickerRow icon={CalendarDays} showLabel label={s.statsx.endDate} value={day(to)} onPress={() => setEditing('to')} />
            {invalid ? <Text variant="captionStrong" accessibilityRole="alert" style={{ color: colors.error }}>{s.statsx.rangeInvalid}</Text> : null}
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
        <Button label={s.statsx.apply} onPress={apply} disabled={invalid} />
      </View>
      {editing ? (
        <CalendarSheet
          visible
          title={editing === 'from' ? s.statsx.startDate : s.statsx.endDate}
          value={editing === 'from' ? from : to}
          onClose={() => setEditing(null)}
          onSelect={(d) => {
            if (editing === 'from') setFrom(d);
            else setTo(d);
            setEditing(null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
