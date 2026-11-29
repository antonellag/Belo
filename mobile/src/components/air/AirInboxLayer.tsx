import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Beli } from '@/components/brand/Beli';
import { UserAvatar } from '@/components/brand/UserAvatar';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { authenticate } from '@/lib/biometrics';
import { kindLabel, meOf, type AirRequest } from '@/lib/airRelay';
import { airInbox, airMoney, useAirInbox } from '@/state/airInbox';
import { useSession } from '@/state/session';
import { colors, radius, spacing } from '@/theme/tokens';

/**
 * Belo Air en toda la app: arranca el buzón, muestra el pedido que te llegó para aprobar con Face ID
 * y un aviso arriba cuando se mueve plata (te llegó, salió, te rechazaron).
 */
export function AirInboxLayer() {
  const { session } = useSession();
  const { incoming, notice, me } = useAirInbox();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);

  useEffect(() => {
    if (session) airInbox.start(meOf(session));
    else airInbox.stop();
  }, [session]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => airInbox.clearNotice(), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const current: AirRequest | undefined = incoming.find((r) => r.status === 'pending' && r.to.tag === me?.tag && !skipped.includes(r.id));
  const pays = current && me ? current.payer === me.tag : false;

  const approve = async () => {
    if (!current) return;
    setBusy(true);
    setError(null);
    try {
      const auth = await authenticate(pays ? `Pagarle ${airMoney(current)} a ${current.from.name}` : `Aceptar ${airMoney(current)} de ${current.from.name}`);
      if (!auth.ok) {
        setError(auth.reason === 'cancelled' ? 'No se confirmó con Face ID.' : 'No pude confirmar con Face ID.');
        return;
      }
      await airInbox.approve(current);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No se pudo completar. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!current) return;
    setBusy(true);
    try {
      await airInbox.reject(current);
    } catch {
      setSkipped((s) => [...s, current.id]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {notice ? (
        <Animated.View entering={FadeInUp} exiting={FadeOutUp} style={[styles.notice, { top: insets.top + spacing.xs }]} pointerEvents="box-none">
          <Pressable onPress={() => airInbox.clearNotice()} style={styles.noticeCard} accessibilityRole="alert">
            <Beli size={28} mood="happy" />
            <AppText variant="caption" style={styles.flex}>
              {notice}
            </AppText>
          </Pressable>
        </Animated.View>
      ) : null}
      <Sheet open={!!current} onClose={() => current && setSkipped((s) => [...s, current.id])}>
        {current ? (
          <View style={styles.sheet}>
            <AppText variant="caption" tone="mint">
              Belo Air · {current.via === 'belotag' ? 'por belotag' : 'cerca tuyo'}
            </AppText>
            <View style={styles.who}>
              <UserAvatar size={48} label={`Foto de ${current.from.name}`} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">La Beli de {current.from.name}</AppText>
                <AppText variant="caption" tone="dim">
                  ${current.from.tag}
                </AppText>
              </View>
            </View>
            <AppText variant="title">
              {current.kind === 'charge' ? `Te pide ${airMoney(current)}` : current.kind === 'loan' ? `Te presta ${airMoney(current)}` : `Te manda ${airMoney(current)}`}
            </AppText>
            <AppText tone="muted">
              {current.purpose ? `Para ${current.purpose}. ` : ''}
              {pays
                ? `Si aprobás, sale de tu cuenta en ${current.currency === 'USD' ? 'dólares' : 'pesos'} y le llega al instante.`
                : current.kind === 'loan'
                  ? `Es un ${kindLabel(current)}, sin interés. Si aceptás, su Beli te lo manda ahora.`
                  : 'Si aceptás, te llega a tu cuenta al instante.'}
            </AppText>
            {error ? (
              <AppText variant="caption" tone="danger">
                {error}
              </AppText>
            ) : null}
            <Button label={busy ? 'Un momento…' : pays ? 'Pagar con Face ID' : 'Aceptar con Face ID'} onPress={approve} disabled={busy} />
            <Button label="Rechazar" variant="secondary" onPress={reject} disabled={busy} />
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  notice: { position: 'absolute', left: spacing.md, right: spacing.md, zIndex: 200 },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, paddingRight: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.mint },
  sheet: { gap: spacing.md },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
