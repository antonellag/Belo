import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { requestEmailCode } from '@/data/auth';
import { AuthError } from '@/data/types';
import { spacing } from '@/theme/tokens';

export default function Email() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await requestEmailCode(email);
      router.push({ pathname: '/codigo', params: { email: res.sentTo, resendIn: String(res.resendIn) } });
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'No pudimos mandar el código. Revisá tu conexión y probá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen footer={<Button label="Mandarme el código" onPress={submit} loading={loading} disabled={!email.trim()} />}>
      <BackButton />
      <View style={styles.head}>
        <AppText variant="title">¿Cuál es tu email?</AppText>
        <AppText tone="muted">Te mandamos un código para entrar. Sin contraseñas.</AppText>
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
        returnKeyType="send"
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
