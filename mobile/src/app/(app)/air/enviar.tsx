import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AirGlow, AirRadar, HowButton, HowSheet } from '@/components/air/AirParts';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

/** La solicitud que "encuentra" la demo al acercar los celulares. */
const REQUEST = { name: 'Lucía Fernández', tag: '$lu.fernandez', amount: 12000, concept: 'Pizza del viernes' };

/** Cuándo aparece la ayuda si no encuentra nada, y cuándo lo encuentra (demo). */
const HINT_AFTER = 5000;
const FOUND_AFTER = 10000;

type Step = 'permission' | 'searching' | 'found' | 'done';

/**
 * Belo Air · Enviar dinero: pide la ubicación, busca el celular de quien solicita la plata con el brillo arriba
 * de la pantalla y, cuando lo encuentra, muestra el monto para confirmar con Face ID.
 */
export default function AirEnviar() {
  const router = useRouter();
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  const [step, setStep] = useState<Step>('permission');
  const [hint, setHint] = useState(false);
  const [how, setHow] = useState(false);
  const [sending, setSending] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const search = () => {
    setStep('searching');
    setHint(false);
    timers.current.push(setTimeout(() => setHint(true), HINT_AFTER));
    timers.current.push(setTimeout(() => setStep('found'), FOUND_AFTER));
  };

  const cancel = () => {
    timers.current.forEach(clearTimeout);
    router.back();
  };

  const have = world?.balances.ARS ?? 0;
  const enough = have >= REQUEST.amount;

  const confirm = async () => {
    const auth = await authenticate(`Enviar $ ${formatNumber(REQUEST.amount, 0)} a ${REQUEST.name}`);
    if (!auth.ok) {
      if (auth.reason !== 'cancelled') toast.show('No pude confirmar con Face ID.');
      return;
    }
    setSending(true);
    try {
      await beli.send({ currency: 'ARS', amount: REQUEST.amount, to: REQUEST.name, via: 'Belo Air', destination: REQUEST.tag });
      setStep('done');
    } catch {
      toast.show('No pude hacer el envío. Probá de nuevo.');
    } finally {
      setSending(false);
    }
  };

  // Permiso de ubicación (en el teléfono sería el aviso del sistema).
  if (step === 'permission') {
    return (
      <View style={styles.root}>
        <Screen>
          <BackButton fallback="/inicio" />
          <View style={styles.permission}>
            <View style={styles.alert} accessibilityRole="alert">
              <AppText variant="bodyStrong" align="center">
                ¿Permitir que belo use tu ubicación?
              </AppText>
              <AppText variant="caption" tone="muted" align="center">
                Belo Air la usa solo para encontrar celulares cerca mientras esta pantalla está abierta.
              </AppText>
              <View style={styles.alertActions}>
                <Button label="Permitir mientras uso la app" onPress={search} />
                <Button variant="link" label="No permitir" onPress={() => router.back()} />
              </View>
            </View>
          </View>
        </Screen>
      </View>
    );
  }

  const found = step === 'found' || step === 'done';

  return (
    <View style={styles.root}>
      <Screen
        footer={
          step === 'found' ? (
            <View style={styles.footer}>
              <Button variant="violet" label={`Enviar $ ${formatNumber(REQUEST.amount, 0)}`} onPress={confirm} loading={sending} disabled={!enough} accessibilityHint="Se confirma con Face ID" />
              <Button variant="link" label="Cancelar" onPress={cancel} />
            </View>
          ) : step === 'done' ? (
            <Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} />
          ) : (
            <Button variant="secondary" label="Cancelar" onPress={cancel} />
          )
        }>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <HowButton onPress={() => setHow(true)} />
        </View>

        <View style={styles.hero}>
          <AirRadar found={found} />
          {step === 'searching' ? (
            <>
              <AppText variant="title" align="center">
                Acercá tu celular al de quien te solicita dinero
              </AppText>
              <AppText tone="muted" align="center">
                Cuando lo encuentre, revisás el monto y confirmás el envío
              </AppText>
            </>
          ) : step === 'found' ? (
            <AppText variant="title" align="center">
              ¡Lo encontré!
            </AppText>
          ) : (
            <AppText variant="title" align="center">
              ¡Listo! Le enviaste $ {formatNumber(REQUEST.amount, 0)} a {REQUEST.name}
            </AppText>
          )}
        </View>

        {step === 'searching' && hint ? (
          <Animated.View entering={FadeIn.duration(motion.base)} style={styles.hint}>
            <AppText variant="bodyStrong">Todavía nada</AppText>
            <AppText variant="caption" tone="muted">
              Confirmá que la otra persona esté esperando el envío y acercá más el celular.
            </AppText>
          </Animated.View>
        ) : null}

        {step === 'found' ? (
          <Animated.View entering={FadeIn.duration(motion.base)} style={styles.request}>
            <AppText variant="caption" tone="muted">
              {REQUEST.name} ({REQUEST.tag}) te solicita
            </AppText>
            <AppText variant="display">$ {formatNumber(REQUEST.amount, 0)}</AppText>
            <AppText variant="caption" tone="muted">
              {REQUEST.concept} · llega al instante
            </AppText>
            {!enough ? (
              <AppText variant="caption" tone="danger">
                No te alcanza: tenés $ {formatNumber(have, 0)} en pesos.
              </AppText>
            ) : null}
          </Animated.View>
        ) : null}
      </Screen>
      <AirGlow found={found} />
      <HowSheet open={how} onClose={() => setHow(false)} />
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  hint: { gap: spacing.xxs, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.amber },
  request: { alignItems: 'center', gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.mint },
  footer: { gap: spacing.xs },
  permission: { flex: 1, justifyContent: 'center', paddingTop: spacing.xxl * 2 },
  alert: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceRaised },
  alertActions: { gap: spacing.xs, marginTop: spacing.sm },
});
