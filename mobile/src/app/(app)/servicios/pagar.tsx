import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, spacing } from '@/theme/tokens';

/** Pagar servicios: luz, gas, internet, celular y expensas, con tus pesos. */
export default function PagarServicios() {
  const toast = useToast();
  const { world } = useBeli();
  const [paying, setPaying] = useState<string | null>(null);

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  const pay = async (billId: string, name: string, amount: number) => {
    const auth = await authenticate(`Pagar ${name} ($ ${formatNumber(amount, 0)})`);
    if (!auth.ok) return;
    setPaying(billId);
    try {
      await beli.payBill(billId);
      toast.show(`Pagaste ${name}. Quedó en tus movimientos.`);
    } catch {
      toast.show('No alcanzan los pesos o no pude pagarlo. Probá de nuevo.');
    } finally {
      setPaying(null);
    }
  };

  const bills = world?.bills ?? [];
  const pending = bills.filter((b) => !b.paidThisMonth);

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">Pagar servicios</AppText>
          <AppText tone="muted">
            {pending.length ? `Tenés ${pending.length} por pagar este mes` : 'Estás al día con todo'} · tenés $ {formatNumber(world?.balances.ARS ?? 0, 0)}
          </AppText>
        </View>

        <View style={styles.list}>
          {bills.map((b) => (
            <View key={b.id} style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{b.name}</AppText>
                <AppText variant="caption" tone="muted">
                  {b.provider} · vence el {b.dueDay}
                  {b.previousAmount ? ` · antes $ ${formatNumber(b.previousAmount, 0)}` : ''}
                </AppText>
              </View>
              <View style={styles.right}>
                <AppText variant="bodyStrong">$ {formatNumber(b.amount.amount, 0)}</AppText>
                {b.paidThisMonth ? (
                  <AppText variant="caption" tone="mint">
                    Pagado
                  </AppText>
                ) : (
                  <View style={styles.payBtn}>
                    <Button label="Pagar" variant="violet" onPress={() => pay(b.id, b.name, b.amount.amount)} loading={paying === b.id} disabled={!!paying} />
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.tip}>
          <AppText variant="caption" tone="muted">
            Con tu plan activo, Beli puede pagarlos sola cuando vencen, dentro de tus reglas, y te avisa si alguno sube.
          </AppText>
        </View>
      </Screen>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  right: { alignItems: 'flex-end', gap: spacing.xxs },
  payBtn: { width: 104 },
  tip: { marginTop: spacing.lg, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
});
