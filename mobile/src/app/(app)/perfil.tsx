import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronDownIcon, ChevronRightIcon } from '@/components/brand/Icons';
import { UserAvatar } from '@/components/brand/UserAvatar';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import type { BeliEvent } from '@/data/beli-types';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

/** Lo que "pasa" en la cuenta durante la demo. Con el MCP real llegaría solo (alertas proactivas). */
const DEMO_EVENTS: { label: string; event: BeliEvent; needsPlan?: boolean }[] = [
  { label: 'Llega un cobro de USD 1.500 (Acme Inc.)', event: { type: 'income', amountUsd: 1500, payer: 'Acme Inc.' } },
  { label: 'Baja el precio de la licuadora', event: { type: 'price_drop', productId: 'prd_licuadora', newPriceUsd: 99 } },
  { label: 'Sube el internet 18%', event: { type: 'bill_increase', billId: 'bill_internet', newAmountArs: 37800 } },
  { label: 'Vencen las expensas', event: { type: 'bill_due', billId: 'bill_expensas' }, needsPlan: true },
  { label: 'Llegan las suscripciones del mes', event: { type: 'subscriptions_due' }, needsPlan: true },
  { label: 'Vence el monotributo', event: { type: 'monotributo_due' }, needsPlan: true },
  { label: 'Empieza un mes nuevo (inversiones automáticas)', event: { type: 'month_start' }, needsPlan: true },
  { label: 'Resumen del domingo', event: { type: 'weekly_review' }, needsPlan: true },
  { label: 'Organizar Floripa con Lu (Brasil) y Cami (Colombia)', event: { type: 'shared_trip_start' }, needsPlan: false },
  { label: 'Volvieron de Floripa (cerrar cuentas)', event: { type: 'shared_trip_settle' }, needsPlan: false },
];

