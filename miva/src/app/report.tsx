import { router, useLocalSearchParams } from 'expo-router';
import { FileDown, PiggyBank, Share2, Sprout, TrendingDown, TrendingUp } from '../components/icons';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Platform, Share, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChangeBadge } from '../components/ChangeBadge';
import { DetailScreen } from '../components/DetailScreen';
import { IconCircle } from '../components/IconCircle';
import { MonthStepper } from '../components/MonthStepper';
import { FitText, Text } from '../components/Text';
import { change, compare } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatChange, formatMoney, formatMonth, formatPoints, formatRate } from '../lib/format';
import { exportPdf, reportHtml } from '../lib/pdf';
import { mascots } from '../theme/mascots';
import { colors, fontSize, spacing, type Tone } from '../theme/tokens';

/**
 * Monthly Report — reference: latest/stats-dashboard.png (bottom row, second phone).
 * Download PDF: expo-print on phones (share sheet), the browser's print dialog on web. Share Report sends the same figures as text.
 */
export default function Report() {
  const { s } = useI18n();
  return <DetailScreen title={s.statsx.monthlyReport}>{(data) => <Body data={data} />}</DetailScreen>;
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale, lang } = useI18n();
  const params = useLocalSearchParams<{ month?: string }>();
  const [month, setMonth] = useState(() => {
    const [y, mo] = (params.month ?? '').split('-').map(Number);
    const now = new Date();
    const d = y && mo ? new Date(y, mo - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
    return d > now ? new Date(now.getFullYear(), now.getMonth(), 1) : d;
  });
  const [notice, setNotice] = useState('');
  const currency = data.budget.currency;
  const c = compare(data.transactions, currency, 'month', month);
  const prevName = formatMonth(c.prevFrom, locale);
  const m = (v: number) => formatMoney(v, currency, locale, { signed: v < 0 });
  const rows: { key: string; icon: LucideIcon; tone: Tone; label: string; value: string; delta: number | null; text: string; upIsGood: boolean }[] = [
    { key: 'income', icon: TrendingUp, tone: 'green', label: s.statsx.totalIncome, value: m(c.cur.incomeMinor), ...pct(c.cur.incomeMinor, c.prev.incomeMinor), upIsGood: true },
    { key: 'expense', icon: TrendingDown, tone: 'pink', label: s.statsx.totalExpenses, value: m(c.cur.expenseMinor), ...pct(c.cur.expenseMinor, c.prev.expenseMinor), upIsGood: false },
    { key: 'saved', icon: PiggyBank, tone: 'violet', label: s.statsx.totalSaved, value: m(c.cur.savedMinor), ...pct(c.cur.savedMinor, c.prev.savedMinor), upIsGood: true },
    (() => {
      const cur = c.cur.savingsRate;
      const prev = c.prev.savingsRate;
      const pts = cur != null && prev != null ? (cur - prev) * 100 : null;
      return { key: 'rate', icon: Sprout, tone: 'green' as Tone, label: s.stats.savingsRate, value: cur == null ? '–' : formatRate(cur, locale), delta: pts == null ? null : Math.round(pts * 10) / 10, text: pts == null ? '–' : fill(s.statsx.pp, { n: formatPoints(pts, locale) }), upIsGood: true };
    })(),
  ];
  function pct(cur: number, prev: number) {
    const d = change(cur, prev);
    return { delta: d, text: d == null ? '–' : formatChange(d, locale) };
  }

  const share = async () => {
    const title = fill(s.statsx.reportTitle, { month: formatMonth(month, locale) });
    const lines = [title, '', ...rows.map((r) => `${r.label}: ${r.value}${r.delta == null ? '' : ` (${r.text})`}`), '', c.running ? fill(s.statsx.sameDays, { prev: prevName }) : fill(s.statsx.vsPrev, { prev: prevName })];
    const text = lines.join('\n');
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `miva-report-${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice(s.statsx.reportDownloaded);
      return;
    }
    await Share.share({ title, message: text });
  };

  const pdf = async () => {
    const title = fill(s.statsx.reportTitle, { month: formatMonth(month, locale) });
    const html = reportHtml({
      title,
      heading: fill(s.statsx.summaryOf, { month: month.toLocaleDateString(locale, { month: 'long' }) }),
      rows: rows.map((r) => ({ label: r.label, value: r.value, change: r.text })),
      footnote: c.running ? fill(s.statsx.sameDays, { prev: prevName }) : fill(s.statsx.vsPrev, { prev: prevName }),
      lang,
    });
    const ok = await exportPdf(html, title).catch(() => false);
    if (ok && Platform.OS !== 'web') setNotice(s.more.pdfReady);
  };

  return (
    <>
      <MonthStepper month={month} onChange={(d) => { setMonth(d); setNotice(''); router.setParams({ month: `${d.getFullYear()}-${d.getMonth() + 1}` }); }} />
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <Image source={mascots.chart} accessible={false} resizeMode="contain" style={{ width: 150, height: 120 }} />
        <Text variant="title" accessibilityRole="header" style={{ fontSize: fontSize.screenTitle, lineHeight: 28, textAlign: 'center' }}>
          {fill(s.statsx.summaryOf, { month: month.toLocaleDateString(locale, { month: 'long' }) })}
        </Text>
      </View>
      <View style={{ gap: spacing.sm }}>
        {rows.map((r) => (
          <Card key={r.key} accessible accessibilityLabel={`${r.label} ${r.value}, ${r.text}`} style={{ padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <IconCircle icon={r.icon} tone={r.tone} size={44} iconSize={22} />
            <View style={{ flex: 1 }}>
              <Text variant="caption">{r.label}</Text>
              <FitText variant="title" max={fontSize.title + 2}>{r.value}</FitText>
            </View>
            <ChangeBadge delta={r.delta} text={r.text} upIsGood={r.upIsGood} />
          </Card>
        ))}
      </View>
      <Text variant="caption" style={{ textAlign: 'center' }}>{c.running ? fill(s.statsx.sameDays, { prev: prevName }) : fill(s.statsx.vsPrev, { prev: prevName })}</Text>
      <Button label={s.more.downloadPdf} icon={FileDown} onPress={pdf} />
      <Button label={s.statsx.shareReport} variant="secondary" icon={Share2} onPress={share} />
      {notice ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.positive }}>{notice}</Text> : null}
    </>
  );
}
