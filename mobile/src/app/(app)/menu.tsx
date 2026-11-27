import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { useToast } from '@/components/ui/Toast';
import { SERVICE_GROUPS, type Service } from '@/data/services';
import { colors, fonts, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/**
 * Menú = mercado de servicios: pagar servicios, ARCA, recargas, hospedajes, gift cards y más.
 * Lo que no entra entre las acciones principales de la home vive acá.
 */
export default function Menu() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const [query, setQuery] = useState('');
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  const q = norm(query.trim());
  const match = (s: Service) => !q || norm(`${s.title} ${s.detail} ${s.keywords ?? ''}`).includes(q);
  const groups = SERVICE_GROUPS.map((g) => ({ ...g, items: g.items.filter(match) })).filter((g) => g.items.length);
  const open = (s: Service) => (s.route ? router.push(s.route) : soon(s.title));

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.head}>
            <AppText variant="title">Servicios</AppText>
            <AppText tone="muted">Todo lo que podés hacer con belo</AppText>
          </View>

          <TextInput value={query} onChangeText={setQuery} placeholder="Buscar: luz, Steam, hotel, SUBE…" placeholderTextColor={colors.textDim} style={styles.search} accessibilityLabel="Buscar un servicio" autoCorrect={false} />

          {groups.length ? (
            groups.map((g) => (
              <View key={g.id} style={styles.group}>
                <AppText variant="bodyStrong">{g.title}</AppText>
                <View style={styles.grid}>
                  {g.items.map((s) => (
                    <Pressable key={s.id} onPress={() => open(s)} accessibilityRole="button" accessibilityLabel={`${s.title}. ${s.detail}`} style={styles.tile}>
                      {({ pressed }) => (
                        <>
                          <View style={[styles.icon, pressed && styles.pressed]}>
                            <AppText style={styles.emoji}>{s.emoji}</AppText>
                          </View>
                          <AppText variant="caption" align="center" numberOfLines={2} style={styles.label}>
                            {s.title}
                          </AppText>
                        </>
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            ))
          ) : (
            <AppText tone="muted">No encontré «{query}». Probá con otra palabra.</AppText>
          )}
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="menu" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: sizes.nav + sizes.qr, gap: spacing.lg },
  head: { gap: spacing.xxs, marginTop: spacing.sm },
  search: { height: 48, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16, ...noFocusRing },
  group: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  tile: { width: '25%', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 2 },
  icon: { width: 60, height: 60, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  label: { color: colors.text },
  pressed: { backgroundColor: colors.surfacePressed },
  emoji: { fontSize: 26, lineHeight: 32 },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