/** Tu perfil (se abre tocando tu foto en la home): cuenta, seguridad, lo que Beli sabe, permisos y la demo. */
export default function Perfil() {
  const { session, signOut } = useSession();
  const router = useRouter();
  const { busy, world, engine } = useBeli();
  const [running, setRunning] = useState<string | null>(null);
  const [facts, setFacts] = useState(false);
  const [perms, setPerms] = useState(false);
  const toast = useToast(sizes.button);
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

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

  const forget = async (factId: string) => {
    try {
      await beli.decide({ type: 'forget_fact', factId });
      toast.show('Listo, Beli se olvidó de eso.');
    } catch {
      toast.show('No pude borrarlo. Probá de nuevo.');
    }
  };

  const m = world?.mandate;
  const PERM_LABEL: Record<string, string> = {
    move_to_pocket: 'Ordenar tu plata en apartados',
    convert: 'Cambiar de moneda',
    pay_bill: 'Pagar servicios',
    pay_subscription: 'Pagar suscripciones',
    card_purchase: 'Comprar con la Beli Card',
    transfer_to_person: 'Mandarle plata a otra persona',
    cancel_subscription: 'Dar de baja suscripciones',
  };
  const PERM_VALUE: Record<string, string> = { auto: 'Sola, con límites', ask: 'Siempre pregunta', off: 'Apagado' };

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          {session?.avatar ? <Image source={session.avatar} style={styles.avatar} contentFit="cover" accessibilityLabel={`Foto de ${session.name}`} /> : <UserAvatar size={64} label={`Perfil de ${session?.name ?? ''}`} />}
          <View>
            <AppText variant="title">{session?.name}</AppText>
            <AppText tone="mint">{session?.handle}</AppText>
          </View>
        </View>

        <View style={styles.list}>
          <Row label="Tus datos" onPress={() => soon('Tus datos')} />
          <Row label="Seguridad y Face ID" onPress={() => soon('Seguridad y Face ID')} />
          <Row label="Lo que Beli sabe de vos" open={facts} onPress={() => setFacts((f) => !f)} />
          {facts ? (
            <View style={styles.panel}>
              {world?.profile.facts.length ? (
                world.profile.facts.map((f) => (
                  <View key={f.id} style={styles.fact}>
                    <AppText style={styles.flex}>{f.text}</AppText>
                    <Pressable onPress={() => forget(f.id)} accessibilityRole="button" accessibilityLabel={`Borrar: ${f.text}`} hitSlop={8}>
                      <AppText variant="caption" tone="danger">
                        Borrar
                      </AppText>
                    </Pressable>
                  </View>
                ))
              ) : (
                <AppText tone="muted">Todavía no le contaste nada. Lo que le cuentes aparece acá y lo podés borrar cuando quieras.</AppText>
              )}
            </View>
          ) : null}
          <Row label="Permisos de agentes" open={perms} onPress={() => setPerms((p) => !p)} />
          {perms && m ? (
            <View style={styles.panel}>
              <AppText variant="caption" tone="muted">
                {m.signed ? 'Firmaste las reglas de Beli.' : 'Todavía no firmaste las reglas: Beli te pregunta todo.'} Hasta USD {m.perOperationLimitUsd} por operación y USD {m.monthlyLimitUsd} por mes.
              </AppText>
              {Object.entries(m.permissions).map(([k, v]) => (
                <View key={k} style={styles.fact}>
                  <AppText style={styles.flex}>{PERM_LABEL[k] ?? k}</AppText>
                  <AppText variant="caption" tone={v === 'auto' ? 'mint' : 'muted'}>
                    {PERM_VALUE[v]}
                  </AppText>
                </View>
              ))}
              <View style={styles.fact}>
                <AppText style={styles.flex}>Claude (por el MCP de belo)</AppText>
                <AppText variant="caption" tone={world?.dataSource?.kind === 'belo' ? 'mint' : 'muted'}>
                  {world?.dataSource?.kind === 'belo' ? 'Conectado · solo lectura' : 'Sin conectar'}
                </AppText>
              </View>
            </View>
          ) : null}
        </View>

        {/* El interruptor de la fuente de datos (BELI_DATA_SOURCE en el servidor): cuenta simulada o la real de belo. */}
        <View style={styles.panel}>
          <View style={styles.fact}>
            <AppText variant="bodyStrong" style={styles.flex}>
              Datos de la cuenta
            </AppText>
            <AppText variant="caption" tone="mint">
              {world?.dataSource?.kind === 'belo' ? 'belo real · solo lectura' : 'Simulada (demo)'}
            </AppText>
          </View>
          <AppText variant="caption" tone="muted">
            {world?.dataSource?.note ??
              'La demo usa una cuenta de ejemplo para no mover plata real. Con el interruptor en belo, Beli lee tu cuenta real por el MCP de belo, solo con permisos de lectura.'}
          </AppText>
        </View>

        <View style={styles.demo}>
          <AppText variant="bodyStrong">Demo para el jurado</AppText>
          <AppText variant="caption" tone="muted">
            Simula lo que pasa en la cuenta. Beli reacciona {engine === 'claude' ? 'con IA' : 'en modo demo (sin IA)'}.
            {world?.plan.status !== 'active' ? ' Primero activá tu plan para ver cómo reparte un cobro.' : ''}
          </AppText>
          {DEMO_EVENTS.map((d) => (
            <Button key={d.label} variant="secondary" label={d.label} onPress={() => fire(d.label, d.event)} loading={running === d.label} disabled={busy || !!running || (d.needsPlan && world?.plan.status !== 'active')} />
          ))}
          <Button variant="link" label="Reiniciar demo" onPress={reset} loading={running === 'reset'} disabled={!!running} />
        </View>

        <Button variant="link" label="Cerrar sesión" onPress={signOut} />
      </Screen>
      {toast.node}
    </View>
  );
}

function Row({ label, onPress, open }: { label: string; onPress: () => void; open?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={open === undefined ? undefined : { expanded: open }} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfacePressed }]}>
      <AppText>{label}</AppText>
      {open ? <ChevronDownIcon size={sizes.icon} color={colors.textMuted} /> : <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md, marginBottom: spacing.lg },
  avatar: { width: 64, height: 64, borderRadius: radius.pill },
  list: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: sizes.button, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  panel: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  demo: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong, marginTop: spacing.lg, marginBottom: spacing.md },
});
