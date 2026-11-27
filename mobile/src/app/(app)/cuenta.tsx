import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlcanciaTab } from '@/components/cuenta/AlcanciaTab';
import { CuentaTab, type AccountCcy } from '@/components/cuenta/CuentaTab';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { getBeliDiagnosis } from '@/data/account';
import type { BeliDiagnosis } from '@/data/types';
import { ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, spacing } from '@/theme/tokens';

type Tab = 'cuenta' | 'alcancia';
const TABS: { id: Tab; label: string }[] = [
  { id: 'cuenta', label: 'Cuenta' },
  { id: 'alcancia', label: 'Alcancía' },
];

/**
 * Tu cuenta: todo lo que tenés y lo que pasó con tu plata, hecho por vos o por Beli.
 * Cuenta (pesos o dólares: saldo, atajos, cotización, movimientos y análisis) y
 * Alcancía (el plan de Beli: objetivos, reservas e inversiones).
 * Se puede abrir en una pestaña o moneda: /cuenta?tab=alcancia, /cuenta?moneda=USD.
 */
export default function Cuenta() {
  const params = useLocalSearchParams<{ tab?: string; moneda?: string }>();
  const { world } = useBeli();
  const [tab, setTab] = useState<Tab>(params.tab === 'alcancia' ? 'alcancia' : 'cuenta');
  const [ccy, setCcy] = useState<AccountCcy>(params.moneda === 'USD' ? 'USD' : 'ARS');
  const [diagnosis, setDiagnosis] = useState<BeliDiagnosis | null>(null);
  const [error, setError] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const fetchAll = () =>
    ensureWorld()
      .then(() => getBeliDiagnosis().then(setDiagnosis).catch(() => undefined))
      .catch(() => setError(true));
  const retry = () => {
    setError(false);
    fetchAll();
  };
  useEffect(() => {
    fetchAll();
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={styles.header}>
          <View style={styles.title}>
            <BackButton fallback="/inicio" />
            <AppText variant="title">Tu cuenta</AppText>
          </View>
          <View style={styles.tabs} accessibilityRole="tablist">
            {TABS.map((t) => (
              <Pressable key={t.id} onPress={() => go(t.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} style={[styles.tab, tab === t.id && styles.tabOn]}>
                <AppText variant="bodyStrong" tone={tab === t.id ? 'default' : 'muted'}>
                  {t.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
        <ScrollView ref={scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {error ? (
            <Button variant="link" label="No pude cargar tu cuenta. Reintentar" onPress={retry} />
          ) : !world ? (
            <ActivityIndicator color={colors.mint} style={styles.loading} />
          ) : tab === 'cuenta' ? (
            <CuentaTab world={world} diagnosis={diagnosis} ccy={ccy} onCcy={setCcy} onAlcancia={() => go('alcancia')} />
          ) : (
            <AlcanciaTab world={world} />
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  loading: { marginTop: spacing.xl },
});
