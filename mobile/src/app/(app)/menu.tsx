import { useRouter, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BeloTravelCard } from '@/components/benefits/BeloTravelCard';
import { useBenefits } from '@/components/benefits/Benefits';
import { ServiceIcon } from '@/components/brand/ServiceIcon';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { Carousel } from '@/components/ui/Carousel';
import { PromoCard, type Promo } from '@/components/ui/PromoCard';
import { useToast } from '@/components/ui/Toast';
import { BELO_TRAVEL_URL, SERVICE_GROUPS, type Service } from '@/data/services';
import { colors, fonts, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

/** Publicidades de cada pestaña, con ilustraciones de belo. */
const ACTION_PROMOS: (Promo & { to: Href })[] = [
  { id: 'pix', title: 'Pagá en Brasil con Pix', text: 'Escaneá el QR y pagá con tus pesos, al instante.', cta: 'Probalo', illustration: 'qr-pago', to: '/qr' },
  { id: 'abroad', title: 'Cobrá de afuera', text: 'Deel, Payoneer, PayPal y tus clientes, directo a tu cuenta.', cta: 'Ver cómo', illustration: 'banco-plataformas', to: '/ingresar/platforms' },
  { id: 'belotag', title: 'Tu $belotag', text: 'Pedí y mandá plata solo con tu nombre de usuario.', cta: 'Usarlo', illustration: 'belotag', to: '/enviar' },
];
const BENEFIT_PROMOS: (Promo & { to: Href })[] = [
  { id: 'card', title: 'Pagá con tu tarjeta y ahorrá', text: 'Descuentos en comercios pagando con tu tarjeta belo.', cta: 'Ver tarjetas', illustration: 'posnet-tarjeta', to: '/tarjetas' },
  { id: 'global', title: 'Comprá afuera sin vueltas', text: 'Tu tarjeta en dólares para viajes y compras online.', cta: 'Conocé la Global', illustration: 'tarjeta-global', to: '/tarjetas' },
];

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/**
 * Menú = mercado de servicios: pagar servicios, ARCA, recargas, hospedajes, gift cards y más.
 * Lo que no entra entre las acciones principales de la home vive acá.
 */
export default function Menu() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'acciones' | 'beneficios'>('acciones');
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);
  const openTravel = () => WebBrowser.openBrowserAsync(BELO_TRAVEL_URL).catch(() => toast.show('No pude abrir belo travel.'));
  // belo travel abre su app; el resto lleva a pagar con QR o a tus tarjetas.
  const benefits = useBenefits((b) => (b.id === 'b_hoteles' ? openTravel() : b.method === 'qr' ? router.push('/qr') : router.push('/tarjetas')));

  const q = norm(query.trim());
  const match = (s: Service) => !q || norm(`${s.title} ${s.detail} ${s.keywords ?? ''}`).includes(q);
  const groups = SERVICE_GROUPS.map((g) => ({ ...g, items: g.items.filter(match) })).filter((g) => g.items.length);
  const open = (s: Service) => (s.url ? WebBrowser.openBrowserAsync(s.url).catch(() => soon(s.title)) : s.route ? router.push(s.route) : soon(s.title));
  const promos = (list: (Promo & { to: Href })[], label: string) => (
    <Carousel accessibilityLabel={label} count={list.length} itemRatio={0.9} renderItem={(i, w, guard) => <PromoCard promo={list[i]} width={w} onPress={guard(() => router.push(list[i].to))} />} />
  );

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.head}>
            <AppText variant="title">Descubrir</AppText>
            <AppText tone="muted">Todo lo que podés hacer con belo</AppText>
          </View>

          <View style={styles.tabs} accessibilityRole="tablist">
            {(['acciones', 'beneficios'] as const).map((t) => (
              <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} style={[styles.tab, tab === t && styles.tabOn]}>
                <AppText variant="bodyStrong" tone={tab === t ? 'default' : 'muted'}>
                  {t === 'acciones' ? 'Acciones' : 'Beneficios'}
                </AppText>
              </Pressable>
            ))}
          </View>

          {tab === 'beneficios' ? (
            <>
              {/* belo travel va primera en el carrusel: es la app de viajes de belo. */}
              <Carousel
                accessibilityLabel="Promociones de beneficios"
                count={BENEFIT_PROMOS.length + 1}
                itemRatio={0.9}
                renderItem={(i, w, guard) =>
                  i === 0 ? <BeloTravelCard width={w} onPress={guard(openTravel)} /> : <PromoCard promo={BENEFIT_PROMOS[i - 1]} width={w} onPress={guard(() => router.push(BENEFIT_PROMOS[i - 1].to))} />
                }
              />
              {benefits.content}
            </>
          ) : (
          <>
          {!q ? promos(ACTION_PROMOS, 'Promociones de belo') : null}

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
                          <View style={pressed && styles.pressed}>
                            <ServiceIcon id={s.id} />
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
          </>
          )}
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="menu" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {benefits.sheets}
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: sizes.nav + sizes.qr, gap: spacing.lg },
  head: { gap: spacing.xxs, marginTop: spacing.sm },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  search: { height: 48, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16, ...noFocusRing },
  group: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  tile: { width: '25%', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 2 },
  label: { color: colors.text },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
