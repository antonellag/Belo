import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Beli } from '@/components/brand/Beli';
import { UserAvatar } from '@/components/brand/UserAvatar';
import { AirIcon, ArrowInIcon, ArrowOutIcon, ChevronDownIcon, ChevronRightIcon, EyeIcon, EyeOffIcon, SwapIcon, TrendIcon } from '@/components/brand/Icons';
import { BottomNav } from '@/components/home/BottomNav';
import { CurrencySheet } from '@/components/home/CurrencySheet';
import { KnowingOverlay } from '@/components/home/KnowingOverlay';
import { DiagnosisCard, Highlight, MovementRow, QuickAction, type HighlightKind } from '@/components/home/HomeParts';
import { Carousel } from '@/components/ui/Carousel';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getAccountSummary, getMovements } from '@/data/account';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import type { AccountSummary, Currency, Movement } from '@/data/types';
import { formatNumber, splitAmount } from '@/lib/format';
import { useSession } from '@/state/session';
import { colors, gradients, motion, radius, sizes, spacing, type, type BeliColor } from '@/theme/tokens';

/** Avisos de Beli en el carrusel violeta: los más importantes primero. */
type BeliNote = { key: string; title: string; text: string; happy: boolean; to: '/beli' | '/cuenta' | '/cuenta?tab=alcancia' };

