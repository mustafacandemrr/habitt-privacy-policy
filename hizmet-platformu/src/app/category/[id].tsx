import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/ui';
import { getCategory, services } from '../../data/mock';
import { colors, formatPrice, spacing } from '../../theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const category = getCategory(id);
  const list = services.filter((s) => s.categoryId === id);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
      <Stack.Screen options={{ title: category?.name ?? 'Kategori' }} />
      {list.map((s) => (
        <Card
          key={s.id}
          style={{ marginBottom: spacing.md }}
          onPress={() => router.push({ pathname: '/request/new', params: { serviceId: s.id } })}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{s.name}</Text>
              <Text style={styles.desc}>{s.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          <View style={[styles.row, { marginTop: spacing.md }]}>
            <Text style={styles.meta}>
              <Ionicons name="people-outline" size={13} /> {s.providerCount.toLocaleString('tr-TR')} hizmet veren
            </Text>
            <Text style={styles.price}>
              Ort. {formatPrice(s.avgPrice[0])} – {formatPrice(s.avgPrice[1])}
            </Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  desc: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  meta: { fontSize: 13, color: colors.textMuted },
  price: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
});
