import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AirGlow } from '@/components/air/AirParts';
import { Beli } from '@/components/brand/Beli';
import { BeloLogo } from '@/components/brand/BeloLogo';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { readRequest, receiptCode } from '@/lib/airLink';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, radius, spacing } from '@/theme/tokens';

const money = (c: 'ARS' | 'USD', n: number) => (c === 'USD' ? `₮ ${formatNumber(n, 2)}` : `$ ${formatNumber(n, 0)}`);

/**
 * Belo Air · pagar un pedido que llegó por QR desde otro celular. Funciona con sesión (sale de tu cuenta de la demo)
 * o sin sesión (el pago se simula). Al pagar muestra el código que confirma el pago en el celular de quien pidió.
 */
export default function Pagar() {
  const router = useRouter();
  const { r } = useLocalSearchParams<{ r?: string }>();
  const request = useMemo(() => readRequest(typeof r === 'string' ? r : undefined), [r]);
  const { session } = useSession();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  if (!request) {
    return (
      <Screen footer={<Button label="Ir a belo" onPress={() => router.replace('/')} />}>
        <View style={styles.center}>
          <BeloLogo />
          <AppText variant="title" align="center">
            Este QR no es un pedido de Belo Air
          </AppText>
          <AppText tone="muted" align="center">
            Pedile a la otra persona que te muestre el QR de nuevo.
          </AppText>
        </View>
      </Screen>
    );
  }

  const pay = async () => {
    setError(null);
    setPaying(true);
    try {
      const auth = await authenticate(`Pagarle ${money(request.currency, request.amount)} a ${request.name}`);
      if (!auth.ok) {
        setError(auth.reason === 'cancelled' ? 'No se confirmó con Face ID. Probá de nuevo.' : 'No pude confirmar con Face ID.');
        return;
      }
      // Con sesión, el pago sale de tu cuenta de la demo y queda en tus movimientos.
      if (session) {
        await beli.send({ currency: request.currency, amount: request.amount, to: request.name, via: 'Belo Air', destination: request.tag || 'Belo Air' });
      }
      setCode(receiptCode(request));
    } catch {
      setError('No alcanza tu saldo o no pude pagarlo. Probá de nuevo.');
    } finally {
      setPaying(false);
    }
  };

  if (code) {
    return (
      <View style={styles.root}>
        <Screen footer={<Button variant="secondary" label="Ir a belo" onPress={() => router.replace('/')} />}>
          <View style={styles.center}>
            <Beli size={88} mood="happy" />
            <AppText variant="title" align="center">
              ¡Listo! Le pagaste {money(request.currency, request.amount)} a {request.name}
            </AppText>
            <AppText tone="muted" align="center">
              Mostrale este código para que vea que le llegó:
            </AppText>
            <View style={styles.codeCard} accessibilityLabel={`Código ${code.split('').join(' ')}`}>
              <AppText variant="display" align="center" style={styles.code}>
                {code.slice(0, 3)} {code.slice(3)}
              </AppText>
            </View>
            {!session ? (
              <AppText variant="caption" tone="dim" align="center">
                Pagaste sin iniciar sesión: en la demo el pago se simula.
              </AppText>
            ) : null}
          </View>
        </Screen>
        <AirGlow found />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label={`Pagar ${money(request.currency, request.amount)}`} onPress={pay} loading={paying} />}>
        <View style={styles.center}>
          <BeloLogo />
          <AppText tone="muted" align="center">
            Pedido por Belo Air
          </AppText>
          <AppText variant="title" align="center">
            {request.name} te pide {money(request.currency, request.amount)}
          </AppText>
          {request.tag ? (
            <AppText tone="mint" align="center">
              {request.tag}
            </AppText>
          ) : null}
          {request.concept ? (
            <AppText tone="muted" align="center">
              {request.concept}
            </AppText>
          ) : null}
          <View style={styles.note}>
            <AppText variant="caption" tone="muted" align="center">
              {session ? `Sale de tu cuenta de belo (demo), con Face ID.` : 'No iniciaste sesión: en la demo el pago se simula. Igual se confirma con Face ID.'}
            </AppText>
          </View>
          {error ? (
            <AppText variant="caption" tone="danger" align="center" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xl },
  note: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, alignSelf: 'stretch' },
  codeCard: { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.mint },
  code: { letterSpacing: 4 },
});
