import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BeloLogo } from '@/components/brand/BeloLogo';
import { AppleIcon, GoogleIcon, MailIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Divider } from '@/components/ui/Divider';
import { Screen } from '@/components/ui/Screen';
import { signInWithProvider } from '@/data/auth';
import { useSession } from '@/state/session';
import { colors, motion, spacing } from '@/theme/tokens';

type Provider = 'google' | 'apple';

/** Diseño de Figma de Anto: degradado violeta, logo, Google, Apple y email. */
export default function IniciarSesion() {
  const router = useRouter();
  const { modo } = useLocalSearchParams<{ modo?: string }>();
  const crear = modo === 'crear';
  const { setPending } = useSession();
  const [loading, setLoading] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const withProvider = async (p: Provider) => {
    setError(null);
    setLoading(p);
    try {
      const session = await signInWithProvider(p);
      setPending(session);
      router.push('/face-id');
    } catch {
      setError('No pudimos conectar con tu cuenta. Probá de nuevo o entrá con tu email.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <Screen
      background={<LinearGradient colors={[colors.violet, colors.bg]} locations={[0, 0.42]} style={StyleSheet.absoluteFill} pointerEvents="none" />}>
      <Animated.View entering={FadeIn.duration(motion.slow)} style={styles.head}>
        <View style={styles.logo}>
          <BeloLogo />
        </View>
        <AppText variant="title" align="center">
          {crear ? 'Creá tu cuenta' : 'Iniciar sesión'}
        </AppText>
        <AppText tone="muted" align="center">
          {crear ? 'Elegí cómo querés crear tu cuenta. Es gratis y lleva un minuto.' : 'Nos alegra volver a verte. Elegí cómo querés ingresar a tu cuenta.'}
        </AppText>
      </Animated.View>

      <View style={styles.options}>
        <Button variant="secondary" label="Continuar con Google" icon={<GoogleIcon />} loading={loading === 'google'} disabled={!!loading} onPress={() => withProvider('google')} />
        <Button variant="secondary" label="Continuar con Apple" icon={<AppleIcon />} loading={loading === 'apple'} disabled={!!loading} onPress={() => withProvider('apple')} />
        <Divider label="o" />
        <Button variant="violet" label="Continuar con email" icon={<MailIcon />} disabled={!!loading} onPress={() => router.push('/email')} />
        <View style={styles.help}>
          <AppText variant="caption" tone="muted">
            ¿Necesitás ayuda?
          </AppText>
          <AppText variant="caption" tone="mint" accessibilityRole="link" onPress={() => router.push('/ayuda')}>
            Tocá acá
          </AppText>
        </View>
        {error ? (
          <AppText variant="caption" tone="danger" align="center" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xxl },
  logo: { marginBottom: spacing.xxl },
  options: { gap: spacing.sm, paddingTop: spacing.xxl + spacing.md },
  help: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xxs, paddingTop: spacing.xs },
});
