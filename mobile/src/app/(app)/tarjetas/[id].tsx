import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { CardIcon, EyeIcon, SparkIcon } from '@/components/brand/Icons';
import { CardArt } from '@/components/cards/CardArt';
import { usePausedCards } from '@/components/cards/usePausedCards';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { cardByKind, FORMAT_LABEL, type CardFormat } from '@/data/cards';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, motion, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

/**
 * Una tarjeta. Si es física y virtual (la Local), pestañas para cada una; si no, se indica cuál es.
 * Debajo: estado, saldo, acciones (ver datos o PIN, pausar, una propia de cada tarjeta) y beneficios.
 */
export default function TarjetaDetalle() {
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const { world, busy } = useBeli();
  const { paused, toggle } = usePausedCards();
  const [format, setFormat] = useState<CardFormat>('virtual');
  const [sheet, setSheet] = useState<'data' | 'pin' | null>(null);
  const [width, setWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const flip = useSharedValue(0);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  // Al cambiar entre virtual y física, la tarjeta da media vuelta.
  useEffect(() => {
    if (reduceMotion) return;
    flip.value = 90;
    flip.value = withTiming(0, { duration: 380, easing: Easing.out(Easing.back(1.3)) });
  }, [format, flip, reduceMotion]);
  const flipStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${flip.value}deg` }] }));

  const card = cardByKind(id ?? '');
  if (!card) return <Redirect href="/tarjetas" />;

  const isBeli = card.kind === 'beli';
  const pauseKey = format === 'fisica' ? `${card.kind}-fisica` : card.kind;
  const beliCard = world?.pockets.find((p) => p.kind === 'card');
  const off = isBeli ? !!beliCard?.frozen : !!paused[pauseKey];
  const data = card.data[format] ?? card.data.virtual!;
  const color = (world?.profile.beliColor ?? 'violeta') as BeliColor;
  const both = card.formats.length > 1;

  const togglePause = async () => {
    if (off) {
      const auth = await authenticate(`Reactivar ${card.name}`);
      if (!auth.ok) return;
    }
    if (isBeli) {
      try {
        await beli.cardFreeze(!off);
      } catch {
        return toast.show('No pude hacerlo. Probá de nuevo.');
      }
    } else toggle(pauseKey);
    toast.show(off ? `${card.name} vuelve a funcionar.` : `Pausaste la ${FORMAT_LABEL[format].toLowerCase()}: no se puede usar hasta que la reactives.`);
  };

  const reveal = async (what: 'data' | 'pin') => {
    const auth = await authenticate(what === 'pin' ? 'Ver el PIN' : `Ver los datos de ${card.name}`);
    if (auth.ok) setSheet(what);
  };

  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  const balance =
    card.kind === 'local'
      ? `Usa tus pesos · $ ${formatNumber(world?.balances.ARS ?? 0, 0)}`
      : card.kind === 'lux'
        ? `Usa tus dólares · USD ${formatNumber(world?.balances.USD ?? 0, 2)}`
        : `Saldo USD ${formatNumber(beliCard?.balanceUsd ?? 0, 2)} · usó USD ${formatNumber(world?.mandate.cardSpentThisMonthUsd ?? 0, 0)} de ${formatNumber(world?.mandate.cardBudgetUsd ?? 0, 0)} este mes`;

  const actions: { label: string; icon: ReactNode; onPress: () => void }[] = [
    format === 'fisica' ? { label: 'Ver PIN', icon: <EyeIcon />, onPress: () => reveal('pin') } : { label: 'Ver datos', icon: <EyeIcon />, onPress: () => reveal('data') },
    { label: off ? 'Reactivar' : isBeli ? 'Congelar' : 'Pausar', icon: <PauseGlyph paused={off} />, onPress: togglePause },
    format === 'fisica'
      ? { label: 'Pedir otra', icon: <CardIcon />, onPress: () => soon('Pedir una tarjeta física nueva') }
      : card.kind !== 'beli'
        ? { label: 'Billetera', icon: <SparkIcon />, onPress: () => soon('Agregar a Apple Pay o Google Pay') }
        : { label: 'Ver detalle', icon: <SparkIcon />, onPress: () => router.push('/beli-card') },
  ];

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <AppText variant="title" style={styles.title}>
          {card.name}
        </AppText>

        {both ? (
          <View style={styles.tabs} accessibilityRole="tablist">
            {card.formats.map((f) => (
              <Pressable key={f} onPress={() => setFormat(f)} accessibilityRole="tab" accessibilityState={{ selected: format === f }} style={[styles.tab, format === f && styles.tabOn]}>
                <AppText variant="bodyStrong" tone={format === f ? 'default' : 'muted'}>
                  {FORMAT_LABEL[f]}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.onlyPill}>
            <AppText variant="caption">Solo {FORMAT_LABEL[card.formats[0]].toLowerCase()}</AppText>
          </View>
        )}

        <View style={styles.stage} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
          {width ? (
            <Animated.View style={flipStyle}>
              <CardArt kind={card.kind} width={width} paused={off} beliColor={color} tag={format === 'fisica' ? 'Física' : 'Local'} />
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.info}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">
                {FORMAT_LABEL[format]} · terminada en {data.number.slice(-4)}
              </AppText>
              <AppText variant="caption" tone="muted">
                {card.network}
              </AppText>
            </View>
            <View style={[styles.status, off && styles.statusOff]}>
              <AppText variant="caption" tone={off ? 'muted' : 'inverse'}>
                {off ? (isBeli ? 'Congelada' : 'Pausada') : 'Activa'}
              </AppText>
            </View>
          </View>
          <AppText tone="muted">{format === 'fisica' ? 'La tarjeta de plástico para pagar en comercios y sacar plata del cajero.' : card.description}</AppText>
          <AppText variant="caption" tone="mint">
            {balance}
          </AppText>
        </View>

        <View style={styles.actions}>
          {actions.map((a) => (
            <Pressable key={a.label} onPress={a.onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={a.label} style={styles.action}>
              {({ pressed }) => (
                <>
                  <View style={[styles.actionCircle, pressed && styles.actionPressed]}>{a.icon}</View>
                  <AppText variant="caption" tone="muted">
                    {a.label}
                  </AppText>
                </>
              )}
            </Pressable>
          ))}
        </View>

        <View style={styles.box}>
          <AppText variant="bodyStrong">Beneficios</AppText>
          {card.benefits.map((b) => (
            <View key={b} style={styles.benefit}>
              <View style={styles.dot} />
              <AppText style={styles.flex}>{b}</AppText>
            </View>
          ))}
        </View>
      </Screen>

      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        <AppText variant="title">{sheet === 'pin' ? 'PIN de tu tarjeta física' : `${card.name} · ${FORMAT_LABEL[format]}`}</AppText>
        {sheet === 'pin' ? (
          <AppText style={styles.pin} accessibilityLabel={`PIN ${data.pin?.split('').join(' ')}`}>
            {data.pin}
          </AppText>
        ) : (
          <View style={styles.data}>
            <DataRow label="Número" value={data.number} />
            <DataRow label="Titular" value={(session?.name ?? 'Anto').toUpperCase()} />
            <View style={styles.pair}>
              <DataRow label="Vence" value={data.expiry} />
              <DataRow label="Código de seguridad" value={data.cvv} />
            </View>
          </View>
        )}
        <AppText variant="caption" tone="dim">
          Datos de ejemplo de la demo. No los compartas con nadie.
        </AppText>
      </Sheet>
      {toast.node}
    </View>
  );
}

function PauseGlyph({ paused }: { paused: boolean }) {
  return paused ? (
    <View style={styles.play} />
  ) : (
    <View style={styles.pause}>
      <View style={styles.pauseBar} />
      <View style={styles.pauseBar} />
    </View>
  );
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.dataRow}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" selectable>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1, minWidth: 0 },
  title: { marginTop: spacing.md, marginBottom: spacing.md },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  onlyPill: { alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong },
  stage: { marginVertical: spacing.lg },
  info: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  status: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.mint },
  statusOff: { backgroundColor: colors.surfaceRaised },
  actions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.lg },
  action: { alignItems: 'center', gap: spacing.xs, minWidth: 88 },
  actionCircle: { width: sizes.action - 8, height: sizes.action - 8, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  actionPressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: motion.pressScale }] },
  pause: { flexDirection: 'row', gap: 4 },
  pauseBar: { width: 4, height: 16, borderRadius: 2, backgroundColor: colors.text },
  play: { width: 0, height: 0, marginLeft: 4, borderTopWidth: 9, borderBottomWidth: 9, borderLeftWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: colors.text },
  box: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, marginTop: spacing.lg },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  pin: { fontSize: 44, lineHeight: 52, letterSpacing: 16, color: colors.text, textAlign: 'center' },
  data: { gap: spacing.md },
  pair: { flexDirection: 'row', gap: spacing.xl },
  dataRow: { gap: 2 },
});