/** Novedades y publicidades del segundo carrusel. */
const NEWS: { key: string; kind: HighlightKind; title: string; subtitle: string; to?: '/plan' | '/beli' | '/beli-card' | '/ingresar/platforms' }[] = [
  { key: 'card', kind: 'card', title: 'Beli Card', subtitle: 'tu nueva tarjeta', to: '/beli-card' },
  { key: 'salary', kind: 'salary', title: 'Tu sueldo propio', subtitle: 'el 1° de cada mes', to: '/plan' },
  { key: 'blackfriday', kind: 'sale', title: 'Black Friday', subtitle: 'Beli te avisa el mejor precio', to: '/beli' },
  { key: 'abroad', kind: 'abroad', title: 'Cobrá de afuera', subtitle: 'Deel, Payoneer, PayPal y más', to: '/ingresar/platforms' },
  { key: 'laptop', kind: 'laptop', title: 'Comprá afuera', subtitle: 'con tu tarjeta en dólares' },
  { key: 'pix', kind: 'pix', title: 'Pagá con Pix', subtitle: 'en Brasil, con tus pesos' },
  { key: 'invest', kind: 'invest', title: 'Tus pesos rinden', subtitle: '19% anual estimado' },
];

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/** Home nueva: diseño de Figma de Anto. */
export default function Inicio() {
  const router = useRouter();
  const { session } = useSession();
  const toast = useToast(sizes.nav + spacing.lg);
  const [summary, setSummary] = useState<Load<AccountSummary>>({ status: 'loading' });
  const [moves, setMoves] = useState<Load<Movement[]>>({ status: 'loading' });
  const [hidden, setHidden] = useState(false);
  const [ccy, setCcy] = useState<Currency>('ARS');
  const [sheet, setSheet] = useState(false);
  const { world, latest, unread: unreadChat, unreadNotices, busy, diagnosis } = useBeli();
  // La home no se muestra hasta saber si ya conociste a Beli: si no, se va directo a la novedad
  // (antes se veía la home un instante y después saltaba a «Conocé a Beli»).
  const [checked, setChecked] = useState(!!world && world.stage !== 'new');
  const [knowing, setKnowing] = useState(false);
  // El globito suma los mensajes de Beli y las notificaciones sin leer.
  const unread = unreadChat + unreadNotices;
  const beliColor = (world?.profile.beliColor ?? 'violeta') as BeliColor;

  const load = useCallback(() => {
    getAccountSummary()
      .then((data) => setSummary({ status: 'ready', data }))
      .catch(() => setSummary({ status: 'error' }));
    getMovements()
      .then((data) => setMoves({ status: 'ready', data }))
      .catch(() => setMoves({ status: 'error' }));
  }, []);

  // La home se actualiza cada vez que Beli mueve plata.
  useEffect(() => {
    if (world) load();
  }, [world, load]);

  // Paso 2 y 4 del flujo: primero la novedad de Beli; después, Beli analiza la cuenta y deja su mensaje.
  // Depende de toast.show (estable) y no de toast: si no, cada aviso volvía a disparar el diagnóstico.
  const showToast = toast.show;
  useEffect(() => {
    ensureWorld()
      .then((w) => {
        if (w.stage === 'new') {
          router.replace('/novedad');
          return;
        }
        setChecked(true);
        if (w.stage === 'onboarded' && !beli.pendingQuestions().length) {
          // La primera vez: cartel «Beli te está conociendo» hasta que termina; después, a la charla con su mensaje.
          setKnowing(true);
          beli
            .diagnose()
            .then(() => router.push('/beli'))
            .catch(() => showToast('Beli no pudo analizar tu cuenta. Probá de nuevo.'))
            .finally(() => setKnowing(false));
        }
      })
      .catch(() => {
        setChecked(true);
        setSummary({ status: 'error' });
        setMoves({ status: 'error' });
      });
  }, [router, showToast]);

  const planActive = world?.plan.status === 'active';
  const pendingCount = world?.operations.filter((o) => o.status === 'pending').length ?? 0;
  const separatedUsd = world?.pockets.reduce((sum, p) => sum + p.filledThisMonthUsd, 0) ?? 0;
  // Tarjetas de Beli: cada una dice algo distinto (lo que espera tu OK, lo último que dijo, una pregunta
  // para conocerte, algo que encontró, tu plan y tus avisos). Nada se repite entre tarjetas.
  const notes: BeliNote[] = [];
  const titles: string[] = [];
  const texts: string[] = [];
  const add = (n: BeliNote) => {
    const title = n.title.toLowerCase();
    const text = n.text.toLowerCase();
    // Se saltea si el título ya apareció (salvo "Beli") o si el texto ya está dicho, o contenido, en otra tarjeta.
    if ((title !== 'beli' && titles.includes(title)) || texts.some((t) => t.includes(text) || text.includes(t))) return;
    titles.push(title);
    texts.push(text);
    notes.push(n);
  };
  const question = diagnosis?.questions[0];
  const finding = diagnosis?.findings[0];
  if (busy) add({ key: 'busy', title: 'Beli', text: 'Estoy mirando tu cuenta…', happy: false, to: '/beli' });
  if (pendingCount) add({ key: 'pending', title: `${pendingCount} ${pendingCount === 1 ? 'operación espera' : 'operaciones esperan'} tu OK`, text: 'Lo que supera tus límites te lo pregunto antes. Tocá para revisarlo.', happy: false, to: '/beli' });
  if (latest && !busy) add({ key: 'latest', title: unreadChat > 0 ? 'Beli · nuevo' : 'Beli', text: latest.reply.text, happy: latest.reply.mood === 'contento' || latest.reply.mood === 'festeja', to: '/beli' });
  if (question) add({ key: 'question', title: 'Una pregunta para conocerte', text: question.text, happy: false, to: '/beli' });
  if (planActive) add({ key: 'plan', title: 'Tu plan está activo', text: `Este mes separé USD ${formatNumber(separatedUsd, 0)} para tu base y tus metas.`, happy: true, to: '/cuenta?tab=alcancia' });
  else if (finding) add({ key: 'finding', title: `Encontré esto · ${finding.figure}`, text: finding.text, happy: true, to: '/cuenta' });
  for (const n of world?.notices.slice(0, 3) ?? []) {
    // Los avisos de aprobación y de plan ya tienen su tarjeta.
    if (pendingCount && n.title === 'Necesito tu aprobación') continue;
    add({ key: n.id, title: n.title, text: n.body, happy: n.tone === 'success', to: '/beli' });
  }
  if (!notes.length) notes.push({ key: 'hello', title: 'Beli', text: 'Estoy mirando tu cuenta…', happy: false, to: '/beli' });

  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  if (!checked) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeIn.duration(motion.slow)} style={styles.stack}>
            {/* Saludo y Beli: ayuda y avisos viven en Beli */}
            <View style={styles.header}>
              <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button" accessibilityLabel="Tu perfil" style={styles.who}>
                {session?.avatar ? (
                  <Image source={session.avatar} style={styles.avatar} contentFit="cover" accessibilityLabel={`Foto de ${session.name}`} />
                ) : (
                  <UserAvatar size={sizes.avatar} label={`Perfil de ${session?.name ?? 'quien usa la demo'}`} />
                )}
                <View>
                  <AppText>Hola,</AppText>
                  <AppText tone="mint">{session?.handle}</AppText>
                </View>
              </Pressable>
              <Pressable onPress={() => router.push('/beli')} accessibilityRole="button" accessibilityLabel="Beli: ayuda y avisos" style={({ pressed }) => pressed && styles.pressed}>
                <LinearGradient colors={gradients.beliButton} style={styles.beliBtn}>
                  <Beli size={44} mood={latest?.reply.mood === 'contento' || latest?.reply.mood === 'festeja' ? 'happy' : 'idle'} color={beliColor} />
                </LinearGradient>
                {unread > 0 ? (
                  <View style={styles.dot} accessibilityLabel={`${unread} ${unread === 1 ? 'aviso nuevo' : 'avisos nuevos'} de Beli`}>
                    <AppText variant="caption" tone="inverse" style={styles.dotText}>
                      {unread}
                    </AppText>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {/* Saldo: arriba, entrar a la cuenta (chevron); junto al monto, en qué moneda se muestra */}
            <View style={styles.balance}>
              {/* Botones hermanos (no anidados): en la web un botón no puede ir dentro de otro. */}
              <View style={styles.rowBetween}>
                <View style={styles.rowCenter}>
                  <Pressable onPress={() => router.push('/cuenta')} accessibilityRole="button" accessibilityLabel="Entrar a tu cuenta">
                    <AppText>Cuenta disponible</AppText>
                  </Pressable>
                  <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Mostrar saldo' : 'Ocultar saldo'}>
                    {hidden ? <EyeOffIcon size={sizes.icon} /> : <EyeIcon size={sizes.icon} />}
                  </Pressable>
                </View>
                <Pressable onPress={() => router.push('/cuenta')} style={styles.chevronHit} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <ChevronRightIcon size={sizes.icon} />
                </Pressable>
              </View>

              <View style={styles.rowBetween}>
                {summary.status === 'ready' ? (
                  <View style={styles.amountBox} accessible accessibilityLabel={hidden ? 'Saldo oculto' : `Saldo ${splitAmount(ccy, summary.data.available[ccy]).join('')}`}>
                    {hidden ? (
                      <AppText style={type.amount}>••••••</AppText>
                    ) : (
                      <AppText style={type.amount} numberOfLines={1} adjustsFontSizeToFit>
                        {splitAmount(ccy, summary.data.available[ccy])[0]}
                        <AppText style={type.amountDecimals}>{splitAmount(ccy, summary.data.available[ccy])[1]}</AppText>
                      </AppText>
                    )}
                  </View>
                ) : summary.status === 'loading' ? (
                  <View style={styles.skeletonAmount} accessibilityLabel="Cargando saldo" />
                ) : (
                  <Button variant="link" label="No pudimos cargar tu saldo. Reintentar" onPress={load} />
                )}
                <Pressable onPress={() => setSheet(true)} style={styles.ccy} accessibilityRole="button" accessibilityLabel={`Moneda de referencia: ${ccy}. Cambiar`}>
                  <AppText variant="caption" tone="muted">
                    {ccy}
                  </AppText>
                  <ChevronDownIcon size={16} color={colors.textMuted} />
                </Pressable>
              </View>

              {summary.status === 'ready' ? (
                <View style={styles.rowCenter}>
                  <AppText variant="caption" tone="mint">
                    + USD {formatNumber(summary.data.yieldTodayUsd)} hoy · Rindiendo
                  </AppText>
                  <TrendIcon size={16} color={colors.mint} />
                </View>
              ) : null}
            </View>

            {/* Acciones */}
            <View style={styles.actions}>
              <QuickAction label="Ingresar" icon={<ArrowInIcon />} onPress={() => router.push('/ingresar')} />
              <QuickAction label="Cambiar" icon={<SwapIcon />} onPress={() => router.push('/cambiar')} />
              <QuickAction label="Enviar" icon={<ArrowOutIcon />} onPress={() => router.push('/enviar')} />
              <QuickAction label="Air" icon={<AirIcon />} onPress={() => router.push('/air')} />
            </View>

            {/* Avisos de Beli: lo más importante, en carrusel */}
            <Carousel
              accessibilityLabel="Avisos de Beli"
              count={notes.length}
              renderItem={(i, _w, guard) => (
                <DiagnosisCard title={notes[i].title} subtitle={notes[i].text} happy={notes[i].happy} color={beliColor} onPress={guard(() => router.push(notes[i].to))} />
              )}
            />

            {/* Novedades y publicidades */}
            <Carousel
              accessibilityLabel="Novedades"
              count={NEWS.length}
              renderItem={(i, width, guard) => {
                const n = NEWS[i];
                return <Highlight kind={n.kind} title={n.title} subtitle={n.subtitle} width={width} onPress={guard(() => (n.to ? router.push(n.to) : soon(n.title)))} />;
              }}
            />

            {/* Movimientos */}
            <View style={styles.moves}>
              <View style={styles.rowBetween}>
                <AppText>Movimientos</AppText>
                <Pressable onPress={() => soon('Todos tus movimientos')} style={styles.rowCenter} accessibilityRole="button" accessibilityLabel="Ver más movimientos">
                  <AppText>Ver más</AppText>
                  <ChevronRightIcon size={18} />
                </Pressable>
              </View>
              {moves.status === 'ready' ? (
                moves.data.length ? (
                  moves.data.slice(0, 3).map((m) => <MovementRow key={m.id} movement={m} />)
                ) : (
                  <AppText tone="muted">Todavía no tenés movimientos.</AppText>
                )
              ) : moves.status === 'loading' ? (
                [0, 1, 2].map((i) => <View key={i} style={styles.skeletonRow} />)
              ) : (
                <Button variant="link" label="No pudimos cargar tus movimientos. Reintentar" onPress={load} />
              )}
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>

      <View style={styles.nav}>
        <BottomNav active="inicio" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      <CurrencySheet open={sheet} value={ccy} onSelect={setCcy} onClose={() => setSheet(false)} />
      {knowing ? <KnowingOverlay color={beliColor} /> : null}
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: sizes.nav + sizes.qr },
  stack: { gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: sizes.avatar, height: sizes.avatar, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  beliBtn: { width: sizes.beliButton, height: sizes.beliButton, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: -2, top: -2, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: radius.pill, backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 11, lineHeight: 14 },
  pressed: { transform: [{ scale: motion.pressScale }] },
  balance: { gap: spacing.sm },
  amountBox: { flex: 1, minWidth: 0 },
  chevronHit: { flex: 1, alignItems: 'flex-end', paddingVertical: spacing.xxs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ccy: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  skeletonAmount: { height: sizes.amount + 6, width: '70%', borderRadius: radius.sm, backgroundColor: colors.surface },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  moves: { gap: spacing.sm },
  skeletonRow: { height: 64, borderRadius: radius.lg, backgroundColor: colors.surface },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
