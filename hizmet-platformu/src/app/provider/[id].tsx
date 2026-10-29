import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, EmptyState, SectionTitle, Stars } from '../../components/ui';
import { getProvider, getService } from '../../data/mock';
import { colors, formatDate, radius, spacing } from '../../theme';

export default function ProviderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const provider = getProvider(id);

  if (!provider) return <EmptyState icon="person-outline" title="Profil bulunamadı" text="" />;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}>
      <Stack.Screen options={{ title: provider.name }} />

      <Card style={{ alignItems: 'center' }}>
        <Avatar name={provider.name} size={80} />
        <View style={styles.nameRow}>
          <Text style={styles.name}>{provider.name}</Text>
          {provider.verified && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
        </View>
        <Text style={styles.muted}>
          {provider.title} · {provider.city}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm }}>
          <Stars rating={provider.rating} size={16} />
          <Text style={{ fontWeight: '700', color: colors.text }}>{provider.rating.toFixed(1)}</Text>
          <Text style={styles.muted}>({provider.reviews.length} yorum)</Text>
        </View>

        <View style={styles.stats}>
          <Stat icon="checkmark-done-outline" label={`${provider.completedJobs} iş tamamladı`} />
          <Stat icon="time-outline" label={provider.responseTime} />
          <Stat icon="calendar-outline" label={`${provider.memberSince}'den beri üye`} />
        </View>
      </Card>

      <SectionTitle>Hakkında</SectionTitle>
      <Text style={styles.body}>{provider.about}</Text>

      <SectionTitle>Hizmetler</SectionTitle>
      <View style={styles.chips}>
        {provider.serviceIds.map((sid) => (
          <View key={sid} style={styles.chip}>
            <Text style={{ color: colors.primaryDark, fontWeight: '600' }}>{getService(sid)?.name}</Text>
          </View>
        ))}
      </View>

      <SectionTitle>Yorumlar</SectionTitle>
      {provider.reviews.map((r) => (
        <Card key={r.id} style={{ marginBottom: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: colors.text }}>{r.author}</Text>
            <Stars rating={r.rating} size={12} />
          </View>
          <Text style={[styles.muted, { marginBottom: 6 }]}>
            {r.serviceName} · {formatDate(r.date)}
          </Text>
          <Text style={styles.body}>{r.comment}</Text>
        </Card>
      ))}

      <Button
        title="Bu Hizmet Verenden Teklif Al"
        onPress={() => router.push({ pathname: '/request/new', params: { serviceId: provider.serviceIds[0] } })}
        style={{ marginTop: spacing.lg }}
      />
    </ScrollView>
  );
}

function Stat({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.statText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },
  stats: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statText: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { backgroundColor: colors.primaryLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill },
});
