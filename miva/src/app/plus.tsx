import { Check, Crown } from '../components/icons';
import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DetailScreen } from '../components/DetailScreen';
import { Text } from '../components/Text';
import { manageSubscriptionUrl, PLUS_PRICES, plusFeatures, plusTestAllowed, storeName, usePlus, yearlySaving, type PlusPlan } from '../data/plus';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { PRIVACY_URL, TERMS_URL } from '../lib/links';
import { mascots } from '../theme/mascots';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';

/**
 * Miva Plus paywall. Prices: owner decision 2026-12-11. With store billing (RevenueCat key set) the prices are the
 * store's own (local currency) and the buttons buy / restore; without it the buy button explains that purchases
 * open with the store release, and test builds can switch Plus on to try the locked features.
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
  const [busy, setBusy] = useState(false);
  const m = (v: number) => formatMoney(v, PLUS_PRICES.currency, locale);
  const store = plus.billing ? plus.offers : {};
  const run = async (task: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      setNotice(await task());
    } finally {
      setBusy(false);
    }
  };
  const buy = () =>
    plus.billing ? run(async () => ((await plus.purchase(plan)) === 'error' ? p.buyError : '')) : setNotice(fill(p.notYet, { store: storeName }));
  const restore = () =>
    plus.billing
      ? run(async () => ({ restored: p.restored, none: p.restoreNone, error: p.buyError })[await plus.restore()])
      : setNotice(fill(p.notYet, { store: storeName }));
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
        <Features items={plusFeatures(p.features)} />
        {plus.billing ? <Button variant="secondary" label={p.manageButton} onPress={() => Linking.openURL(manageSubscriptionUrl).catch(() => {})} /> : null}
        {plusTestAllowed ? <Button variant="secondary" label={p.testOff} onPress={() => plus.setTestPlus(null)} /> : null}
      </>
    );
  }

  const y = store.yearly;
  const mo = store.monthly;
  const yearlyPerMonth = y ? formatMoney(Math.round(y.priceMinor / 12), y.currency, locale) : m(Math.round(PLUS_PRICES.yearlyMinor / 12));
  const saving = y && mo && mo.currency === y.currency && mo.priceMinor > 0 ? 1 - y.priceMinor / (mo.priceMinor * 12) : yearlySaving;
  const options: { key: PlusPlan; price: string; sub: string; badge?: string }[] = [
    { key: 'yearly', price: fill(p.perYear, { amount: y?.priceString ?? m(PLUS_PRICES.yearlyMinor) }), sub: `${fill(p.perMonth, { amount: yearlyPerMonth })} · ${p.trial}`, badge: saving > 0.05 ? fill(p.save, { pct: formatPercent(saving, locale) }) : undefined },
    { key: 'monthly', price: fill(p.perMonth, { amount: mo?.priceString ?? m(PLUS_PRICES.monthlyMinor) }), sub: '' },
  ];

  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <Image source={mascots.celebrate} accessible={false} resizeMode="contain" style={{ width: 150, height: 120 }} />
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center' }}>{p.title}</Text>
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{p.tagline}</Text>
      </View>
      <Features items={plusFeatures(p.features)} />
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
      <Button icon={Crown} label={plan === 'yearly' ? p.startTrial : p.subscribe} disabled={busy} onPress={buy} />
      {notice ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.text }}>{notice}</Text> : null}
      {plusTestAllowed ? <Button variant="secondary" label={p.testOn} onPress={() => plus.setTestPlus(plan)} /> : null}
      <Pressable onPress={restore} disabled={busy} accessibilityRole="button" accessibilityLabel={p.restore} style={{ alignSelf: 'center', minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: spacing.md }}>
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
