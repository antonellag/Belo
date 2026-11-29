import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { requestEmailCode, signInWithProvider } from '@/data/auth';
import { AuthError } from '@/data/types';
import { useSession } from '@/state/session';
import { spacing } from '@/theme/tokens';

const PROVIDER_NAME = { google: 'Google', apple: 'Apple' } as const;

/**
 * El mail de la persona. Con email, después va el código. Con Google o Apple (en la demo no nos
 * conectamos con ellos), se pide el mail de esa cuenta y se sigue directo al nombre.
 */
export default function Email() {
  const router = useRouter();
  const { via } = useLocalSearchParams<{ via?: string }>();
  const provider = via === 'google' || via === 'apple' ? via : null;
  const { setPending } = useSession();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(undefined);
    setLoading(true);
    try {
      if (provider) {
        setPending(await signInWithProvider(provider, email));
        router.push('/nombre');
        return;
      }
      const res = await requestEmailCode(email);
      router.push({ pathname: '/codigo', params: { email: res.sentTo, resendIn: String(res.resendIn) } });
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'No pudimos seguir. Revisá tu conexión y probá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen footer={<Button label={provider ? 'Continuar' : 'Mandarme el código'} onPress={submit} loading={loading} disabled={!email.trim()} />}>
      <BackButton />
      <View style={styles.head}>
        <AppText variant="title">{provider ? `Tu cuenta de ${PROVIDER_NAME[provider]}` : '¿Cuál es tu email?'}</AppText>
        <AppText tone="muted">
          {provider
            ? `Escribí el mail de tu cuenta de ${PROVIDER_NAME[provider]}. Con eso armamos tu demo; el mail queda solo en tu teléfono.`
            : 'Te mandamos un código para entrar. Sin contraseñas.'}
        </AppText>
      </View>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="nombre@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType={provider ? 'next' : 'send'}
        onSubmitEditing={submit}
        autoFocus
        error={error}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs, paddingTop: spacing.md, paddingBottom: spacing.xs },
});
