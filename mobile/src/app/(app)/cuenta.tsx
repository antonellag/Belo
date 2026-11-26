import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { getBeliDiagnosis } from '@/data/account';
import type { BeliDiagnosis, MonthlyIncome } from '@/data/types';
import { formatNumber } from '@/lib/format';
import { colors, fonts, motion, radius, sizes, spacing } from '@/theme/tokens';

type Data = { diagnosis: BeliDiagnosis };

/**
 * Tu cuenta: el plan para ordenar la plata. Muestra qué tan bien te conoce Beli, lo que falta saber
 * y lo que encontró, para que tenga todo lo necesario y empiece a administrar con un buen plan de base.
 */
export default function Cuenta() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  // El aviso aparece arriba del botón fijo de abajo.
  const toast = useToast(sizes.button + spacing.md);
  const pending = data?.diagnosis.tasks.filter((t) => !t.done) ?? [];
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  const fetchAll = () =>
    getBeliDiagnosis()
      .then((diagnosis) => setData({ diagnosis }))
      .catch(() => setError(true));

  const retry = () => {
    setError(false);
    fetchAll();
  };

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <View style={styles.root}>
      <Screen
        footer={
          data ? (
            <Button
              label="Armar plan"
              onPress={() => router.push('/plan')}
              accessibilityHint="Beli arma tu plan de base con lo que sabe de tu plata"
            />
          ) : undefined
        }>
        <View style={styles.header}>
          <BackButton fallback="/inicio" />
          <AppText variant="title">Tu cuenta</AppText>
        </View>

        {error ? (
          <Button variant="link" label="No pude cargar tu cuenta. Reintentar" onPress={retry} />
        ) : !data ? (
          <ActivityIndicator color={colors.mint} style={styles.loading} />
        ) : (
          <>
            <View style={[styles.card, styles.know]}>
              <KnownDonut pct={data.diagnosis.knownPct} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">Qué tan bien te conozco</AppText>
                <AppText variant="caption" tone="muted">
                  Cuanto más sé, mejores son mis consejos.
                </AppText>
              </View>
            </View>

            {pending.length > 0 ? (
              <>
                <AppText variant="bodyStrong" style={styles.sectionGap}>
                  Pendientes
                </AppText>
                <View style={styles.tasks}>
                  {pending.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => soon(t.label)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.label}. Suma ${t.gain}%`}
                      style={({ pressed }) => [styles.task, pressed && styles.pressed]}>
                      <View style={styles.taskIcon}>
                        <View style={styles.taskDot} />
                      </View>
                      <AppText style={styles.flex}>{t.label}</AppText>
                      <AppText variant="caption" style={styles.gain}>
                        +{t.gain}%
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}

            <View style={styles.sectionTitle}>
              <AppText variant="bodyStrong">Lo que encontré</AppText>
              <AppText variant="caption" tone="dim">
                {data.diagnosis.period}
              </AppText>
            </View>
            <View style={styles.card}>
              <IncomeChart months={data.diagnosis.incomeUsd} spendUsd={data.diagnosis.spendUsd} />
            </View>
            {data.diagnosis.findings.map((f) => (
              <View key={f.id} style={[styles.card, styles.finding]}>
                <AppText style={styles.figure}>{f.figure}</AppText>
                <AppText variant="caption" style={[styles.flex, styles.findingText]}>
                  {f.text}
                  {f.proposal ? <AppText variant="caption" style={styles.proposal}>{` ${f.proposal}`}</AppText> : null}
                </AppText>
              </View>
            ))}

          </>
        )}
      </Screen>
      {toast.node}
    </View>
  );
}

/** Anillo con el porcentaje de cuánto te conoce Beli. Es la animación protagonista de la pantalla: se llena al entrar. */
function KnownDonut({ pct }: { pct: number }) {
  const size = 64;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / motion.slow);
      setShown(pct * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pct]);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`Te conozco un ${pct}%`}>
      {/* Girado un cuarto para que el anillo arranque arriba. */}
      <Svg width={size} height={size} style={styles.donutStart}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfacePressed} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.mint}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(length * shown) / 100} ${length}`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText variant="bodyStrong">{pct}%</AppText>
      </View>
    </View>
  );
}

/** Barras de ingresos por mes en dólares, con una línea punteada en tu gasto mensual. Los meses que no cubren el doble del gasto van en ámbar. */
function IncomeChart({ months, spendUsd }: { months: MonthlyIncome[]; spendUsd: number }) {
  const W = 340;
  const H = 150;
  const top = 16;
  const bottom = 22;
  const barW = 26;
  const max = Math.max(...months.map((m) => m.usd)) * 1.1;
  const slot = W / months.length;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const label = { fontFamily: fonts.regular, fontSize: 10 };

  return (
    <View
      accessible
      accessibilityLabel={`Ingresos de ${months[0]?.month} a ${months[months.length - 1]?.month} en dólares: ${months
        .map((m) => `${m.month} ${formatNumber(m.usd, 0)}`)
        .join(', ')}. Tu gasto mensual es de ${formatNumber(spendUsd, 0)}.`}>
      <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
        {months.map((m, i) => {
          const x = i * slot + (slot - barW) / 2;
          return (
            <Rect key={m.month} x={x} y={y(m.usd)} width={barW} height={y(0) - y(m.usd)} rx={9} fill={m.usd < spendUsd * 2 ? colors.amber : colors.violet} />
          );
        })}
        {months.map((m, i) => {
          const cx = i * slot + slot / 2;
          return (
            <SvgText key={`v${m.month}`} x={cx} y={y(m.usd) - 5} textAnchor="middle" fill={colors.text} {...label} fontFamily={fonts.medium}>
              {formatNumber(m.usd, 0)}
            </SvgText>
          );
        })}
        {months.map((m, i) => (
          <SvgText key={`m${m.month}`} x={i * slot + slot / 2} y={H - 6} textAnchor="middle" fill={colors.textMuted} {...label}>
            {m.month}
          </SvgText>
        ))}
        <Line x1={0} x2={W} y1={y(spendUsd)} y2={y(spendUsd)} stroke={colors.mint} strokeWidth={1.5} strokeDasharray="4 4" />
        <SvgText x={W - 2} y={y(spendUsd) - 5} textAnchor="end" fill={colors.mint} {...label} fontFamily={fonts.medium}>
          {`Tu gasto: ${formatNumber(spendUsd, 0)}`}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: motion.pressScale }] },
  loading: { marginTop: spacing.xl },
  donutStart: { transform: [{ rotate: '-90deg' }] },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  know: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tasks: { gap: spacing.xs },
  sectionGap: { marginTop: spacing.xs },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  taskIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfacePressed },
  taskDot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.textMuted },
  gain: { color: colors.mint },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.xs },
  finding: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  figure: { fontFamily: fonts.medium, fontSize: 22, lineHeight: 24, letterSpacing: -0.5, color: colors.text, minWidth: 72 },
  findingText: { color: colors.textMuted },
  proposal: { color: colors.text, fontFamily: fonts.medium },
});
