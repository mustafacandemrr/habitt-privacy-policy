import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Card } from '../../components/ui';
import { currentProviderId, getProvider } from '../../data/mock';
import type { Role } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, radius, spacing } from '../../theme';

const roles: { id: Role; label: string; icon: 'person-outline' | 'construct-outline' }[] = [
  { id: 'customer', label: 'Hizmet Alan', icon: 'person-outline' },
  { id: 'provider', label: 'Hizmet Veren', icon: 'construct-outline' },
];

export default function ProfileScreen() {
  const { role, setRole, myRequests, jobFeed } = useApp();
  const provider = getProvider(currentProviderId)!;
  const isProvider = role === 'provider';

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
      <Card style={styles.header}>
        <Avatar name={isProvider ? provider.name : 'Misafir Kullanıcı'} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{isProvider ? provider.name : 'Misafir Kullanıcı'}</Text>
          <Text style={styles.muted}>{isProvider ? provider.title : 'İstanbul'}</Text>
        </View>
      </Card>

      <Text style={styles.label}>Hesap modu</Text>
      <View style={styles.segment}>
        {roles.map((r) => (
          <Pressable
            key={r.id}
            onPress={() => setRole(r.id)}
            style={[styles.segmentItem, role === r.id && styles.segmentActive]}>
            <Ionicons name={r.icon} size={18} color={role === r.id ? '#fff' : colors.text} />
            <Text style={{ color: role === r.id ? '#fff' : colors.text, fontWeight: '600' }}>{r.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>
        {isProvider
          ? 'Hizmet veren modundasın. “İşler” sekmesinden açık taleplere teklif verebilirsin.'
          : 'Hizmet alan modundasın. Talep oluşturup teklif alabilirsin.'}
      </Text>

      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.statsRow}>
          {isProvider ? (
            <>
              <Stat value={provider.rating.toFixed(1)} label="Puan" />
              <Stat value={String(provider.completedJobs)} label="Tamamlanan iş" />
              <Stat value={String(jobFeed.length)} label="Açık iş" />
            </>
          ) : (
            <>
              <Stat value={String(myRequests.length)} label="Talep" />
              <Stat value={String(myRequests.filter((r) => r.status === 'hired').length)} label="Anlaşılan" />
              <Stat value={String(myRequests.filter((r) => r.status === 'completed').length)} label="Tamamlanan" />
            </>
          )}
        </View>
      </Card>

      <Card style={{ marginTop: spacing.lg, paddingVertical: spacing.sm }}>
        {isProvider && (
          <MenuItem icon="storefront-outline" label="Herkese açık profilim" onPress={() => router.push(`/provider/${provider.id}`)} />
        )}
        <MenuItem icon="notifications-outline" label="Bildirim ayarları" />
        <MenuItem icon="card-outline" label="Ödeme yöntemleri" />
        <MenuItem icon="help-circle-outline" label="Yardım merkezi" />
        <MenuItem icon="shield-checkmark-outline" label="Gizlilik politikası" last />
      </Card>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primaryDark }}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function MenuItem({ icon, label, onPress, last }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress?: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.menuItem, !last && styles.menuBorder]}>
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm, fontWeight: '700', color: colors.text },
  segment: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: radius.md, padding: 4 },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  segmentActive: { backgroundColor: colors.primary },
  hint: { marginTop: spacing.sm, fontSize: 13, color: colors.textMuted },
  statsRow: { flexDirection: 'row' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
});
