import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Beli } from '@/components/brand/Beli';
import { CardIcon, CarIcon, CheckIcon, DocIcon, LaptopIcon, PlusIcon, ShieldIcon, SparkIcon, SproutIcon, SunIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { NewGoalSheet } from '@/components/plan/NewGoalSheet';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { activatePlan, getPlanProposal } from '@/data/plan';
import { authenticate } from '@/lib/biometrics';
import type { PlanCategory, PlanItem, PlanProposal } from '@/data/types';
import { formatNumber } from '@/lib/format';
import { planHealth, planMonthlyUsd, type PlanHealth } from '@/lib/plan';
import { beli, useBeli } from '@/state/beli';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

const ICON: Record<PlanCategory, (color: string) => ReactNode> = {
  emergency: (c) => <ShieldIcon color={c} />,
  retirement: (c) => <SproutIcon color={c} />,
  taxes: (c) => <DocIcon color={c} />,
  laptop: (c) => <LaptopIcon color={c} />,
  trip: (c) => <SunIcon color={c} />,
  course: (c) => <SparkIcon color={c} />,
  car: (c) => <CarIcon color={c} />,
  home: (c) => <SparkIcon color={c} />,
  card: (c) => <CardIcon color={c} />,
  other: (c) => <SparkIcon color={c} />,
};

const HEALTH_COLOR: Record<PlanHealth['level'], string> = { ok: colors.mint, warn: colors.amber, risk: colors.danger };

/** Tu plan: la base y las metas que Beli va a administrar. Se prenden y apagan, y la salud del plan responde al instante. */
export default function Plan() {
  const router = useRouter();
  const [plan, setPlan] = useState<PlanProposal | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [activating, setActivating] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  // Con el plan activo, la pantalla muestra lo que pasa de verdad en tus apartados (lo mismo que la Alcancía).
  const active = world?.plan.status === 'active';
  const activeIds = new Set(world?.plan.selectedIds ?? []);
  const changed = active && (selected.size !== activeIds.size || [...selected].some((id) => !activeIds.has(id)));

  /** Detalle de cada parte del plan: con el plan activo, la plata real del apartado. */
  const liveDetail = (item: PlanItem) => {
    const pocket = active ? world?.pockets.find((p) => p.id === item.id) : undefined;
    if (!pocket) return `${item.detail} · USD ${formatNumber(item.monthlyUsd, 0)}/mes`;
    if (pocket.status === 'done') return 'Cumplida: ya la usaste';
    if (pocket.status === 'reached') return `¡Juntaste todo! USD ${formatNumber(pocket.balanceUsd, 0)} de USD ${formatNumber(pocket.targetUsd ?? 0, 0)}`;
    if (pocket.status === 'paused') return `Fuera de tu plan · tenés USD ${formatNumber(pocket.balanceUsd, 0)}`;
    const target = pocket.targetUsd ? ` de USD ${formatNumber(pocket.targetUsd, 0)}` : '';
    return `Tenés USD ${formatNumber(pocket.balanceUsd, 0)}${target} · USD ${formatNumber(item.monthlyUsd, 0)}/mes`;
  };

  const fetchPlan = () =>
    getPlanProposal()
      .then((p) => {
        setPlan(p);
        setSelected(new Set(p.selectedIds));
      })
      .catch(() => setError(true));

  const retry = () => {
    setError(false);
    fetchPlan();
  };

  useEffect(() => {
    fetchPlan();
  }, []);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const health = plan ? planHealth(plan, selected) : null;
  const monthly = plan ? planMonthlyUsd(plan, selected) : 0;
  const canActivate = !!health && health.level !== 'risk' && selected.size > 0 && (!active || changed);

  const activate = async () => {
    setActivating(true);
    // Activar el plan es firmar las reglas de Beli: se confirma con Face ID.
    const auth = await authenticate('Firmá las reglas de Beli');
    if (!auth.ok) {
      setActivating(false);
      toast.show(auth.reason === 'cancelled' ? 'No se confirmó con Face ID. Probá de nuevo.' : 'No pude confirmar con Face ID. Probá de nuevo.');
      return;
    }
    try {
      await activatePlan([...selected]);
      toast.show(active ? `Listo, guardé los cambios: separo USD ${formatNumber(monthly, 0)} por mes.` : `Listo. Cada vez que cobres separo USD ${formatNumber(monthly, 0)} por mes para tu base y tus metas.`);
      setTimeout(() => router.replace('/inicio'), 2200);
    } catch {
      toast.show('No pude activar el plan. Probá de nuevo.');
      setActivating(false);
    }
  };

  const renderItem = (item: PlanItem) => {
    const on = selected.has(item.id);
    return (
      <Pressable
        key={item.id}
        onPress={() => toggle(item.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`${item.name}. ${liveDetail(item)}`}
        style={({ pressed }) => [styles.item, on && styles.itemOn, pressed && styles.pressed]}>
        <View style={styles.itemIcon}>{ICON[item.category](on ? colors.text : colors.textMuted)}</View>
        <View style={styles.flex}>
          <View style={styles.itemTitle}>
            <AppText variant="bodyStrong">{item.name}</AppText>
            {item.recommended ? (
              <View style={styles.badge}>
                <AppText variant="caption" style={styles.badgeText}>
                  Recomendado
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="caption" tone="muted">
            {liveDetail(item)}
          </AppText>
        </View>
        <View style={[styles.check, on && styles.checkOn]}>{on ? <CheckIcon size={14} /> : null}</View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <Screen
        footer={
          plan ? (
            <Button
              label={!active ? 'Activar plan' : changed ? 'Guardar cambios' : 'Tu plan está activo'}
              onPress={activate}
              loading={activating}
              disabled={!canActivate || activating}
              accessibilityHint="Beli empieza a separar la plata de tu base y tus metas todos los meses"
            />
          ) : undefined
        }>
        <View style={styles.header}>
          <BackButton fallback="/inicio" />
          <AppText variant="title">Tu plan</AppText>
        </View>

        {error ? (
          <Button variant="link" label="No pude armar tu plan. Reintentar" onPress={retry} />
        ) : !plan || !health ? (
          <ActivityIndicator color={colors.mint} style={styles.loading} />
        ) : (
          <>
            <View style={[styles.card, styles.health]}>
              <Beli size={64} mood={health.level === 'ok' ? 'happy' : 'idle'} />
              <View style={[styles.flex, styles.healthBody]}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodyStrong">Salud del plan</AppText>
                  <AppText variant="bodyStrong" style={{ color: HEALTH_COLOR[health.level] }}>
                    {health.label}
                  </AppText>
                </View>
                <HealthMeter pct={health.meterPct} color={HEALTH_COLOR[health.level]} />
              </View>
            </View>
            <View style={[styles.hint, { borderColor: HEALTH_COLOR[health.level] }]} accessibilityLiveRegion="polite">
              <AppText variant="caption">{health.message}</AppText>
            </View>

            <SectionTitle title="Tu base" note="siempre, sin fecha" />
            <View style={styles.list}>{plan.items.filter((i) => i.kind === 'base').map(renderItem)}</View>

            <SectionTitle title="Tus metas" note="con monto y fecha" />
            <View style={styles.list}>
              {plan.items.filter((i) => i.kind === 'goal').map(renderItem)}
              <Pressable
                onPress={() => setGoalOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Nueva meta"
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <View style={styles.itemIcon}>
                  <PlusIcon color={colors.textMuted} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">Nueva meta</AppText>
                  <AppText variant="caption" tone="muted">
                    El monto y si juntás de a poco o para una fecha
                  </AppText>
                </View>
              </Pressable>
            </View>

            <AppText variant="caption" tone="dim">
              Sin límite de metas. Te aviso si el plan deja de ser posible.
            </AppText>
          </>
        )}
      </Screen>
      <NewGoalSheet
        open={goalOpen}
        today={world?.today ?? new Date().toISOString().slice(0, 10)}
        onClose={() => setGoalOpen(false)}
        onSave={async (g) => {
          await beli.decide({ type: 'add_goal', name: g.name, targetUsd: g.targetUsd, dueDate: g.dueDate, monthlyUsd: g.monthlyUsd, productQuery: g.name });
          // La meta entra al plan elegida; lo que ya tenías marcado queda igual.
          const p = await getPlanProposal();
          setPlan(p);
          setSelected((prev) => new Set([...prev, ...p.selectedIds.filter((id) => !plan?.items.some((i) => i.id === id))]));
          setGoalOpen(false);
          toast.show(`Anoté «${g.name}». Revisá cómo queda el plan.`);
        }}
      />
      {toast.node}
    </View>
  );
}

function SectionTitle({ title, note }: { title: string; note: string }) {
  return (
    <View style={styles.sectionTitle}>
      <AppText variant="bodyStrong">{title}</AppText>
      <AppText variant="caption" tone="dim">
        {note}
      </AppText>
    </View>
  );
}

/** Barra de salud del plan. Es la animación protagonista: se mueve cuando prendés o apagás algo. */
function HealthMeter({ pct, color }: { pct: number; color: string }) {
  const width = useSharedValue(pct);
  useEffect(() => {
    width.value = withTiming(pct, { duration: motion.base });
  }, [pct, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return (
    <View style={styles.meter} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <Animated.View style={[styles.meterFill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  pressed: { transform: [{ scale: motion.pressScale }] },
  loading: { marginTop: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  health: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  healthBody: { gap: spacing.xs },
  meter: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: radius.pill },
  hint: { borderLeftWidth: 3, paddingLeft: spacing.sm, paddingVertical: spacing.xxs },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.xs },
  list: { gap: spacing.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemOn: { borderColor: colors.borderStrong, backgroundColor: colors.surfaceRaised },
  itemIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfacePressed },
  itemTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  badge: { paddingHorizontal: spacing.xs, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.mintSoft },
  badgeText: { color: colors.mint, fontSize: 11 },
  check: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.mint, borderColor: colors.mint },
});
