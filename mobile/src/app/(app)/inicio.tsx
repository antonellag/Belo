import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Beli } from '@/components/brand/Beli';
import { ArrowInIcon, ArrowOutIcon, ChevronDownIcon, ChevronRightIcon, EyeIcon, EyeOffIcon, PlusIcon, SwapIcon, TrendIcon } from '@/components/brand/Icons';
import { BottomNav } from '@/components/home/BottomNav';
import { DiagnosisCard, Highlight, MovementRow, QuickAction } from '@/components/home/HomeParts';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getAccountSummary, getMovements } from '@/data/account';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import type { AccountSummary, Currency, Movement } from '@/data/types';
import { formatNumber, splitAmount } from '@/lib/format';
import { useSession } from '@/state/session';
import { colors, gradients, motion, radius, sizes, spacing, type, type BeliColor } from '@/theme/tokens';

const CURRENCIES: Currency[] = ['ARS', 'USDT', 'USD'];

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
  const [carouselWidth, setCarouselWidth] = useState(0);
  const { world, latest, unread, busy, diagnosis } = useBeli();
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
  useEffect(() => {
    ensureWorld()
      .then((w) => {
        if (w.stage === 'new') router.replace('/novedad');
        else if (w.stage === 'onboarded' && !beli.pendingQuestions().length) beli.diagnose().catch(() => toast.show('Beli no pudo analizar tu cuenta. Probá de nuevo.'));
      })
      .catch(() => {
        setSummary({ status: 'error' });
        setMoves({ status: 'error' });
      });
  }, [router, toast]);

  const planActive = world?.plan.status === 'active';
  const separatedUsd = world?.pockets.reduce((sum, p) => sum + p.filledThisMonthUsd, 0) ?? 0;
  const pendingOps = world?.operations.filter((o) => o.status === 'pending').length ?? 0;
  const diagTitle = planActive ? (pendingOps ? `${pendingOps} ${pendingOps === 1 ? 'operación espera' : 'operaciones esperan'} tu OK` : 'Tu plan está activo') : 'Ya te conozco un poco';
  const diagSub = planActive
    ? `Este mes separé USD ${formatNumber(separatedUsd, 0)} para tu base y tus metas.`
    : diagnosis
      ? `Encontré ${diagnosis.findings.length} cosas de tu plata que te van a servir.`
      : 'Estoy analizando tu cuenta…';

  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);
  const nextCcy = () => setCcy((c) => CURRENCIES[(CURRENCIES.indexOf(c) + 1) % CURRENCIES.length]);
  const onCarouselLayout = (e: LayoutChangeEvent) => setCarouselWidth(e.nativeEvent.layout.width);
  const cardWidth = Math.max(0, carouselWidth * 0.84);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeIn.duration(motion.slow)} style={styles.stack}>
            {/* Saludo y Beli: ayuda y avisos viven en Beli */}
            <View style={styles.header}>
              <View style={styles.who}>
                {session?.avatar ? (
                  <Image source={session.avatar} style={styles.avatar} contentFit="cover" accessibilityLabel={`Foto de ${session.name}`} />
                ) : (
                  <LinearGradient colors={gradients.avatar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
                    <AppText variant="bodyStrong" style={styles.avatarText}>
                      {session?.name.charAt(0) ?? 'B'}
                    </AppText>
                  </LinearGradient>
                )}
                <View>
                  <AppText>Hola,</AppText>
                  <AppText tone="mint">{session?.handle}</AppText>
                </View>
              </View>
              <Pressable onPress={() => router.push('/beli')} accessibilityRole="button" accessibilityLabel="Beli: ayuda y avisos" style={({ pressed }) => pressed && styles.pressed}>
                <LinearGradient colors={gradients.beliButton} style={styles.beliBtn}>
                  <Beli size={44} mood={latest?.reply.mood === 'contento' || latest?.reply.mood === 'festeja' ? 'happy' : 'idle'} color={beliColor} />
                </LinearGradient>
                {unread > 0 ? (
                  <View style={styles.dot} accessibilityLabel={`${unread} mensajes nuevos de Beli`}>
                    <AppText variant="caption" tone="inverse" style={styles.dotText}>
                      {unread}
                    </AppText>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {/* Mensaje de Beli: llega al entrar y cada vez que hace algo */}
            {busy || (latest && unread > 0) ? (
              <Pressable onPress={() => router.push('/beli')} accessibilityRole="button" accessibilityLabel={busy ? 'Beli está pensando' : `Beli dice: ${latest?.reply.text}`} style={({ pressed }) => [styles.bubble, pressed && styles.pressed]}>
                <AppText variant="caption" tone="mint">
                  Beli
                </AppText>
                <AppText numberOfLines={4}>{busy ? 'Estoy mirando tu cuenta…' : latest?.reply.text}</AppText>
                {!busy ? (
                  <AppText variant="caption" tone="muted">
                    Tocá para ver más
                  </AppText>
                ) : null}
              </Pressable>
            ) : null}

            {/* Saldo */}
            <View style={styles.balance}>
              <View style={styles.rowBetween}>
                <View style={styles.rowCenter}>
                  <AppText>Cuenta disponible</AppText>
                  <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Mostrar saldo' : 'Ocultar saldo'}>
                    {hidden ? <EyeOffIcon size={sizes.icon} /> : <EyeIcon size={sizes.icon} />}
                  </Pressable>
                </View>
                <Pressable onPress={nextCcy} style={styles.ccy} accessibilityRole="button" accessibilityLabel={`Moneda: ${ccy}. Cambiar`}>
                  <AppText variant="caption" tone="muted">
                    {ccy}
                  </AppText>
                  <ChevronDownIcon size={16} color={colors.textMuted} />
                </Pressable>
              </View>

              {summary.status === 'ready' ? (
                <Pressable onPress={() => soon('El detalle de tu cuenta')} accessibilityRole="button" accessibilityLabel={hidden ? 'Saldo oculto' : `Saldo ${splitAmount(ccy, summary.data.available[ccy]).join('')}`}>
                  {hidden ? (
                    <AppText style={type.amount}>••••••</AppText>
                  ) : (
                    <AppText style={type.amount}>
                      {splitAmount(ccy, summary.data.available[ccy])[0]}
                      <AppText style={type.amountDecimals}>{splitAmount(ccy, summary.data.available[ccy])[1]}</AppText>
                    </AppText>
                  )}
                </Pressable>
              ) : summary.status === 'loading' ? (
                <View style={styles.skeletonAmount} accessibilityLabel="Cargando saldo" />
              ) : (
                <Button variant="link" label="No pudimos cargar tu saldo. Reintentar" onPress={load} />
              )}

              {summary.status === 'ready' ? (
                <Pressable onPress={() => router.push('/cuenta')} style={styles.rowBetween} accessibilityRole="button">
                  <View style={styles.rowCenter}>
                    <AppText variant="caption" tone="mint">
                      + USD {formatNumber(summary.data.yieldTodayUsd)} hoy · Rindiendo
                    </AppText>
                    <TrendIcon size={16} color={colors.mint} />
                  </View>
                  <ChevronRightIcon size={sizes.icon} />
                </Pressable>
              ) : null}
            </View>

            {/* Acciones */}
            <View style={styles.actions}>
              <QuickAction label="Ingresar" icon={<ArrowInIcon />} onPress={() => soon('Ingresar')} />
              <QuickAction label="Cambiar" icon={<SwapIcon />} onPress={() => soon('Cambiar')} />
              <QuickAction label="Enviar" icon={<ArrowOutIcon />} onPress={() => soon('Enviar')} />
              <QuickAction label="Más" icon={<PlusIcon />} onPress={() => soon('Más opciones')} />
            </View>

            <DiagnosisCard title={diagTitle} subtitle={diagSub} color={beliColor} onPress={() => router.push(planActive ? '/beli' : '/cuenta')} />

            {/* Carrusel */}
            <View onLayout={onCarouselLayout}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardWidth + spacing.sm} decelerationRate="fast" contentContainerStyle={styles.carousel}>
                <Highlight kind="card" title="Beli Card" subtitle="tu nueva tarjeta" width={cardWidth} onPress={() => soon('Beli Card')} />
                <Highlight kind="salary" title="Tu sueldo propio" subtitle="el 1° de cada mes" width={cardWidth} onPress={() => soon('Tu sueldo propio')} />
                <Highlight kind="laptop" title="Tu notebook" subtitle="al mejor precio" width={cardWidth} onPress={() => soon('Compras al mejor precio')} />
              </ScrollView>
            </View>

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
        <BottomNav active="inicio" onUnavailable={soon} onQr={() => soon('Pagar con QR')} />
      </View>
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
  avatarText: { color: colors.mintInk },
  beliBtn: { width: sizes.beliButton, height: sizes.beliButton, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: -2, top: -2, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: radius.pill, backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 11, lineHeight: 14 },
  bubble: { gap: spacing.xxs, padding: spacing.md, borderRadius: radius.md, borderTopRightRadius: 4, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.violet },
  pressed: { transform: [{ scale: motion.pressScale }] },
  balance: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ccy: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  skeletonAmount: { height: sizes.amount + 6, width: '70%', borderRadius: radius.sm, backgroundColor: colors.surface },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  carousel: { gap: spacing.sm },
  moves: { gap: spacing.sm },
  skeletonRow: { height: 64, borderRadius: radius.lg, backgroundColor: colors.surface },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
