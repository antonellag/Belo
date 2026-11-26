import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { CheckIcon, FaceIdIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { authenticate } from '@/lib/biometrics';
import { useSession } from '@/state/session';
import { colors, motion, radius, spacing } from '@/theme/tokens';

type Status = 'idle' | 'scanning' | 'done' | 'unavailable' | 'failed';

export default function FaceId() {
  const { pending, session, confirm } = useSession();
  const [status, setStatus] = useState<Status>('idle');
  const [simulated, setSimulated] = useState(false);
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = status === 'scanning' ? withRepeat(withTiming(0.55, { duration: motion.slow * 2, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(1);
  }, [status, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  useEffect(() => {
    if (status !== 'done') return;
    const t = setTimeout(() => confirm(true), 900);
    return () => clearTimeout(t);
  }, [status, confirm]);

  // Con la sesión confirmada, la navegación protegida lleva al inicio: acá no se redirige a ningún lado.
  if (session) return null;
  if (!pending) return <Redirect href="/iniciar-sesion" />;

  const activate = async () => {
    setStatus('scanning');
    const res = await authenticate('Activá Face ID para entrar a belo');
    if (res.ok) {
      setSimulated(res.simulated);
      setStatus('done');
    } else setStatus(res.reason === 'unavailable' ? 'unavailable' : res.reason === 'failed' ? 'failed' : 'idle');
  };

  const done = status === 'done';

  return (
    <Screen
      scroll={false}
      footer={
        done ? null : (
          <>
            <Button label={status === 'failed' ? 'Probar de nuevo' : 'Activar Face ID'} onPress={activate} loading={status === 'scanning'} />
            <Button variant="link" label="Ahora no" onPress={() => confirm(false)} disabled={status === 'scanning'} />
          </>
        )
      }>
      <View style={styles.center}>
        <Animated.View style={[styles.badge, done && styles.badgeDone, pulseStyle]}>
          {done ? <CheckIcon size={56} /> : <FaceIdIcon size={72} />}
        </Animated.View>
        <AppText variant="title" align="center">
          {done ? `Listo, ${pending.name}` : 'Entrá con tu cara'}
        </AppText>
        <AppText tone="muted" align="center" accessibilityLiveRegion="polite">
          {status === 'unavailable'
            ? 'Tu teléfono no tiene Face ID configurado. Podés activarlo después desde tu perfil.'
            : status === 'failed'
              ? 'No te reconocimos. Probá de nuevo con buena luz.'
              : done
                ? 'Face ID quedó activado.'
                : 'Activá Face ID para entrar más rápido y aprobar lo que Beli te proponga.'}
        </AppText>
        {simulated || status === 'idle' ? (
          <AppText variant="caption" tone="dim" align="center">
            En la versión de prueba, Face ID se simula.
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  badge: {
    width: 140,
    height: 140,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  badgeDone: { backgroundColor: colors.mint, borderColor: colors.mint },
});
