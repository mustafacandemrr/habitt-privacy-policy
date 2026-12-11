import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Image, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DetailScreen } from '../components/DetailScreen';
import { EmptyState } from '../components/States';
import { FitText, Text } from '../components/Text';
import { VaultRow } from '../components/VaultRow';
import type { FinanceData } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { mascots } from '../theme/mascots';
import { spacing } from '../theme/tokens';

/** My Vaults — reference: latest/savings-screen-collage.png (bottom row, fourth phone); intro from savings-kawaii-mockup "Vaults". */
export default function Vaults() {
  const { s } = useI18n();
  return (
    <DetailScreen title={s.vault.title} right={{ icon: Plus, label: s.vault.newVault, onPress: () => router.push('/vault-form') }}>
      {(data) => <Body data={data} />}
    </DetailScreen>
  );
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const currency = data.budget.currency;
  const vaults = (data.vaults ?? []).filter((v) => v.currency === currency);
  const total = vaults.reduce((a, v) => a + v.balanceMinor, 0);
  return (
    <>
      <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${s.vault.totalInVaults} ${formatMoney(total, currency, locale)}`}>
          <Text variant="body">{s.vault.totalInVaults}</Text>
          <FitText variant="display" max={30}>{formatMoney(total, currency, locale)}</FitText>
          <Text variant="caption">{s.vault.listIntro}</Text>
        </View>
        <Image source={mascots.heart} accessible={false} resizeMode="contain" style={{ width: 96, height: 84 }} />
      </Card>
      {vaults.length ? (
        <View style={{ gap: spacing.sm }}>
          {vaults.map((v) => (
            <VaultRow key={v.id} vault={v} onPress={() => router.push({ pathname: '/vault/[id]', params: { id: v.id } })} />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState title={s.vault.empty} message={s.vault.emptyBody} />
        </Card>
      )}
      <Button variant="secondary" icon={Plus} label={s.vault.newVault} onPress={() => router.push('/vault-form')} />
    </>
  );
}
