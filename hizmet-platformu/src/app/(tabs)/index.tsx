import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Card, SectionTitle, Stars } from '../../components/ui';
import { categories, getService, popularServiceIds, providers, services } from '../../data/mock';
import { colors, formatPrice, radius, spacing } from '../../theme';

export default function HomeScreen() {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return [];
    return services.filter((s) => s.name.toLocaleLowerCase('tr-TR').includes(q));
  }, [query]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Ne hizmeti{'\n'}almak istiyorsun?</Text>
          <Text style={styles.heroText}>Talebini oluştur, ustalardan ücretsiz teklif al, en uygununu seç.</Text>
          <View style={styles.search}>
            <Ionicons name="search" size={20} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Örn. ev temizliği, nakliyat…"
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        {query.length > 0 ? (
          <View style={{ marginTop: spacing.lg }}>
            {results.length === 0 && <Text style={styles.muted}>“{query}” için sonuç bulunamadı.</Text>}
            {results.map((s) => (
              <Card
                key={s.id}
                style={{ marginBottom: spacing.sm }}
                onPress={() => router.push({ pathname: '/request/new', params: { serviceId: s.id } })}>
                <Text style={styles.serviceName}>{s.name}</Text>
                <Text style={styles.muted}>{s.description}</Text>
              </Card>
            ))}
          </View>
        ) : (
          <>
            <SectionTitle>Kategoriler</SectionTitle>
            <View style={styles.grid}>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  style={({ pressed }) => [styles.category, pressed && { opacity: 0.7 }]}
                  onPress={() => router.push(`/category/${c.id}`)}>
                  <View style={[styles.categoryIcon, { backgroundColor: `${c.color}1F` }]}>
                    <Ionicons name={c.icon} size={26} color={c.color} />
                  </View>
                  <Text style={styles.categoryName} numberOfLines={2}>
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <SectionTitle>Popüler Hizmetler</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
              {popularServiceIds.map((id) => {
                const s = getService(id)!;
                return (
                  <Card
                    key={id}
                    style={styles.popular}
                    onPress={() => router.push({ pathname: '/request/new', params: { serviceId: id } })}>
                    <Text style={styles.serviceName}>{s.name}</Text>
                    <Text style={styles.muted}>{s.providerCount.toLocaleString('tr-TR')} hizmet veren</Text>
                    <Text style={styles.price}>
                      {formatPrice(s.avgPrice[0])} – {formatPrice(s.avgPrice[1])}
                    </Text>
                  </Card>
                );
              })}
            </ScrollView>

            <SectionTitle>En Beğenilen Hizmet Verenler</SectionTitle>
            {[...providers]
              .sort((a, b) => b.rating - a.rating)
              .slice(0, 4)
              .map((p) => (
                <Card key={p.id} style={styles.providerRow} onPress={() => router.push(`/provider/${p.id}`)}>
                  <Avatar name={p.name} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>{p.name}</Text>
                    <Text style={styles.muted}>{p.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <Stars rating={p.rating} />
                      <Text style={styles.muted}>
                        {p.rating.toFixed(1)} · {p.completedJobs} iş
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}

            <Card style={styles.howItWorks}>
              <Text style={[styles.serviceName, { marginBottom: spacing.md }]}>Nasıl çalışır?</Text>
              {[
                ['create-outline', 'Birkaç soruyu yanıtlayıp talebini oluştur.'],
                ['pricetags-outline', 'Hizmet verenlerden ücretsiz teklifler al.'],
                ['checkmark-circle-outline', 'Profilleri ve yorumları incele, en uygununu seç.'],
              ].map(([icon, text]) => (
                <View key={text} style={styles.step}>
                  <Ionicons name={icon as 'create-outline'} size={22} color={colors.primary} />
                  <Text style={{ flex: 1, color: colors.text }}>{text}</Text>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: 40 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.xl },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800', lineHeight: 32 },
  heroText: { color: '#E3F5EC', marginTop: spacing.sm, fontSize: 14 },
  search: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg },
  category: { width: '25%', alignItems: 'center', gap: 6 },
  categoryIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  categoryName: { fontSize: 12, textAlign: 'center', color: colors.text, fontWeight: '500' },
  popular: { width: 200 },
  serviceName: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  price: { marginTop: spacing.sm, fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  howItWorks: { marginTop: spacing.xl },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
});
