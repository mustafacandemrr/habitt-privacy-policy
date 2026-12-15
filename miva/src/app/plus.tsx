import { Check, Crown } from '../components/icons';
import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DetailScreen } from '../components/DetailScreen';
import { Text } from '../components/Text';
import { PLUS_PRICES, plusTestAllowed, storeName, usePlus, yearlySaving, type PlusPlan } from '../data/plus';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { PRIVACY_URL, TERMS_URL } from '../lib/links';
import { mascots } from '../theme/mascots';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';

/**
 * Miva Plus paywall. Prices: owner decision 2026-12-11. Store billing is not connected yet, so the buy button
 * explains that purchases open with the store release; test builds can switch Plus on to try the locked features.
 */
export default function PlusScreen() {
  const { s } = useI18n();
  return <DetailScreen title={s.plus.title}>{() => <Body />}</DetailScreen>;
}

function Body() {
  const { s, locale } = useI18n();
  const plus = usePlus();
  const p = s.plus;
  const [plan, setPlan] = useState<PlusPlan>('yearly');
  const [notice, setNotice] = useState('');
  const m = (v: number) => formatMoney(v, PLUS_PRICES.currency, locale);
  const planName = (x: PlusPlan) => (x === 'yearly' ? p.yearly : p.monthly);

  if (plus.active) {
    return (
      <>
        <Image source={mascots.celebrate} accessible={false} resizeMode="contain" style={{ width: 160, height: 130, alignSelf: 'center' }} />
        <Card style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.sm }}>
          <Crown size={36} strokeWidth={sizes.iconStroke} color={colors.tone.yellow.fg} />
          <Text variant="title" accessibilityRole="header">{p.active}</Text>
          {plus.plan ? <Text variant="body" style={{ color: colors.text }}>{fill(p.activePlan, { plan: planName(plus.plan) })}</Text> : null}
          <Text variant="caption" style={{ textAlign: 'center' }}>{fill(p.manage, { store: storeName })}</Text>
        </Card>
        <Features items={p.features} />
        {plusTestAllowed ? <Button variant="secondary" label={p.testOff} onPress={() => plus.setTestPlus(null)} /> : null}
      </>
    );
  }

  const options: { key: PlusPlan; price: string; sub: string; badge?: string }[] = [
    { key: 'yearly', price: fill(p.perYear, { amount: m(PLUS_PRICES.yearlyMinor) }), sub: `${fill(p.perMonth, { amount: m(Math.round(PLUS_PRICES.yearlyMinor / 12)) })} · ${p.trial}`, badge: fill(p.save, { pct: formatPercent(yearlySaving, locale) }) },
    { key: 'monthly', price: fill(p.perMonth, { amount: m(PLUS_PRICES.monthlyMinor) }), sub: '' },
  ];

  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <Image source={mascots.celebrate} accessible={false} resizeMode="contain" style={{ width: 150, height: 120 }} />
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center' }}>{p.title}</Text>
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{p.tagline}</Text>
      </View>
      <Features items={p.features} />
      <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = plan === o.key;
          return (
            <Pressable
              key={o.key}
              onPress={() => { setPlan(o.key); setNotice(''); }}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={[planName(o.key), o.price, o.sub, o.badge].filter(Boolean).join(', ')}
              style={{ padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 2, borderColor: on ? colors.accent : colors.surfaceBorder, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.accent : colors.muted, alignItems: 'center', justifyContent: 'center' }}>
                {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} /> : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
                  <Text variant="bodyStrong">{planName(o.key)}</Text>
                  {o.badge ? (
                    <View style={{ backgroundColor: colors.tone.green.bg, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 1 }}>
                      <Text variant="captionStrong" style={{ color: colors.positive }}>{o.key === 'yearly' ? `${p.bestValue} · ${o.badge}` : o.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text variant="bodyStrong" numeric style={{ fontFamily: fonts.bold, color: colors.textStrong }}>{o.price}</Text>
                {o.sub ? <Text variant="caption">{o.sub}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button icon={Crown} label={plan === 'yearly' ? p.startTrial : p.subscribe} onPress={() => setNotice(fill(p.notYet, { store: storeName }))} />
      {notice ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.text }}>{notice}</Text> : null}
      {plusTestAllowed ? <Button variant="secondary" label={p.testOn} onPress={() => plus.setTestPlus(plan)} /> : null}
      <Pressable onPress={() => setNotice(fill(p.notYet, { store: storeName }))} accessibilityRole="button" accessibilityLabel={p.restore} style={{ alignSelf: 'center', minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: spacing.md }}>
        <Text variant="bodyStrong" style={{ color: colors.accentText }}>{p.restore}</Text>
      </Pressable>
      <Text variant="caption" style={{ textAlign: 'center' }}>{fill(p.terms, { store: storeName })}</Text>
      <Legal />
    </>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
      {items.map((f) => (
        <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Check size={18} strokeWidth={2.5} color={colors.accent} />
          <Text variant="body" style={{ flex: 1, color: colors.text }}>{f}</Text>
        </View>
      ))}
    </Card>
  );
}

/** Terms of Use and Privacy Policy links (required next to subscription offers). */
function Legal() {
  const { s } = useI18n();
  const link = (label: string, url: string) => (
    <Pressable key={url} onPress={() => Linking.openURL(url).catch(() => {})} accessibilityRole="link" accessibilityLabel={label} style={{ minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: spacing.sm }}>
      <Text variant="captionStrong" style={{ color: colors.accentText, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );
  return <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}>{[link(s.more.terms, TERMS_URL), link(s.more.privacy, PRIVACY_URL)]}</View>;
}
