import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import type { BeliEvent } from '@/data/beli-types';
import { beli, useBeli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

const ITEMS = ['Tu perfil', 'Seguridad y Face ID', 'Lo que Beli sabe de vos', 'Permisos de agentes'];

/** Lo que "pasa" en la cuenta durante la demo. Con el MCP real llegaría solo (alertas proactivas). */
const DEMO_EVENTS: { label: string; event: BeliEvent; needsPlan?: boolean }[] = [
  { label: 'Llega un cobro de USD 1.500 (Acme Inc.)', event: { type: 'income', amountUsd: 1500, payer: 'Acme Inc.' } },
  { label: 'Baja el precio de la licuadora', event: { type: 'price_drop', productId: 'prd_licuadora', newPriceUsd: 99 } },
  { label: 'Sube el internet 18%', event: { type: 'bill_increase', billId: 'bill_internet', newAmountArs: 37800 } },
  { label: 'Vencen las expensas', event: { type: 'bill_due', billId: 'bill_expensas' }, needsPlan: true },
];

export default function Menu() {
  const { signOut } = useSession();
  const router = useRouter();
  const { busy, world, engine } = useBeli();
  const [running, setRunning] = useState<string | null>(null);
  const toast = useToast(sizes.nav + spacing.lg);
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  const fire = async (label: string, event: BeliEvent) => {
    setRunning(label);
    try {
      await beli.event(event);
      router.replace('/inicio');
    } catch {
      toast.show('Beli no pudo responder. ¿Está prendido el backend?');
    } finally {
      setRunning(null);
    }
  };

  const reset = async () => {
    setRunning('reset');
    try {
      await beli.reset();
      router.replace('/novedad');
    } catch {
      toast.show('No pude reiniciar la demo.');
    } finally {
      setRunning(null);
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppText variant="title">Menú</AppText>
          <View style={styles.list}>
            {ITEMS.map((it) => (
              <Pressable
                key={it}
                onPress={() => soon(it)}
                accessibilityRole="button"
                accessibilityLabel={it}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfacePressed }]}>
                <AppText>{it}</AppText>
                <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
          <View style={styles.demo}>
            <AppText variant="bodyStrong">Demo para el jurado</AppText>
            <AppText variant="caption" tone="muted">
              Simula lo que pasa en la cuenta. Beli reacciona {engine === 'claude' ? 'con IA' : 'en modo demo (sin IA)'}.
              {world?.plan.status !== 'active' ? ' Primero activá tu plan para ver cómo reparte un cobro.' : ''}
            </AppText>
            {DEMO_EVENTS.map((d) => (
              <Button
                key={d.label}
                variant="secondary"
                label={d.label}
                onPress={() => fire(d.label, d.event)}
                loading={running === d.label}
                disabled={busy || !!running || (d.needsPlan && world?.plan.status !== 'active')}
              />
            ))}
            <Button variant="link" label="Reiniciar demo" onPress={reset} loading={running === 'reset'} disabled={!!running} />
          </View>
          <Button variant="link" label="Cerrar sesión" onPress={signOut} />
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="menu" onUnavailable={soon} onQr={() => soon('Pagar con QR')} />
      </View>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: sizes.nav + sizes.qr, gap: spacing.lg },
  demo: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: sizes.button,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
