import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

/** Si Beli todavía no sabe la categoría, la demo muestra la D (valores simulados, no oficiales). */
const DEFAULT = { category: 'D', monthlyFeeArs: 82000, annualCapArs: 30000000, billedLast12Ars: 25600000 };

/** ARCA: la cuota del monotributo y cuánto falta para el tope de la categoría. */
export default function Arca() {
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const router = useRouter();

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  const mono = world?.profile.monotributo || null;
  const m = mono ?? DEFAULT;
  // Sin categoría no hay tope que mostrar: no se inventa lo facturado.
  const usedPct = mono ? Math.min(100, (m.billedLast12Ars / m.annualCapArs) * 100) : 0;
  const taxes = world?.pockets.find((p) => p.category === 'taxes');
  const paidThisMonth = paid || !!mono?.paidThisMonth;

  // Beli revisa el monotributo: paga la cuota desde Impuestos (dentro de tus reglas) y vigila el tope.
  const askBeli = () => {
    beli.event({ type: 'monotributo_due' }).catch(() => toast.show('Beli no está disponible ahora.'));
    router.push('/beli');
  };

  const pay = async () => {
    const auth = await authenticate(`Pagar la cuota del monotributo ($ ${formatNumber(m.monthlyFeeArs, 0)})`);
    if (!auth.ok) return;
    setPaying(true);
    try {
      await beli.send({ currency: 'ARS', amount: m.monthlyFeeArs, to: 'ARCA · Monotributo', via: 'ARCA', destination: `VEP categoría ${m.category}` });
      setPaid(true);
      toast.show('Pagaste la cuota del monotributo. Quedó en tus movimientos.');
    } catch {
      toast.show('No alcanzan los pesos o no pude pagarlo. Probá de nuevo.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label={paidThisMonth ? 'Cuota pagada' : `Pagar $ ${formatNumber(m.monthlyFeeArs, 0)}`} onPress={pay} loading={paying} disabled={paidThisMonth} />}>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">ARCA</AppText>
          <AppText tone="muted">Monotributo e impuestos</AppText>
        </View>

        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            Cuota de este mes · categoría {m.category}
          </AppText>
          <AppText variant="display">$ {formatNumber(m.monthlyFeeArs, 0)}</AppText>
          <AppText variant="caption" tone="muted">
            Incluye jubilación y obra social. Vence el 20.
          </AppText>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Tope de tu categoría</AppText>
            <AppText variant="caption" tone={usedPct > 85 ? 'danger' : 'muted'}>
              {mono ? `${formatNumber(usedPct, 0)}%` : '—'}
            </AppText>
          </View>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${usedPct}%`, backgroundColor: usedPct > 85 ? colors.amber : colors.mint }]} />
          </View>
          <AppText variant="caption" tone="muted">
            {mono
              ? `Cobraste unos $ ${formatNumber(m.billedLast12Ars, 0)} en belo en 12 meses, de un tope de $ ${formatNumber(m.annualCapArs, 0)}. Es un estimado: tus facturas están en ARCA.${usedPct > 85 ? ' Beli te avisa cuando te acercás al tope.' : ''}`
              : 'Contale a Beli tu categoría y te muestro cuánto te falta para el tope.'}
          </AppText>
        </View>

        <View style={[styles.card, styles.beliCard]}>
          <View style={styles.beliHead}>
            <Beli size={36} color={(world?.profile.beliColor ?? 'violeta') as BeliColor} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Beli cuida tu monotributo</AppText>
              <AppText variant="caption" tone="muted">
                Paga la cuota desde tu apartado Impuestos, vigila el tope y te avisa antes de la recategorización.
              </AppText>
            </View>
          </View>
          <Button variant="secondary" label={mono ? 'Que Beli lo revise ahora' : 'Contale tu categoría a Beli'} onPress={mono ? askBeli : () => router.push('/beli')} />
        </View>

        {taxes ? (
          <View style={styles.tip}>
            <AppText variant="caption" tone="muted">
              Tenés USD {formatNumber(taxes.balanceUsd, 0)} separados para impuestos en tu plan.
            </AppText>
          </View>
        ) : null}
        {!mono ? (
          <AppText variant="caption" tone="dim" style={styles.note}>
            Beli todavía no sabe tu categoría: la demo muestra la D. Contáselo en la charla y se ajusta.
          </AppText>
        ) : null}
        <AppText variant="caption" tone="dim" style={styles.note}>
          Valores de ejemplo, no son los oficiales de ARCA. Beli no da asesoramiento impositivo.
        </AppText>
      </Screen>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  tip: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginTop: spacing.sm },
  note: { marginTop: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  beliCard: { borderWidth: 1, borderColor: colors.border },
  beliHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
