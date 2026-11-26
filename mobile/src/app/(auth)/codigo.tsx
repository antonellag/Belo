import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { Screen } from '@/components/ui/Screen';
import { DEMO_CODE, requestEmailCode, verifyEmailCode } from '@/data/auth';
import { AuthError } from '@/data/types';
import { useSession } from '@/state/session';
import { colors, spacing } from '@/theme/tokens';

export default function Codigo() {
  const router = useRouter();
  const { email = '', resendIn = '30' } = useLocalSearchParams<{ email?: string; resendIn?: string }>();
  const { setPending } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [wait, setWait] = useState(Number(resendIn) || 30);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  /** Se valida apenas se completan los 6 dígitos. */
  const onChangeCode = async (next: string) => {
    setCode(next);
    if (next.length !== 6 || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      const session = await verifyEmailCode(email, next);
      setPending(session);
      router.replace('/face-id');
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'No pudimos validar el código. Probá de nuevo.');
      setCode('');
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    setError(null);
    const res = await requestEmailCode(email);
    setWait(res.resendIn);
  };

  return (
    <Screen
      footer={
        wait > 0 ? (
          <AppText variant="caption" tone="dim" align="center">
            Podés pedir otro código en 0:{String(wait).padStart(2, '0')}
          </AppText>
        ) : (
          <Button variant="link" label="Mandarme otro código" onPress={resend} />
        )
      }>
      <BackButton />
      <View style={styles.head}>
        <AppText variant="title">Revisá tu mail</AppText>
        <AppText tone="muted">
          Escribí el código de 6 dígitos que mandamos a <AppText tone="default">{email}</AppText>.
        </AppText>
      </View>
      <CodeInput value={code} onChange={onChangeCode} error={!!error} />
      {verifying ? <ActivityIndicator color={colors.mint} /> : null}
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
      <AppText variant="caption" tone="dim">
        Versión de prueba: el código es {DEMO_CODE}.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs, paddingTop: spacing.md, paddingBottom: spacing.xs },
});
