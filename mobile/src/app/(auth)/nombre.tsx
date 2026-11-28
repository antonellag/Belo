import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { avatarFor, handleFor } from '@/data/auth';
import { beli } from '@/state/beli';
import { useSession } from '@/state/session';
import { spacing } from '@/theme/tokens';

/**
 * Cómo se llama la persona: la demo pasa a ser su cuenta (la home, Beli y Air la llaman por su nombre).
 * Viene sugerido desde el mail y se puede cambiar.
 */
export default function Nombre() {
  const router = useRouter();
  const { pending, session, setPending } = useSession();
  const [name, setName] = useState(pending?.name ?? '');
  const [saving, setSaving] = useState(false);

  if (session) return null;
  if (!pending) return <Redirect href="/iniciar-sesion" />;

  // Sin comillas ni símbolos: el nombre viaja en textos y en la cuenta.
  const clean = name.replace(/["\\$`<>{}]/g, '').trim().replace(/\s+/g, ' ').slice(0, 24);

  const submit = async () => {
    if (!clean || saving) return;
    setSaving(true);
    // Si la demo guardada era de otra persona, la suya arranca de cero.
    await beli.resetIfOwnerChanged(clean);
    setPending({ ...pending, name: clean, handle: handleFor(clean, pending.email), avatar: avatarFor(clean) });
    router.replace('/face-id');
  };

  return (
    <Screen footer={<Button label="Seguir" onPress={submit} loading={saving} disabled={!clean} />}>
      <BackButton />
      <View style={styles.head}>
        <AppText variant="title">¿Cómo te llamamos?</AppText>
        <AppText tone="muted">Beli te va a hablar por tu nombre. La cuenta y los movimientos son de ejemplo.</AppText>
      </View>
      <TextField
        label="Tu nombre"
        value={name}
        onChangeText={setName}
        placeholder="Tu nombre"
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType="next"
        onSubmitEditing={submit}
        autoFocus
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs, paddingTop: spacing.md, paddingBottom: spacing.xs },
});
